import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { crypto } from 'https://deno.land/std@0.168.0/crypto/mod.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ML_CLIENT_ID = Deno.env.get('MERCADOLIVRE_CLIENT_ID')!;
const ML_CLIENT_SECRET = Deno.env.get('MERCADOLIVRE_CLIENT_SECRET')!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

interface StoredToken {
  id: string;
  store_id: string;
  access_token_enc: string;
  access_token_nonce: string;
  refresh_token_enc: string;
  refresh_token_nonce: string;
  expires_at: string;
}

async function decryptToken(encryptedB64: string, nonceB64: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(Deno.env.get('ENCRYPTION_KEY')!),
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const encrypted = Uint8Array.from(atob(encryptedB64), c => c.charCodeAt(0));
  const nonce = Uint8Array.from(atob(nonceB64), c => c.charCodeAt(0));

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', nonce },
    key,
    encrypted
  );

  return new TextDecoder().decode(decrypted);
}

async function encryptToken(plaintext: string): Promise<{ ciphertext: string; nonce: string }> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(Deno.env.get('ENCRYPTION_KEY')!),
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', nonce },
    key,
    encoded
  );

  return {
    ciphertext: btoa(String.fromCharCode(...new Uint8Array(ciphertext))),
    nonce: btoa(String.fromCharCode(...nonce)),
  };
}

async function refreshMLToken(refreshToken: string): Promise<{
  access_token: string;
  refresh_token: string;
  expires_in: number;
} | null> {
  try {
    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: ML_CLIENT_ID,
      client_secret: ML_CLIENT_SECRET,
      refresh_token: refreshToken,
    });

    const response = await fetch('https://api.mercadolibre.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!response.ok) {
      console.error('Token refresh failed:', response.status, await response.text());
      return null;
    }

    return await response.json();
  } catch (e) {
    console.error('Token refresh error:', e);
    return null;
  }
}

serve(async (req) => {
  // This can be called via cron or manually
  console.log('Starting ML token refresh job...');

  // Find tokens expiring within 5 minutes
  const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  const { data: tokens, error } = await supabase
    .from('store_tokens')
    .select('id, store_id, refresh_token_enc, refresh_token_nonce, expires_at')
    .eq('provider', 'mercadolivre')
    .lt('expires_at', fiveMinutesFromNow)
    .eq('status', 'active');

  if (error) {
    console.error('Error fetching tokens:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  if (!tokens || tokens.length === 0) {
    console.log('No tokens need refresh');
    return new Response(JSON.stringify({ refreshed: 0, message: 'No tokens need refresh' }), { status: 200 });
  }

  let refreshed = 0;
  let failed = 0;

  for (const token of tokens) {
    try {
      // Decrypt refresh token
      const refreshToken = await decryptToken(
        token.refresh_token_enc,
        token.refresh_token_nonce
      );

      // Refresh with ML
      const newTokens = await refreshMLToken(refreshToken);

      if (!newTokens) {
        // Mark store as disconnected
        await supabase
          .from('stores')
          .update({ status: 'disconnected', updated_at: new Date().toISOString() })
          .eq('id', token.store_id);

        // Log failure
        await supabase.from('webhook_events').insert({
          store_id: token.store_id,
          provider: 'mercadolivre',
          topic: 'token_refresh_failed',
          resource_id: token.id,
          idempotency_key: `token_refresh_failed_${token.id}_${Date.now()}`,
          payload: { error: 'Refresh token invalid or revoked' },
          processing_error: 'Refresh token invalid or revoked',
        });

        failed++;
        continue;
      }

      // Encrypt new tokens
      const { ciphertext: accessTokenEnc, nonce: accessTokenNonce } = await encryptToken(JSON.stringify({
        access_token: newTokens.access_token,
        token_type: newTokens.token_type,
        expires_in: newTokens.expires_in,
        scope: newTokens.scope,
      }));

      const { ciphertext: refreshTokenEnc, nonce: refreshTokenNonce } = await encryptToken(JSON.stringify({
        refresh_token: newTokens.refresh_token,
      }));

      const expiresAt = new Date(Date.now() + newTokens.expires_in * 1000).toISOString();

      // Update tokens
      const { error: updateError } = await supabase
        .from('store_tokens')
        .update({
          access_token_enc: newTokens.access_token,
          access_token_nonce: newTokens.access_token_nonce,
          refresh_token_enc: newTokens.refresh_token,
          refresh_token_nonce: newTokens.refresh_token_nonce,
          expires_at: expiresAt,
          scopes: newTokens.scope?.split(' ') || [],
          token_type: newTokens.token_type,
          updated_at: new Date().toISOString(),
        })
        .eq('id', newTokens.id);

      if (updateError) throw updateError;

      // Update store last_sync
      await supabase
        .from('stores')
        .update({ last_sync_at: new Date().toISOString(), status: 'active' })
        .eq('id', newTokens.store_id);

      // Log success
      await supabase.from('webhook_events').insert({
        store_id: token.store_id,
        provider: 'mercadolivre',
        topic: 'token_refreshed',
        resource_id: token.id,
        idempotency_key: `token_refreshed_${token.id}_${Date.now()}`,
        payload: { expires_at: expiresAt },
        processed_at: new Date().toISOString(),
      });

      refreshed++;
    } catch (e) {
      console.error(`Failed to refresh token for store ${token.store_id}:`, e);
      failed++;
    }
  }

  return new Response(JSON.stringify({
    total: tokens.length,
    refreshed,
    failed,
    timestamp: new Date().toISOString(),
  }), { status: 200 });
});