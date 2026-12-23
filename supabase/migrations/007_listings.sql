-- Seller Hub V1 - Listings & Sync Extensions
-- Run order: 7 (after 001_core_schema.sql)

-- Listing sync queue (for batch operations)
CREATE TABLE public.listing_sync_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  operation TEXT NOT NULL CHECK (operation IN ('create', 'update', 'delete', 'sync_price', 'sync_stock', 'sync_images')),
  priority INTEGER DEFAULT 5 CHECK (priority BETWEEN 1 AND 10),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'retrying')),
  attempts INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 3,
  error_message TEXT,
  scheduled_for TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.listing_sync_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Sync queue store member read" ON public.listing_sync_queue
  FOR SELECT USING (public.is_store_member(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

CREATE POLICY "Sync queue owner manage" ON public.listing_sync_queue
  FOR ALL USING (public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

-- Indexes for sync queue
CREATE INDEX idx_sync_queue_store_status ON public.listing_sync_queue(store_id, status);
CREATE INDEX idx_sync_queue_scheduled ON public.listing_sync_queue(scheduled_for) WHERE status = 'pending';
CREATE INDEX idx_sync_queue_listing ON public.listing_sync_queue(listing_id);

-- Trigger for updated_at
CREATE TRIGGER trigger_sync_queue_updated_at
  BEFORE UPDATE ON public.listing_sync_queue
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Listing pricing rules (per store/channel)
CREATE TABLE public.listing_pricing_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('mercadolivre', 'shopee')),
  category_id UUID REFERENCES public.product_categories(id),
  name TEXT NOT NULL,
  description TEXT,
  preset_key TEXT NOT NULL CHECK (preset_key IN ('rapido', 'equilibrado', 'margem-alta')),
  -- Overrides
  min_margin_pct NUMERIC(5,4),
  commission_pct NUMERIC(5,4),
  fixed_fee NUMERIC(10,2),
  shipping_cost NUMERIC(10,2),
  tax_pct NUMERIC(5,4),
  -- Price bounds
  min_price NUMERIC(12,2),
  max_price NUMERIC(12,2),
  -- Rounding
  price_rounding TEXT DEFAULT 'none' CHECK (price_rounding IN ('none', '0.05', '0.10', '0.50', '1.00', '5.00', '10.00')),
  -- Conditions
  applies_to_all BOOLEAN DEFAULT TRUE,
  product_ids UUID[],
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.listing_pricing_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Pricing rules store member read" ON public.listing_pricing_rules
  FOR SELECT USING (public.is_store_member(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

CREATE POLICY "Pricing rules owner manage" ON public.listing_pricing_rules
  FOR ALL USING (public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

CREATE TRIGGER trigger_pricing_rules_updated_at
  BEFORE UPDATE ON public.listing_pricing_rules
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Listing publish history (audit trail)
CREATE TABLE public.listing_publish_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  channel TEXT NOT NULL CHECK (channel IN ('mercadolivre', 'shopee')),
  action TEXT NOT NULL CHECK (action IN ('create', 'update', 'pause', 'activate', 'delete', 'sync')),
  previous_data JSONB,
  new_data JSONB,
  api_response JSONB,
  success BOOLEAN NOT NULL,
  error_message TEXT,
  initiated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.listing_publish_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Publish history store member read" ON public.listing_publish_history
  FOR SELECT USING (public.is_store_member(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

CREATE POLICY "Publish history insert service" ON public.listing_publish_history
  FOR INSERT WITH CHECK (true); -- Edge functions

CREATE INDEX idx_publish_history_store_date ON public.listing_publish_history(store_id, created_at DESC);
CREATE INDEX idx_publish_history_listing ON public.listing_publish_history(listing_id);

-- Batch publish jobs
CREATE TABLE public.batch_publish_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('mercadolivre', 'shopee')),
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'queued', 'processing', 'completed', 'failed', 'partial')),
  total_items INTEGER DEFAULT 0,
  processed_items INTEGER DEFAULT 0,
  successful_items INTEGER DEFAULT 0,
  failed_items INTEGER DEFAULT 0,
  pricing_rule_id UUID REFERENCES public.listing_pricing_rules(id),
  preset_key TEXT CHECK (preset_key IN ('rapido', 'equilibrado', 'margem-alta')),
  product_ids UUID[] NOT NULL DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.batch_publish_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Batch jobs store member read" ON public.batch_publish_jobs
  FOR SELECT USING (public.is_store_member(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

CREATE POLICY "Batch jobs owner manage" ON public.batch_publish_jobs
  FOR ALL USING (public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

CREATE TRIGGER trigger_batch_jobs_updated_at
  BEFORE UPDATE ON public.batch_publish_jobs
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX idx_batch_jobs_store_status ON public.batch_publish_jobs(store_id, status);

-- Function to calculate price using pricing rule
CREATE OR REPLACE FUNCTION public.calculate_listing_price(
  p_cogs NUMERIC,
  p_store_id UUID,
  p_channel TEXT,
  p_category_id UUID DEFAULT NULL,
  p_preset_key TEXT DEFAULT 'equilibrado'
) RETURNS NUMERIC LANGUAGE plpgsql AS $$
DECLARE
  v_price NUMERIC;
  v_rule RECORD;
  v_preset RECORD;
BEGIN
  -- Try to find matching pricing rule
  SELECT * INTO v_rule
  FROM public.listing_pricing_rules
  WHERE store_id = p_store_id
    AND channel = p_channel
    AND is_active = TRUE
    AND (applies_to_all = TRUE OR p_category_id = ANY(product_ids))
    AND (category_id IS NULL OR category_id = p_category_id)
  ORDER BY 
    CASE WHEN category_id IS NOT NULL THEN 0 ELSE 1 END,
    CASE WHEN applies_to_all = FALSE THEN 0 ELSE 1 END
  LIMIT 1;

  -- Get preset defaults
  SELECT * INTO v_preset
  FROM public.margin_presets
  WHERE store_id = p_store_id AND key = p_preset_key;

  -- Calculate using margin engine logic (simplified in SQL)
  -- price = (fixed_fee + shipping + cogs + ads) / (1 - commission - tax - min_margin)
  DECLARE
    v_commission NUMERIC := COALESCE(v_rule.commission_pct, v_preset.default_commission_pct, 0.16);
    v_fixed_fee NUMERIC := COALESCE(v_rule.fixed_fee, v_preset.default_fixed_fee, 5.00);
    v_shipping NUMERIC := COALESCE(v_rule.shipping_cost, v_preset.default_shipping_cost, 15.00);
    v_tax NUMERIC := COALESCE(v_rule.tax_pct, v_preset.default_tax_pct, 0.04);
    v_min_margin NUMERIC := COALESCE(v_rule.min_margin_pct, v_preset.min_margin_pct, 0.20);
    v_ads NUMERIC := 0; -- TODO: from product
  BEGIN
    v_price := (v_fixed_fee + v_shipping + p_cogs + v_ads) / (1 - v_commission - v_tax - v_min_margin);
    
    -- Apply bounds
    IF v_rule.min_price IS NOT NULL AND v_price < v_rule.min_price THEN
      v_price := v_rule.min_price;
    END IF;
    IF v_rule.max_price IS NOT NULL AND v_price > v_rule.max_price THEN
      v_price := v_rule.max_price;
    END IF;
    
    -- Apply rounding
    CASE v_rule.price_rounding
      WHEN '0.05' THEN v_price := ROUND(v_price / 0.05) * 0.05;
      WHEN '0.10' THEN v_price := ROUND(v_price / 0.10) * 0.10;
      WHEN '0.50' THEN v_price := ROUND(v_price / 0.50) * 0.50;
      WHEN '1.00' THEN v_price := ROUND(v_price);
      WHEN '5.00' THEN v_price := ROUND(v_price / 5.00) * 5.00;
      WHEN '10.00' THEN v_price := ROUND(v_price / 10.00) * 10.00;
      ELSE NULL;
    END CASE;
    
    RETURN v_price;
  END;
END;
$$;

GRANT EXECUTE ON FUNCTION public.calculate_listing_price TO authenticated;