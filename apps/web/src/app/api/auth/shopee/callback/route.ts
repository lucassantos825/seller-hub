import { createClient } from '@/lib/supabase/server';
import { ShopeeClient } from '@seller-hub/shopee-client';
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
  const shopId = searchParams.get('shop_id');

  const cookieStore = cookies();
  const storedState = cookieStore.get('shopee_oauth_state')?.value;
  const storeId = cookieStore.get('shopee_oauth_store_id')?.value;

  if (!state || state !== storedState) {
    return NextResponse.redirect(new URL('/integrations?error=invalid_state', request.url));
  }

  cookieStore.delete('shopee_oauth_state');
  cookieStore.delete('shopee_oauth_store_id');

  if (!code || !shopId) {
    return NextResponse.redirect(new URL('/integrations?error=missing_params', request.url));
  }

  try {
    const shopeeClient = new ShopeeClient({
      partnerId: process.env.SHOPEE_PARTNER_ID!,
      partnerKey: process.env.SHOPEE_PARTNER_KEY!,
      redirectUri: process.env.SHOPEE_REDIRECT_URI!,
    });

    const tokens = await shopeeClient.exchangeCodeForTokens(code, parseInt(shopId));
    shopeeClient.setTokens(tokens.access_token, tokens.refresh_token, tokens.expires_in);
    shopeeClient.setShopId(tokens.shop_id);

    const shopInfo = await shopeeClient.getShopInfo();

    let targetStoreId = storeId;

    if (!targetStoreId) {
      const { data: existingStore } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', session.user.id)
        .eq('channel', 'shopee')
        .eq('external_id', shopInfo.shop_id.toString())
        .single();

      if (existingStore) {
        targetStoreId = existingStore.id;
      } else {
        const { data: newStore, error: storeError } = await supabase
          .from('stores')
          .insert({
            owner_id: session.user.id,
            name: shopInfo.shop_name || `Shopee Store ${shopInfo.shop_id}`,
            channel: 'shopee',
            external_id: shopInfo.shop_id.toString(),
            status: 'active',
          })
          .select('id')
          .single();

        if (storeError) throw storeError;
        targetStoreId = newStore.id;
      }
    }

    const { ciphertext: accessTokenEnc, nonce: accessTokenNonce } = await encryptObject({
      access_token: tokens.access_token,
      token_type: tokens.token_type,
      expires_in: tokens.expires_in,
      shop_id: tokens.shop_id,
      merchant_id: tokens.merchant_id,
    });

    const { ciphertext: refreshTokenEnc, nonce: refreshTokenNonce } = await encryptObject({
      refresh_token: tokens.refresh_token,
    });

    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000);
    const { error: tokenError } = await supabase
      .from('store_tokens')
      .upsert({
        store_id: targetStoreId,
        provider: 'shopee',
        access_token_enc: accessTokenEnc,
        access_token_nonce: accessTokenNonce,
        refresh_token_enc: refreshTokenEnc,
        refresh_token_nonce: refreshTokenNonce,
        expires_at: expiresAt.toISOString(),
        scopes: ['shop.manage', 'order.manage', 'product.manage', 'logistics.manage'],
        token_type: tokens.token_type,
      });

    if (tokenError) throw tokenError;

    await supabase
      .from('stores')
      .update({ status: 'active', last_sync_at: new Date().toISOString() })
      .eq('id', targetStoreId);

    return NextResponse.redirect(new URL('/integrations?connected=shopee', request.url));
  } catch (error) {
    console.error('Shopee OAuth callback error:', error);
    return NextResponse.redirect(new URL('/integrations?error=callback_failed', request.url));
  }
}