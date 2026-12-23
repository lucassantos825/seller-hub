-- Seller Hub V1 - Catalog Extensions
-- Run order: 6 (after 001_core_schema.sql)

-- Storage bucket for product images (created via Supabase dashboard or CLI)
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('product-images', 'product-images', true, 10485760, '{"image/jpeg","image/png","image/webp","image/avif"}');

-- Storage policies for product-images bucket
-- Run these in Supabase SQL editor after bucket creation:
/*
CREATE POLICY "Product images public read" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

CREATE POLICY "Store owners upload product images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'product-images'
    AND EXISTS (
      SELECT 1 FROM public.store_members sm
      JOIN public.products p ON p.store_id = sm.store_id
      WHERE sm.user_id = auth.uid()
      AND sm.role IN ('owner', 'member')
      AND sm.accepted_at IS NOT NULL
      AND p.id::TEXT = (regexp_match(name, 'products/([^/]+)/'))[1]
    )
  );

CREATE POLICY "Store owners update product images" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'product-images'
    AND EXISTS (
      SELECT 1 FROM public.store_members sm
      JOIN public.products p ON p.store_id = sm.store_id
      WHERE sm.user_id = auth.uid()
      AND sm.role IN ('owner', 'member')
      AND sm.accepted_at IS NOT NULL
      AND p.id::TEXT = (regexp_match(name, 'products/([^/]+)/'))[1]
    )
  );

CREATE POLICY "Store owners delete product images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'product-images'
    AND EXISTS (
      SELECT 1 FROM public.store_members sm
      JOIN public.products p ON p.store_id = sm.store_id
      WHERE sm.user_id = auth.uid()
      AND sm.role IN ('owner', 'member')
      AND sm.accepted_at IS NOT NULL
      AND p.id::TEXT = (regexp_match(name, 'products/([^/]+)/'))[1]
    )
  );
*/

-- Product categories lookup table
CREATE TABLE public.product_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  parent_id UUID REFERENCES public.product_categories(id),
  ml_category_id TEXT, -- Mercado Livre category ID
  shopee_category_id TEXT, -- Shopee category ID
  default_margin_pct NUMERIC(5,4) DEFAULT 0.25,
  commission_pct_ml NUMERIC(5,4),
  commission_pct_shopee NUMERIC(5,4),
  fixed_fee_ml NUMERIC(10,2),
  fixed_fee_shopee NUMERIC(10,2),
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Categories readable by all authenticated" ON public.product_categories
  FOR SELECT USING (auth.role() = 'authenticated');

-- Insert common Brazilian e-commerce categories
INSERT INTO public.product_categories (name, slug, default_margin_pct) VALUES
  ('Eletrônicos', 'eletronicos', 0.25),
  ('Celulares e Smartphones', 'celulares-smartphones', 0.20),
  ('Informática', 'informatica', 0.22),
  ('Moda e Acessórios', 'moda-acessorios', 0.35),
  ('Roupas Femininas', 'roupas-femininas', 0.38),
  ('Roupas Masculinas', 'roupas-masculinas', 0.35),
  ('Calçados', 'calcados', 0.32),
  ('Casa e Decoração', 'casa-decoracao', 0.30),
  ('Cama, Mesa e Banho', 'cama-mesa-banho', 0.30),
  ('Móveis', 'moveis', 0.28),
  ('Beleza e Perfumaria', 'beleza-perfumaria', 0.40),
  ('Cuidados Pessoais', 'cuidados-pessoais', 0.38),
  ('Esportes e Lazer', 'esportes-lazer', 0.28),
  ('Fitness e Musculação', 'fitness-musculacao', 0.30),
  ('Brinquedos e Jogos', 'brinquedos-jogos', 0.32),
  ('Jogos de Tabuleiro', 'jogos-tabuleiro', 0.30),
  ('Livros', 'livros', 0.20),
  ('Automotivo', 'automotivo', 0.22),
  ('Peças e Acessórios', 'pecas-acessorios', 0.25),
  ('Pet Shop', 'pet-shop', 0.30),
  ('Outros', 'outros', 0.25)
ON CONFLICT (slug) DO NOTHING;

-- Add foreign key to products (optional, for categorization)
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES public.product_categories(id);

-- Product attributes (for variations)
CREATE TABLE public.product_attributes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- "Cor", "Tamanho", "Voltagem"
  type TEXT NOT NULL DEFAULT 'select' CHECK (type IN ('select', 'text', 'number', 'boolean')),
  values JSONB NOT NULL DEFAULT '[]'::jsonb, -- For select type: ["Vermelho", "Azul", "Verde"]
  is_required BOOLEAN DEFAULT FALSE,
  is_variant_defining BOOLEAN DEFAULT TRUE, -- If true, creates variant combinations
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (store_id, name)
);

ALTER TABLE public.product_attributes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Product attributes store member read" ON public.product_attributes
  FOR SELECT USING (public.is_store_member(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

CREATE POLICY "Product attributes owner manage" ON public.product_attributes
  FOR ALL USING (public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid()));

-- Product variant attribute values (link variants to attribute values)
CREATE TABLE public.product_variant_attributes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  attribute_id UUID NOT NULL REFERENCES public.product_attributes(id) ON DELETE CASCADE,
  value TEXT NOT NULL,
  value_id TEXT, -- For select type, the ID of the selected option
  UNIQUE (variant_id, attribute_id)
);

ALTER TABLE public.product_variant_attributes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Variant attributes inherit product access" ON public.product_variant_attributes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.product_variants pv
      JOIN public.products p ON p.id = pv.product_id
      WHERE pv.id = product_variant_attributes.variant_id
      AND (public.is_store_member(p.store_id, auth.uid()) OR public.is_global_admin(auth.uid()))
    )
  );

CREATE POLICY "Variant attributes owner manage" ON public.product_variant_attributes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.product_variants pv
      JOIN public.products p ON p.id = pv.product_id
      WHERE pv.id = product_variant_attributes.variant_id
      AND (public.is_store_owner(p.store_id, auth.uid()) OR public.is_global_admin(auth.uid()))
    )
  );

-- Indexes
CREATE INDEX idx_product_categories_parent ON public.product_categories(parent_id);
CREATE INDEX idx_product_categories_active ON public.product_categories(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_product_attributes_store ON public.product_attributes(store_id);
CREATE INDEX idx_variant_attributes_variant ON public.product_variant_attributes(variant_id);
CREATE INDEX idx_variant_attributes_attribute ON public.product_variant_attributes(attribute_id);