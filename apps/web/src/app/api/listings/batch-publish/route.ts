import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const batchPublishSchema = z.object({
  listing_ids: z.array(z.string().uuid()).min(1),
  preset: z.enum(['rapido', 'equilibrado', 'margem-alta']),
  channel: z.enum(['mercadolivre', 'shopee']),
});

export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const parseResult = batchPublishSchema.safeParse(body);

  if (!parseResult.success) {
    return NextResponse.json({ error: parseResult.error.flatten() }, { status: 422 });
  }

  const { listing_ids, preset, channel } = parseResult.data;

  // Verify user owns these listings
  const { data: listings, error: listingsError } = await supabase
    .from('listings')
    .select('id, store_id, external_id, channel, product_id, variant_id')
    .in('id', listing_ids)
    .eq('channel', channel);

  if (listingsError || !listings || listings.length !== listing_ids.length) {
    return NextResponse.json({ error: 'Listings not found or access denied' }, { status: 404 });
  }

  // Check store ownership
  const storeIds = [...new Set(listings.map(l => l.store_id))];
  const { data: memberships } = await supabase
    .from('store_members')
    .select('store_id')
    .eq('user_id', (await supabase.auth.getSession()).data.session?.user?.id)
    .in('store_id', storeIds)
    .eq('role', 'owner');

  const ownedStoreIds = memberships?.map(m => m.store_id) || [];
  const unauthorized = listings.filter(l => !ownedStoreIds.includes(l.store_id));
  if (unauthorized.length > 0) {
    return NextResponse.json({ error: 'Access denied to some listings' }, { status: 403 });
  }

  // Create batch publish job
  const firstListing = listings[0];
  if (!firstListing) {
    return NextResponse.json({ error: 'No listings found' }, { status: 400 });
  }

  const { data: job, error: jobError } = await supabase
    .from('batch_publish_jobs')
    .insert({
      store_id: firstListing.store_id,
      channel,
      name: `Publicação em lote - ${preset}`,
      status: 'queued',
      total_items: listing_ids.length,
      preset_key: preset,
      product_ids: listings.map(l => l.product_id).filter(Boolean) as string[],
      created_by: (await supabase.auth.getSession()).data.session?.user?.id,
    })
    .select()
    .single();

  if (jobError) {
    return NextResponse.json({ error: jobError.message }, { status: 500 });
  }

  // Queue sync operations for each listing
  const syncQueue = listings.map(listing => ({
    store_id: listing.store_id,
    listing_id: listing.id,
    product_id: listing.product_id,
    variant_id: listing.variant_id,
    operation: 'create' as const,
    priority: 5,
    payload: { preset, channel },
    scheduled_for: new Date().toISOString(),
  }));

  const { error: queueError } = await supabase
    .from('listing_sync_queue')
    .insert(syncQueue);

  if (queueError) {
    console.error('Queue error:', queueError);
  }

  return NextResponse.json({
    job_id: job.id,
    status: 'queued',
    total_items: listing_ids.length,
  }, { status: 202 });
}