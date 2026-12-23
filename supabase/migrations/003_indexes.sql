-- Seller Hub V1 - Additional Indexes
-- Run order: 3 (after 001_core_schema.sql)

-- Composite indexes for common query patterns
CREATE INDEX idx_orders_store_status_date ON public.orders(store_id, status, created_at DESC);
CREATE INDEX idx_orders_store_sla_status ON public.orders(store_id, sla_deadline) WHERE sla_deadline IS NOT NULL AND status IN ('paid', 'shipped');
CREATE INDEX idx_listings_store_sync ON public.listings(store_id, sync_status, channel);
CREATE INDEX idx_products_store_active ON public.products(store_id, is_active) WHERE is_active = TRUE;
CREATE INDEX idx_variants_product_active ON public.product_variants(product_id, is_active) WHERE is_active = TRUE;
CREATE INDEX idx_webhook_events_provider_topic ON public.webhook_events(provider, topic);
CREATE INDEX idx_webhook_events_created ON public.webhook_events(created_at DESC);
CREATE INDEX idx_product_images_primary ON public.product_images(product_id, is_primary) WHERE is_primary = TRUE;

-- Full-text search indexes
CREATE INDEX idx_products_name_trgm ON public.products USING GIN (name gin_trgm_ops);
CREATE INDEX idx_products_sku_trgm ON public.products USING GIN (sku gin_trgm_ops);
CREATE INDEX idx_variants_sku_trgm ON public.product_variants USING GIN (sku gin_trgm_ops);

-- Partial indexes for performance
CREATE INDEX idx_orders_pending_sla ON public.orders(store_id, sla_deadline)
  WHERE status = 'paid' AND sla_deadline IS NOT NULL AND sla_deadline > NOW();

CREATE INDEX idx_variants_low_stock ON public.product_variants(product_id, stock_quantity)
  WHERE is_active = TRUE AND stock_quantity <= 10;

-- JSONB indexes for channel_data and ai_generated_content
CREATE INDEX idx_listings_channel_data_gin ON public.listings USING GIN (channel_data);
CREATE INDEX idx_products_ai_content_gin ON public.products USING GIN (ai_generated_content);
CREATE INDEX idx_orders_external_data_gin ON public.orders USING GIN (external_order_data);

-- Statistics for query planner
ALTER TABLE public.orders ALTER COLUMN status SET STATISTICS 1000;
ALTER TABLE public.listings ALTER COLUMN sync_status SET STATISTICS 1000;
ALTER TABLE public.products ALTER COLUMN is_active SET STATISTICS 1000;