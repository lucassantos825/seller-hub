import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { crypto } from 'https://deno.land/std@0.168.0/crypto/mod.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ML_WEBHOOK_SECRET = Deno.env.get('MERCADOLIVRE_WEBHOOK_SECRET')!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

interface MLWebhookPayload {
  user_id: number;
  resource: string; // /orders/123456789
  topic: 'orders_v2' | 'items' | 'questions' | 'shipments' | 'payments' | 'messages' | 'claims';
  application_id: number;
  attempts: number;
  sent: string;
  received: string;
}

async function validateSignature(payload: string, signature: string): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(ML_WEBHOOK_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
  
  const expectedSignature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(payload)
  );
  
  const expectedHex = Array.from(new Uint8Array(expectedSignature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  // Timing-safe comparison
  if (signature.length !== expectedHex.length) return false;
  let result = 0;
  for (let i = 0; i < signature.length; i++) {
    result |= signature.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return result === 0;
}

async function storeWebhookEvent(
  storeId: string | null,
  provider: string,
  topic: string,
  resourceId: string,
  idempotencyKey: string,
  payload: any
): Promise<{ isNew: boolean }> {
  const { data, error } = await supabase
    .from('webhook_events')
    .insert({
      store_id: storeId,
      provider,
      topic,
      resource_id: resourceId,
      idempotency_key: idempotencyKey,
      payload,
      processed_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (error) {
    if (error.code === '23505') { // unique_violation on idempotency_key
      return { isNew: false };
    }
    throw error;
  }
  return { isNew: true };
}

async function handleOrderCreated(payload: any, storeId: string, resourceId: string) {
  // Fetch full order details from ML API would happen here
  // For now, store the webhook payload for processing
  console.log('Order created:', resourceId, 'for store', storeId);
  
  // In production: fetch order from ML API using store tokens
  // Then insert into orders and order_items tables
}

async function handleItemUpdated(payload: any, storeId: string, resourceId: string) {
  console.log('Item updated:', resourceId, 'for store', storeId);
  // Update listing sync_status to 'out_of_sync'
  await supabase
    .from('listings')
    .update({ sync_status: 'out_of_sync', updated_at: new Date().toISOString() })
    .eq('store_id', storeId)
    .eq('external_id', resourceId);
}

async function handleQuestionCreated(payload: any, storeId: string, resourceId: string) {
  console.log('Question created:', resourceId, 'for store', storeId);
  // Could trigger Telegram alert
}

serve(async (req) => {
  // Only accept POST
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  // Verify signature
  const signature = req.headers.get('x-signature');
  if (!signature) {
    console.warn('Missing x-signature header');
    return new Response('Unauthorized', { status: 401 });
  }

  const rawBody = await req.text();
  const isValid = await validateSignature(rawBody, signature);
  if (!isValid) {
    console.warn('Invalid signature');
    return new Response('Unauthorized', { status: 401 });
  }

  // Parse payload
  let webhookPayload: MLWebhookPayload;
  try {
    webhookPayload = JSON.parse(rawBody);
  } catch (e) {
    console.error('Invalid JSON payload:', e);
    return new Response('Bad Request', { status: 400 });
  }

  // Extract resource ID from resource path (e.g., /orders/123456789 -> 123456789)
  const resourceId = webhookPayload.resource.split('/').pop() || '';
  const idempotencyKey = `ml_${webhookPayload.topic}_${resourceId}_${webhookPayload.attempts}`;

  // Find store by ML user_id
  const { data: store } = await supabase
    .from('stores')
    .select('id')
    .eq('channel', 'mercadolivre')
    .eq('external_id', webhookPayload.user_id.toString())
    .eq('status', 'active')
    .single();

  // Store webhook event (idempotent)
  const { isNew } = await storeWebhookEvent(
    store?.id || null,
    'mercadolivre',
    webhookPayload.topic,
    resourceId,
    idempotencyKey,
    webhookPayload
  );

  if (!isNew) {
    console.log('Duplicate webhook ignored:', idempotencyKey);
    return new Response('OK', { status: 200 });
  }

  // Process based on topic
  if (store) {
    switch (webhookPayload.topic) {
      case 'orders_v2':
        await handleOrderCreated(webhookPayload, store.id, resourceId);
        break;
      case 'items':
        await handleItemUpdated(webhookPayload, store.id, resourceId);
        break;
      case 'questions':
        await handleQuestionCreated(webhookPayload, store.id, resourceId);
        break;
      case 'shipments':
      case 'payments':
      case 'messages':
      case 'claims':
        console.log(`Topic ${webhookPayload.topic} received for store ${store.id}`);
        break;
    }
  }

  return new Response('OK', { status: 200 });
});