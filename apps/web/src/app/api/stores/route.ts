import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET() {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('stores')
    .select(`
      *,
      store_members!inner(role)
    `)
    .eq('store_members.user_id', session.user.id)
    .eq('store_members.accepted_at', 'not.is.null');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { name, channel } = body;

  if (!name || !channel) {
    return NextResponse.json({ error: 'Name and channel required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('stores')
    .insert({
      owner_id: session.user.id,
      name,
      channel,
      status: 'active',
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}