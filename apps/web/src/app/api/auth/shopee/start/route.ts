import { createClient } from '@/lib/supabase/server';
import { ShopeeClient } from '@/lib/shopee-client';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const { searchParams } = new URL(request.url);
  const storeId = searchParams.get('store_id');

  const state = crypto.randomUUID();

  const response = NextResponse.redirect(
    new ShopeeClient({
      partnerId: process.env['SHOPEE_PARTNER_ID']!,
      partnerKey: process.env['SHOPEE_PARTNER_KEY']!,
      redirectUri: process.env['SHOPEE_REDIRECT_URI']!,
    }).getAuthUrl(state)
  );

  response.cookies.set('shopee_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 10,
    path: '/',
  });

  if (storeId) {
    response.cookies.set('shopee_oauth_store_id', storeId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 10,
      path: '/',
    });
  }

  return response;
}