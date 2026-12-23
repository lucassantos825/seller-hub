-- Seller Hub V1 - Cron Jobs & Scheduled Functions
-- Run order: 4 (after 001_core_schema.sql)

-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Function to refresh expired ML tokens
CREATE OR REPLACE FUNCTION public.refresh_expired_ml_tokens()
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  token_record RECORD;
  new_tokens JSONB;
  client_id TEXT := current_setting('app.mercadolivre_client_id', true);
  client_secret TEXT := current_setting('app.mercadolivre_client_secret', true);
BEGIN
  -- Only run if credentials are configured
  IF client_id IS NULL OR client_secret IS NULL THEN
    RAISE NOTICE 'ML credentials not configured, skipping token refresh';
    RETURN;
  END IF;

  FOR token_record IN
    SELECT st.id, st.store_id, st.refresh_token_enc, st.refresh_token_nonce
    FROM public.store_tokens st
    JOIN public.stores s ON s.id = st.store_id
    WHERE st.provider = 'mercadolivre'
    AND st.expires_at < NOW() + INTERVAL '5 minutes'
    AND s.status = 'active'
    AND st.refresh_token_enc IS NOT NULL
  LOOP
    BEGIN
      -- Decrypt refresh token
      PERFORM public.decrypt_token(token_record.refresh_token_enc, token_record.refresh_token_nonce);
      -- Note: In practice, call Edge Function via pg_net for HTTP request
      -- This is a placeholder - actual refresh happens in Edge Function
      
      -- Log attempt
      INSERT INTO public.webhook_events (store_id, provider, topic, resource_id, idempotency_key, payload, processed_at)
      VALUES (token_record.store_id, 'mercadolivre', 'token_refresh', token_record.id, 
              'token_refresh_' || token_record.id || '_' || EXTRACT(EPOCH FROM NOW())::TEXT,
              '{"action": "token_refresh_attempt", "token_id": "' || token_record.id || '"}'::JSONB,
              NOW())
      ON CONFLICT (idempotency_key) DO NOTHING;
      
    EXCEPTION WHEN OTHERS THEN
      -- Log error
      INSERT INTO public.webhook_events (store_id, provider, topic, resource_id, idempotency_key, payload, processing_error)
      VALUES (token_record.store_id, 'mercadolivre', 'token_refresh_error', token_record.id,
              'token_refresh_error_' || token_record.id || '_' || EXTRACT(EPOCH FROM NOW())::TEXT,
              '{"action": "token_refresh_error", "token_id": "' || token_record.id || '"}'::JSONB,
              SQLERRM);
    END;
  END LOOP;
END;
$$;

-- Function to clean old webhook events
CREATE OR REPLACE FUNCTION public.clean_old_webhook_events()
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM public.webhook_events
  WHERE processed_at IS NOT NULL
  AND processed_at < NOW() - INTERVAL '30 days';
  
  DELETE FROM public.webhook_events
  WHERE processed_at IS NULL
  AND created_at < NOW() - INTERVAL '7 days'
  AND retry_count >= 5;
END;
$$;

-- Function to update order SLA status
CREATE OR REPLACE FUNCTION public.update_order_sla_status()
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  -- Update orders where SLA deadline passed
  UPDATE public.orders
  SET updated_at = NOW()
  WHERE status IN ('paid', 'shipped')
  AND sla_deadline IS NOT NULL
  AND sla_deadline < NOW()
  AND NOT (status = 'shipped' AND shipped_at IS NOT NULL);
END;
$$;

-- Schedule cron jobs (run every 15 minutes for token refresh, daily for cleanup)
SELECT cron.schedule('refresh-ml-tokens', '*/15 * * * *', $$SELECT public.refresh_expired_ml_tokens();$$);
SELECT cron.schedule('clean-webhook-events', '0 3 * * *', $$SELECT public.clean_old_webhook_events();$$);
SELECT cron.schedule('update-order-sla', '*/5 * * * *', $$SELECT public.update_order_sla_status();$$);

-- Grant usage on cron schema to service role (for Edge Functions to trigger manually if needed)
GRANT USAGE ON SCHEMA cron TO service_role;
GRANT SELECT ON cron.job TO service_role;
GRANT SELECT ON cron.schedule TO service_role;