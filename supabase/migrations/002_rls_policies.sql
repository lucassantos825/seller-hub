-- Seller Hub V1 - RLS Policies
-- Run order: 2 (after 001_core_schema.sql)

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.margin_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Helper function: check if user is member of store
CREATE OR REPLACE FUNCTION public.is_store_member(store_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.store_members
    WHERE store_id = store_uuid AND user_id = user_uuid AND accepted_at IS NOT NULL
  );
$$;

-- Helper function: check if user is owner of store
CREATE OR REPLACE FUNCTION public.is_store_owner(store_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.store_members
    WHERE store_id = store_uuid AND user_id = user_uuid AND role = 'owner' AND accepted_at IS NOT NULL
  );
$$;

-- Helper function: check if user has global admin role
CREATE OR REPLACE FUNCTION public.is_global_admin(user_uuid UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = user_uuid AND role = 'admin'
  );
$$;

-- Profiles: users can read/update own profile, admins can read all
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_global_admin(auth.uid()));

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Stores: members can read, owners can update, owners can delete
CREATE POLICY "stores_select_member" ON public.stores
  FOR SELECT USING (
    public.is_store_member(id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "stores_insert_owner" ON public.stores
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "stores_update_owner" ON public.stores
  FOR UPDATE USING (public.is_store_owner(id, auth.uid()) OR public.is_global_admin(auth.uid()));

CREATE POLICY "stores_delete_owner" ON public.stores
  FOR DELETE USING (public.is_store_owner(id, auth.uid()) OR public.is_global_admin(auth.uid()));

-- Store tokens: only owners can read (for API calls), owners can manage
CREATE POLICY "store_tokens_select_owner" ON public.store_tokens
  FOR SELECT USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "store_tokens_insert_owner" ON public.store_tokens
  FOR INSERT WITH CHECK (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "store_tokens_update_owner" ON public.store_tokens
  FOR UPDATE USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "store_tokens_delete_owner" ON public.store_tokens
  FOR DELETE USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

-- Store members: members can read, owners can manage
CREATE POLICY "store_members_select_member" ON public.store_members
  FOR SELECT USING (
    public.is_store_member(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "store_members_insert_owner" ON public.store_members
  FOR INSERT WITH CHECK (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "store_members_update_owner" ON public.store_members
  FOR UPDATE USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "store_members_delete_owner" ON public.store_members
  FOR DELETE USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

-- User roles: users can read own, admins can manage all
CREATE POLICY "user_roles_select_own" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid() OR public.is_global_admin(auth.uid()));

CREATE POLICY "user_roles_insert_admin" ON public.user_roles
  FOR INSERT WITH CHECK (public.is_global_admin(auth.uid()));

CREATE POLICY "user_roles_delete_admin" ON public.user_roles
  FOR DELETE USING (public.is_global_admin(auth.uid()));

-- Webhook events: only service role / edge functions can insert, owners can read own store's events
CREATE POLICY "webhook_events_select_owner" ON public.webhook_events
  FOR SELECT USING (
    store_id IS NULL OR
    public.is_store_owner(store_id, auth.uid()) OR
    public.is_global_admin(auth.uid())
  );

CREATE POLICY "webhook_events_insert_service" ON public.webhook_events
  FOR INSERT WITH CHECK (true); -- Edge functions use service role key

-- Products: store members can read, owners can manage
CREATE POLICY "products_select_member" ON public.products
  FOR SELECT USING (
    public.is_store_member(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "products_insert_owner" ON public.products
  FOR INSERT WITH CHECK (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "products_update_owner" ON public.products
  FOR UPDATE USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "products_delete_owner" ON public.products
  FOR DELETE USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

-- Product variants: same as products
CREATE POLICY "product_variants_select_member" ON public.product_variants
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_variants.product_id
      AND (public.is_store_member(p.store_id, auth.uid()) OR public.is_global_admin(auth.uid()))
    )
  );

CREATE POLICY "product_variants_insert_owner" ON public.product_variants
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_variants.product_id
      AND (public.is_store_owner(p.store_id, auth.uid()) OR public.is_global_admin(auth.uid()))
    )
  );

CREATE POLICY "product_variants_update_owner" ON public.product_variants
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_variants.product_id
      AND (public.is_store_owner(p.store_id, auth.uid()) OR public.is_global_admin(auth.uid()))
    )
  );

CREATE POLICY "product_variants_delete_owner" ON public.product_variants
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_variants.product_id
      AND (public.is_store_owner(p.store_id, auth.uid()) OR public.is_global_admin(auth.uid()))
    )
  );

-- Product images: same as products
CREATE POLICY "product_images_select_member" ON public.product_images
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id
      AND (public.is_store_member(p.store_id, auth.uid()) OR public.is_global_admin(auth.uid()))
    )
  );

CREATE POLICY "product_images_insert_owner" ON public.product_images
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id
      AND (public.is_store_owner(p.store_id, auth.uid()) OR public.is_global_admin(auth.uid()))
    )
  );

CREATE POLICY "product_images_delete_owner" ON public.product_images
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id
      AND (public.is_store_owner(p.store_id, auth.uid()) OR public.is_global_admin(auth.uid()))
    )
  );

-- Listings: store members can read, owners can manage
CREATE POLICY "listings_select_member" ON public.listings
  FOR SELECT USING (
    public.is_store_member(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "listings_insert_owner" ON public.listings
  FOR INSERT WITH CHECK (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "listings_update_owner" ON public.listings
  FOR UPDATE USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "listings_delete_owner" ON public.listings
  FOR DELETE USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

-- Margin presets: store members can read, owners can manage
CREATE POLICY "margin_presets_select_member" ON public.margin_presets
  FOR SELECT USING (
    public.is_store_member(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "margin_presets_insert_owner" ON public.margin_presets
  FOR INSERT WITH CHECK (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "margin_presets_update_owner" ON public.margin_presets
  FOR UPDATE USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "margin_presets_delete_owner" ON public.margin_presets
  FOR DELETE USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

-- Orders: store members can read, owners can manage (status updates)
CREATE POLICY "orders_select_member" ON public.orders
  FOR SELECT USING (
    public.is_store_member(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "orders_insert_owner" ON public.orders
  FOR INSERT WITH CHECK (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

CREATE POLICY "orders_update_owner" ON public.orders
  FOR UPDATE USING (
    public.is_store_owner(store_id, auth.uid()) OR public.is_global_admin(auth.uid())
  );

-- Order items: same as orders
CREATE POLICY "order_items_select_member" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
      AND (public.is_store_member(o.store_id, auth.uid()) OR public.is_global_admin(auth.uid()))
    )
  );

CREATE POLICY "order_items_insert_owner" ON public.order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
      AND (public.is_store_owner(o.store_id, auth.uid()) OR public.is_global_admin(auth.uid()))
    )
  );