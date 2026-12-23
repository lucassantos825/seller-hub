-- Seller Hub V1 - Seed Data (Development Only)
-- Run with: supabase db seed (local only)

-- Insert test user (password: test123)
-- Note: In real setup, users are created via Supabase Auth
-- This is just for reference

-- Insert test categories (already in migration 006)

-- Insert default margin presets for test stores
-- These are created automatically via trigger on store creation

-- Sample product for testing
-- INSERT INTO public.products (store_id, sku, name, cogs, category, is_active)
-- VALUES ('test-store-uuid', 'TEST-001', 'Produto Teste', 50.00, 'Eletrônicos', true);

-- Sample variant
-- INSERT INTO public.product_variants (product_id, sku, name, cogs, stock_quantity)
-- VALUES ('product-uuid', 'TEST-001-RED', 'Produto Teste Vermelho', 50.00, 100);