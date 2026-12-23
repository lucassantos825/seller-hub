-- Seller Hub V1 - Dashboard RPCs & Analytics
-- Run order: 8 (after 001_core_schema.sql)

-- RPC: Get dashboard KPIs for a store
CREATE OR REPLACE FUNCTION public.get_store_kpis(
  p_store_id UUID,
  p_days INTEGER DEFAULT 30
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_start_date TIMESTAMPTZ := NOW() - INTERVAL '1 day' * p_days;
  v_prev_start_date TIMESTAMPTZ := NOW() - INTERVAL '1 day' * (p_days * 2);
  v_result JSONB;
BEGIN
  -- Verify access
  IF NOT public.is_store_member(p_store_id, auth.uid()) AND NOT public.is_global_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT jsonb_build_object(
    'revenue', COALESCE(revenue, 0),
    'revenue_prev', COALESCE(revenue_prev, 0),
    'net_profit', COALESCE(net_profit, 0),
    'net_profit_prev', COALESCE(net_profit_prev, 0),
    'orders_count', COALESCE(orders_count, 0),
    'orders_count_prev', COALESCE(orders_count_prev, 0),
    'pending_orders', COALESCE(pending_orders, 0),
    'sla_at_risk', COALESCE(sla_at_risk, 0),
    'avg_order_value', COALESCE(avg_order_value, 0),
    'conversion_rate', COALESCE(conversion_rate, 0),
    'top_categories', top_categories,
    'daily_revenue', daily_revenue,
    'margin_by_preset', margin_by_preset
  ) INTO v_result
  FROM (
    -- Current period
    SELECT
      SUM(CASE WHEN status IN ('paid', 'shipped', 'delivered') THEN paid_amount ELSE 0 END) AS revenue,
      SUM(oi.calculated_profit) AS net_profit,
      COUNT(DISTINCT CASE WHEN status IN ('paid', 'shipped', 'delivered') THEN o.id END) AS orders_count,
      AVG(CASE WHEN status IN ('paid', 'shipped', 'delivered') THEN paid_amount END) AS avg_order_value,
      COUNT(DISTINCT CASE WHEN status = 'paid' THEN o.id END) AS pending_orders,
      COUNT(DISTINCT CASE 
        WHEN status = 'paid' AND sla_deadline IS NOT NULL 
        AND sla_deadline < NOW() + INTERVAL '4 hours' THEN o.id 
      END) AS sla_at_risk
    FROM public.orders o
    LEFT JOIN public.order_items oi ON oi.order_id = o.id
    WHERE o.store_id = p_store_id
    AND o.created_at >= v_start_date
  ) curr
  CROSS JOIN (
    -- Previous period
    SELECT
      SUM(CASE WHEN status IN ('paid', 'shipped', 'delivered') THEN paid_amount ELSE 0 END) AS revenue_prev,
      SUM(oi.calculated_profit) AS net_profit_prev,
      COUNT(DISTINCT CASE WHEN status IN ('paid', 'shipped', 'delivered') THEN o.id END) AS orders_count_prev
    FROM public.orders o
    LEFT JOIN public.order_items oi ON oi.order_id = o.id
    WHERE o.store_id = p_store_id
    AND o.created_at >= v_prev_start_date
    AND o.created_at < v_start_date
  ) prev
  CROSS JOIN LATERAL (
    -- Top categories by revenue
    SELECT jsonb_agg(jsonb_build_object(
      'category', p.category,
      'revenue', cat_revenue,
      'orders', cat_orders
    ) ORDER BY cat_revenue DESC) AS top_categories
    FROM (
      SELECT p.category, SUM(o.paid_amount) AS cat_revenue, COUNT(DISTINCT o.id) AS cat_orders
      FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      JOIN public.products p ON p.id = oi.product_id
      WHERE o.store_id = p_store_id
      AND o.status IN ('paid', 'shipped', 'delivered')
      AND o.created_at >= v_start_date
      AND p.category IS NOT NULL
      GROUP BY p.category
      ORDER BY cat_revenue DESC
      LIMIT 5
    ) p
  ) cat
  CROSS JOIN LATERAL (
    -- Daily revenue for chart
    SELECT jsonb_agg(jsonb_build_object(
      'date', day::DATE,
      'revenue', COALESCE(day_revenue, 0),
      'profit', COALESCE(day_profit, 0),
      'orders', COALESCE(day_orders, 0)
    ) ORDER BY day) AS daily_revenue
    FROM (
      SELECT 
        DATE_TRUNC('day', o.created_at) AS day,
        SUM(CASE WHEN o.status IN ('paid', 'shipped', 'delivered') THEN o.paid_amount ELSE 0 END) AS day_revenue,
        SUM(oi.calculated_profit) AS day_profit,
        COUNT(DISTINCT CASE WHEN o.status IN ('paid', 'shipped', 'delivered') THEN o.id END) AS day_orders
      FROM public.orders o
      LEFT JOIN public.order_items oi ON oi.order_id = o.id
      WHERE o.store_id = p_store_id
      AND o.created_at >= v_start_date
      GROUP BY DATE_TRUNC('day', o.created_at)
    ) d
  ) dr
  CROSS JOIN LATERAL (
    -- Margin by preset
    SELECT jsonb_agg(jsonb_build_object(
      'preset', mp.key,
      'name', mp.name,
      'avg_margin', avg_margin,
      'items_count', items_count
    )) AS margin_by_preset
    FROM (
      SELECT mp.key, mp.name, AVG(oi.calculated_profit / NULLIF(oi.unit_price, 0)) AS avg_margin, COUNT(*) AS items_count
      FROM public.order_items oi
      JOIN public.listings l ON l.id = oi.listing_id
      JOIN public.margin_presets mp ON mp.store_id = l.store_id
      JOIN public.orders o ON o.id = oi.order_id
      WHERE o.store_id = p_store_id
      AND o.status IN ('paid', 'shipped', 'delivered')
      AND o.created_at >= v_start_date
      GROUP BY mp.key, mp.name
    ) mp
  ) mbp;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_store_kpis TO authenticated;

-- RPC: Get daily revenue series for chart
CREATE OR REPLACE FUNCTION public.get_daily_revenue_series(
  p_store_id UUID,
  p_days INTEGER DEFAULT 30
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_start_date TIMESTAMPTZ := NOW() - INTERVAL '1 day' * p_days;
  v_result JSONB;
BEGIN
  IF NOT public.is_store_member(p_store_id, auth.uid()) AND NOT public.is_global_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT jsonb_agg(jsonb_build_object(
    'date', day::DATE,
    'revenue', COALESCE(revenue, 0),
    'profit', COALESCE(profit, 0),
    'orders', COALESCE(orders, 0),
    'margin_pct', CASE WHEN revenue > 0 THEN ROUND((profit / revenue)::NUMERIC, 4) ELSE 0 END
  ) ORDER BY day) INTO v_result
  FROM (
    SELECT 
      DATE_TRUNC('day', o.created_at) AS day,
      SUM(CASE WHEN o.status IN ('paid', 'shipped', 'delivered') THEN o.paid_amount ELSE 0 END) AS revenue,
      SUM(oi.calculated_profit) AS profit,
      COUNT(DISTINCT CASE WHEN o.status IN ('paid', 'shipped', 'delivered') THEN o.id END) AS orders
    FROM public.orders o
    LEFT JOIN public.order_items oi ON oi.order_id = o.id
    WHERE o.store_id = p_store_id
    AND o.created_at >= v_start_date
    GROUP BY DATE_TRUNC('day', o.created_at)
  ) d;

  RETURN COALESCE(v_result, '[]'::JSONB);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_daily_revenue_series TO authenticated;

-- RPC: Get orders with SLA risk
CREATE OR REPLACE FUNCTION public.get_sla_risk_orders(
  p_store_id UUID,
  p_limit INTEGER DEFAULT 20
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NOT public.is_store_member(p_store_id, auth.uid()) AND NOT public.is_global_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN (
    SELECT jsonb_agg(jsonb_build_object(
      'id', o.id,
      'external_id', o.external_id,
      'channel', o.channel,
      'buyer_name', o.buyer_name,
      'total_amount', o.total_amount,
      'status', o.status,
      'sla_deadline', o.sla_deadline,
      'hours_remaining', ROUND(EXTRACT(EPOCH FROM (o.sla_deadline - NOW())) / 3600, 1),
      'sla_status', 
        CASE 
          WHEN o.sla_deadline IS NULL THEN 'unknown'
          WHEN o.sla_deadline < NOW() THEN 'overdue'
          WHEN o.sla_deadline < NOW() + INTERVAL '1 hour' THEN 'critical'
          WHEN o.sla_deadline < NOW() + INTERVAL '4 hours' THEN 'warning'
          ELSE 'safe'
        END
    ) ORDER BY o.sla_deadline ASC NULLS LAST)
    FROM public.orders o
    WHERE o.store_id = p_store_id
    AND o.status IN ('paid', 'shipped')
    AND o.sla_deadline IS NOT NULL
    ORDER BY o.sla_deadline ASC
    LIMIT p_limit
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_sla_risk_orders TO authenticated;

-- RPC: Get low stock alerts
CREATE OR REPLACE FUNCTION public.get_low_stock_alerts(
  p_store_id UUID,
  p_threshold INTEGER DEFAULT 5
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NOT public.is_store_member(p_store_id, auth.uid()) AND NOT public.is_global_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN (
    SELECT jsonb_agg(jsonb_build_object(
      'variant_id', pv.id,
      'product_id', p.id,
      'sku', pv.sku,
      'product_name', p.name,
      'variant_name', pv.name,
      'attributes', pv.attributes,
      'stock_quantity', pv.stock_quantity,
      'reserved_quantity', pv.reserved_quantity,
      'available', pv.stock_quantity - pv.reserved_quantity,
      'status', 
        CASE 
          WHEN pv.stock_quantity - pv.reserved_quantity <= 0 THEN 'out_of_stock'
          WHEN pv.stock_quantity - pv.reserved_quantity <= p_threshold THEN 'low'
          ELSE 'ok'
        END
    ) ORDER BY (pv.stock_quantity - pv.reserved_quantity) ASC)
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    WHERE p.store_id = p_store_id
    AND pv.is_active = TRUE
    AND p.is_active = TRUE
    AND (pv.stock_quantity - pv.reserved_quantity) <= p_threshold
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_low_stock_alerts TO authenticated;

-- RPC: Get reputation metrics (placeholder for ML/Shopee reputation API)
CREATE OR REPLACE FUNCTION public.get_reputation_metrics(
  p_store_id UUID
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_store RECORD;
BEGIN
  IF NOT public.is_store_member(p_store_id, auth.uid()) AND NOT public.is_global_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT * INTO v_store FROM public.stores WHERE id = p_store_id;

  RETURN jsonb_build_object(
    'store_id', v_store.id,
    'channel', v_store.channel,
    'external_id', v_store.external_id,
    'reputation_score', 95.0, -- Placeholder - would come from ML/Shopee API
    'level', 'green', -- ML: green/yellow/red, Shopee: similar
    'last_updated', NOW(),
    'metrics', jsonb_build_object(
      'late_shipment_rate', 0.5,
      'cancellation_rate', 0.3,
      'return_rate', 2.1,
      'response_time_hours', 2.5,
      'valid_tracking_rate', 99.2
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_reputation_metrics TO authenticated;

-- RPC: Get margin analysis by product
CREATE OR REPLACE FUNCTION public.get_margin_analysis(
  p_store_id UUID,
  p_days INTEGER DEFAULT 30
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_start_date TIMESTAMPTZ := NOW() - INTERVAL '1 day' * p_days;
BEGIN
  IF NOT public.is_store_member(p_store_id, auth.uid()) AND NOT public.is_global_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN (
    SELECT jsonb_agg(jsonb_build_object(
      'product_id', p.id,
      'sku', p.sku,
      'name', p.name,
      'category', p.category,
      'total_revenue', total_revenue,
      'total_profit', total_profit,
      'avg_margin_pct', avg_margin_pct,
      'orders_count', orders_count,
      'units_sold', units_sold,
      'best_preset', best_preset
    ) ORDER BY total_profit DESC)
    FROM (
      SELECT 
        p.id,
        p.sku,
        p.name,
        p.category,
        SUM(o.paid_amount) AS total_revenue,
        SUM(oi.calculated_profit) AS total_profit,
        AVG(oi.calculated_profit / NULLIF(oi.unit_price, 0)) AS avg_margin_pct,
        COUNT(DISTINCT o.id) AS orders_count,
        SUM(oi.quantity) AS units_sold,
        MODE() WITHIN GROUP (ORDER BY mp.key) AS best_preset
      FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      JOIN public.products p ON p.id = oi.product_id
      LEFT JOIN public.listings l ON l.id = oi.listing_id
      LEFT JOIN public.margin_presets mp ON mp.store_id = l.store_id
      WHERE o.store_id = p_store_id
      AND o.status IN ('paid', 'shipped', 'delivered')
      AND o.created_at >= v_start_date
      GROUP BY p.id, p.sku, p.name, p.category
    ) p;
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_margin_analysis TO authenticated;

-- Materialized view for fast dashboard loads (refresh via cron)
CREATE MATERIALIZED VIEW public.mv_store_daily_stats AS
SELECT
  o.store_id,
  DATE_TRUNC('day', o.created_at)::DATE AS stat_date,
  o.channel,
  COUNT(DISTINCT o.id) FILTER (WHERE o.status IN ('paid', 'shipped', 'delivered')) AS orders_count,
  SUM(o.paid_amount) FILTER (WHERE o.status IN ('paid', 'shipped', 'delivered')) AS revenue,
  SUM(oi.calculated_profit) AS profit,
  COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'paid') AS pending_orders,
  COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'cancelled') AS cancelled_orders
FROM public.orders o
LEFT JOIN public.order_items oi ON oi.order_id = o.id
GROUP BY o.store_id, DATE_TRUNC('day', o.created_at), o.channel;

CREATE UNIQUE INDEX idx_mv_store_daily_stats ON public.mv_store_daily_stats(store_id, stat_date, channel);

-- Function to refresh materialized view
CREATE OR REPLACE FUNCTION public.refresh_daily_stats()
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_store_daily_stats;
END;
$$;

-- Schedule daily refresh at 2 AM
SELECT cron.schedule('refresh-daily-stats', '0 2 * * *', $$SELECT public.refresh_daily_stats();$$);

GRANT SELECT ON public.mv_store_daily_stats TO authenticated;