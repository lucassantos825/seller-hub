import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const productSchema = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  cogs: z.number().min(0),
  category: z.string().optional(),
  brand: z.string().optional(),
  weight_grams: z.number().min(0).optional(),
  length_cm: z.number().min(0).optional(),
  width_cm: z.number().min(0).optional(),
  height_cm: z.number().min(0).optional(),
  is_active: z.boolean().default(true),
});

export async function GET(request: Request) {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const search = searchParams.get('search');
  const category = searchParams.get('category');
  const is_active = searchParams.get('is_active');

  let query = supabase
    .from('products')
    .select(`
      *,
      variants:product_variants(id, sku, name, stock_quantity, cogs),
      images:product_images(id, url, is_primary, sort_order)
    `)
    .order('created_at', { ascending: false })
    .range((page - 1) * limit, page * limit - 1);

  // Filter by user's stores
  const { data: userStores } = await supabase
    .from('store_members')
    .select('store_id')
    .eq('user_id', session.user.id)
    .eq('accepted_at', 'not.is.null');

  const storeIds = userStores?.map(s => s.store_id) || [];
  if (storeIds.length > 0) {
    query = query.in('store_id', storeIds);
  } else {
    return NextResponse.json({ data: [], total: 0, page, limit });
  }

  if (search) {
    query = query.or(`sku.ilike.%${search}%,name.ilike.%${search}%`);
  }
  if (category) {
    query = query.eq('category', category);
  }
  if (is_active !== null) {
    query = query.eq('is_active', is_active === 'true');
  }

  const { data, error, count } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    data: data || [],
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  });
}

export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const parseResult = productSchema.safeParse(body);

  if (!parseResult.success) {
    return NextResponse.json({ error: parseResult.error.flatten() }, { status: 422 });
  }

  // Determine store_id from user's stores (default to first active store)
  const { data: userStore } = await supabase
    .from('store_members')
    .select('store_id')
    .eq('user_id', session.user.id)
    .eq('role', 'owner')
    .eq('accepted_at', 'not.is.null')
    .limit(1)
    .single();

  if (!userStore) {
    return NextResponse.json({ error: 'No store found' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('products')
    .insert({
      ...parseResult.data,
      store_id: userStore.store_id,
      created_by: session.user.id,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}