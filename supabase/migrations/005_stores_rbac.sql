-- Seller Hub V1 - Stores RBAC & Default Data
-- Run order: 5 (after 001_core_schema.sql)

-- Insert default margin presets for new stores (trigger)
CREATE OR REPLACE FUNCTION public.create_default_margin_presets()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO public.margin_presets (store_id, key, name, description, min_margin_pct, is_default)
  VALUES
    (NEW.id, 'rapido', 'Rápido', 'Venda rápida, margem mínima para girar estoque', 0.10, FALSE),
    (NEW.id, 'equilibrado', 'Equilibrado', 'Equilíbrio entre velocidade de venda e lucro', 0.20, TRUE),
    (NEW.id, 'margem-alta', 'Margem Alta', 'Máximo lucro por venda, para produtos diferenciados', 0.35, FALSE)
  ON CONFLICT (store_id, key) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_create_default_presets
  AFTER INSERT ON public.stores
  FOR EACH ROW EXECUTE FUNCTION public.create_default_margin_presets();

-- Function to auto-create store_member for owner on store creation
CREATE OR REPLACE FUNCTION public.create_store_owner_membership()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO public.store_members (store_id, user_id, role, accepted_at)
  VALUES (NEW.id, NEW.owner_id, 'owner', NOW())
  ON CONFLICT (store_id, user_id) DO UPDATE SET role = 'owner', accepted_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_create_owner_membership
  AFTER INSERT ON public.stores
  FOR EACH ROW EXECUTE FUNCTION public.create_store_owner_membership();

-- View for store with member info
CREATE OR REPLACE VIEW public.store_with_members AS
SELECT
  s.*,
  jsonb_agg(
    jsonb_build_object(
      'user_id', sm.user_id,
      'role', sm.role,
      'email', p.email,
      'full_name', p.full_name,
      'avatar_url', p.avatar_url
    )
  ) FILTER (WHERE sm.user_id IS NOT NULL) AS members
FROM public.stores s
LEFT JOIN public.store_members sm ON sm.store_id = s.id AND sm.accepted_at IS NOT NULL
LEFT JOIN public.profiles p ON p.id = sm.user_id
GROUP BY s.id;

-- View for user's accessible stores
CREATE OR REPLACE VIEW public.user_accessible_stores AS
SELECT
  s.*,
  sm.role AS user_role,
  sm.accepted_at
FROM public.stores s
JOIN public.store_members sm ON sm.store_id = s.id
WHERE sm.user_id = auth.uid()
AND sm.accepted_at IS NOT NULL
AND s.status = 'active';

-- Grant access to views
GRANT SELECT ON public.store_with_members TO authenticated;
GRANT SELECT ON public.user_accessible_stores TO authenticated;

-- RLS for views (inherit from base tables)
ALTER VIEW public.store_with_members SET (security_invoker = true);
ALTER VIEW public.user_accessible_stores SET (security_invoker = true);