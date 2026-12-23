import { createClient } from '@/lib/supabase/server';
import { MLClient } from '@/lib/ml-client';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const { searchParams } = new URL(request.url);
  const storeId = searchParams.get('store_id');

  // Generate state for CSRF protection
  const state = crypto.randomUUID();
  
  // Store state in cookie for validation
  const response = NextResponse.redirect(
    new MLClient({
      clientId: process.env['MERCADOLIVRE_CLIENT_ID']!,
      clientSecret: process.env['MERCADOLIVRE_CLIENT_SECRET']!,
      redirectUri: process.env['MERCADOLIVRE_REDIRECT_URI']!,
    }).getAuthUrl(state)
  );

  response.cookies.set('ml_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 10, // 10 minutes
    path: '/',
  });

  if (storeId) {
    response.cookies.set('ml_oauth_store_id', storeId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 10,
      path: '/',
    });
  }

  return response;
}