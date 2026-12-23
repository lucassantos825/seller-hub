-- Seller Hub V1 - Telegram & Notifications
-- Run order: 9 (after 001_core_schema.sql)

-- Telegram bot configuration per store
CREATE TABLE public.telegram_bots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  bot_token_enc TEXT NOT NULL,
  bot_token_nonce TEXT NOT NULL,
  bot_username TEXT,
  webhook_secret_enc TEXT,
  webhook_secret_nonce TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  allowed_chat_ids BIGINT[], -- Restrict to specific chats
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (store_id)
);

ALTER TABLE public.telegram_bots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Telegram bots owner manage" ON public.telegram_bots
  FOR ALL USING (public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

CREATE TRIGGER trigger_telegram_bots_updated_at
  BEFORE UPDATE ON public.telegram_bots
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Telegram chat subscriptions (users linking their Telegram)
CREATE TABLE public.telegram_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chat_id BIGINT NOT NULL,
  username TEXT,
  first_name TEXT,
  last_name TEXT,
  notifications JSONB NOT NULL DEFAULT '{
    "new_order": true,
    "order_shipped": true,
    "order_delivered": true,
    "sla_warning": true,
    "sla_critical": true,
    "stock_low": true,
    "stock_out": true,
    "reputation_drop": true,
    "new_question": true,
    "new_claim": true,
    "payment_received": true
  }'::JSONB,
  is_active BOOLEAN DEFAULT TRUE,
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_at TIMESTAMPTZ,
  UNIQUE (store_id, chat_id)
);

ALTER TABLE public.telegram_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Telegram subscriptions user manage" ON public.telegram_subscriptions
  FOR ALL USING (user_id = auth.uid() OR public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

CREATE INDEX idx_telegram_subs_store_chat ON public.telegram_subscriptions(store_id, chat_id);
CREATE INDEX idx_telegram_subs_user ON public.telegram_subscriptions(user_id);

-- Telegram webhook events (audit log)
CREATE TABLE public.telegram_webhook_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_id UUID REFERENCES public.stores(id) ON DELETE SET NULL,
  update_id BIGINT NOT NULL,
  message_type TEXT, -- 'message', 'callback_query', 'edited_message', etc.
  payload JSONB NOT NULL,
  processed BOOLEAN DEFAULT FALSE,
  processing_error TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (update_id)
);

ALTER TABLE public.telegram_webhook_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Telegram webhook events owner read" ON public.telegram_webhook_events
  FOR SELECT USING (store_id IS NULL OR public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

CREATE POLICY "Telegram webhook events insert service" ON public.telegram_webhook_events
  FOR INSERT WITH CHECK (true);

CREATE INDEX idx_telegram_webhook_store_date ON public.telegram_webhook_events(store_id, created_at DESC);

-- Notification preferences (in-app + Telegram + Email)
CREATE TABLE public.notification_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE, -- NULL = global prefs
  channel TEXT NOT NULL CHECK (channel IN ('in_app', 'telegram', 'email')),
  event_type TEXT NOT NULL, -- From NOTIFICATION_TYPES
  enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, store_id, channel, event_type)
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Notification prefs user manage" ON public.notification_preferences
  FOR ALL USING (user_id = auth.uid() OR public.is_global_admin(auth.uid()));

-- In-app notifications
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- From NOTIFICATION_TYPES
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}'::JSONB,
  action_url TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Notifications user read" ON public.notifications
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Notifications insert service" ON public.notifications
  FOR INSERT WITH CHECK (true);

CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, read_at) WHERE read_at IS NULL;
CREATE INDEX idx_notifications_user_date ON public.notifications(user_id, created_at DESC);

-- Function to create notification
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id UUID,
  p_store_id UUID,
  p_type TEXT,
  p_title TEXT,
  p_message TEXT,
  p_data JSONB DEFAULT '{}'::JSONB,
  p_action_url TEXT DEFAULT NULL
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_notification_id UUID;
BEGIN
  INSERT INTO public.notifications (user_id, store_id, type, title, message, data, action_url)
  VALUES (p_user_id, p_store_id, p_type, p_title, p_message, p_data, p_action_url)
  RETURNING id INTO v_notification_id;
  
  RETURN v_notification_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_notification TO authenticated;

-- Function to send Telegram message (called from Edge Function)
CREATE OR REPLACE FUNCTION public.queue_telegram_message(
  p_store_id UUID,
  p_chat_id BIGINT,
  p_text TEXT,
  p_parse_mode TEXT DEFAULT 'HTML',
  p_reply_markup JSONB DEFAULT NULL
) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  -- This is a placeholder - actual sending happens in Edge Function
  -- We just log the intent for audit
  INSERT INTO public.webhook_events (store_id, provider, topic, resource_id, idempotency_key, payload)
  VALUES (
    p_store_id, 
    'telegram', 
    'send_message', 
    p_chat_id::TEXT,
    'tg_send_' || p_store_id || '_' || p_chat_id || '_' || EXTRACT(EPOCH FROM NOW())::TEXT,
    jsonb_build_object(
      'chat_id', p_chat_id,
      'text', p_text,
      'parse_mode', p_parse_mode,
      'reply_markup', p_reply_markup
    )
  )
  ON CONFLICT (idempotency_key) DO NOTHING;
END;
$$;

GRANT EXECUTE ON FUNCTION public.queue_telegram_message TO authenticated;