import { createClient } from '@/lib/supabase/server';
import { MLClient } from '@seller-hub/ml-client';
import { encryptObject } from '@seller-hub/shared/crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET(request: Request) {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  const cookieStore = cookies();
  const storedState = cookieStore.get('ml_oauth_state')?.value;
  const storeId = cookieStore.get('ml_oauth_store_id')?.value;

  // Validate state (CSRF protection)
  if (!state || state !== storedState) {
    return NextResponse.redirect(new URL('/integrations?error=invalid_state', request.url));
  }

  // Clear state cookies
  cookieStore.delete('ml_oauth_state');
  cookieStore.delete('ml_oauth_store_id');

  if (error) {
    return NextResponse.redirect(new URL(`/integrations?error=${error}`, request.url));
  }

  if (!code) {
    return NextResponse.redirect(new URL('/integrations?error=no_code', request.url));
  }

  try {
    // Exchange code for tokens
    const mlClient = new MLClient({
      clientId: process.env.MERCADOLIVRE_CLIENT_ID!,
      clientSecret: process.env.MERCADOLIVRE_CLIENT_SECRET!,
      redirectUri: process.env.MERCADOLIVRE_REDIRECT_URI!,
    });

    const tokens = await mlClient.exchangeCodeForTokens(code);

    // Get user info to associate with store
    mlClient.setTokens(tokens.access_token, tokens.refresh_token, tokens.expires_in);
    const user = await mlClient.getCurrentUser();

    // Determine store ID
    let targetStoreId = storeId;

    if (!targetStoreId) {
      // Check if store already exists for this user/ML account
      const { data: existingStore } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', session.user.id)
        .eq('channel', 'mercadolivre')
        .eq('external_id', user.id.toString())
        .single();

      if (existingStore) {
        targetStoreId = existingStore.id;
      } else {
        // Create new store
        const { data: newStore, error: storeError } = await supabase
          .from('stores')
          .insert({
            owner_id: session.user.id,
            name: user.nickname || `ML Store ${user.id}`,
            channel: 'mercadolivre',
            external_id: user.id.toString(),
            status: 'active',
          })
          .select('id')
          .single();

        if (storeError) throw storeError;
        targetStoreId = newStore.id;
      }
    }

    // Encrypt tokens
    const { ciphertext: accessTokenEnc, nonce: accessTokenNonce } = await encryptObject({
      access_token: tokens.access_token,
      token_type: tokens.token_type,
      expires_in: tokens.expires_in,
      scope: tokens.scope,
    });

    const { ciphertext: refreshTokenEnc, nonce: refreshTokenNonce } = await encryptObject({
      refresh_token: tokens.refresh_token,
    });

    // Store tokens
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000);
    const { error: tokenError } = await supabase
      .from('store_tokens')
      .upsert({
        store_id: targetStoreId,
        provider: 'mercadolivre',
        access_token_enc: accessTokenEnc,
        access_token_nonce: accessTokenNonce,
        refresh_token_enc: refreshTokenEnc,
        refresh_token_nonce: refreshTokenNonce,
        expires_at: expiresAt.toISOString(),
        scopes: tokens.scope.split(' '),
        token_type: tokens.token_type,
      });

    if (tokenError) throw tokenError;

    // Update store status
    await supabase
      .from('stores')
      .update({ status: 'active', last_sync_at: new Date().toISOString() })
      .eq('id', targetStoreId);

    return NextResponse.redirect(new URL('/integrations?connected=mercadolivre', request.url));
  } catch (error) {
    console.error('ML OAuth callback error:', error);
    return NextResponse.redirect(new URL('/integrations?error=callback_failed', request.url));
  }
}