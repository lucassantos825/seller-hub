'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { cn, formatBRL, formatPercent, formatCompact, formatRelativeTime } from '@seller-hub/shared/utils';
import { TrendingUp, TrendingDown, Minus, AlertTriangle, Package, ShoppingCart, DollarSign, Clock } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { KPICard } from '@/components/dashboard/KPICard';
import { SLAAlertCard } from '@/components/dashboard/SLAAlertCard';
import { RevenueChart } from '@/components/dashboard/RevenueChart';
import { MarginChart } from '@/components/dashboard/MarginChart';

interface KPIData {
  revenue: number;
  revenue_prev: number;
  net_profit: number;
  net_profit_prev: number;
  orders_count: number;
  orders_count_prev: number;
  pending_orders: number;
  sla_at_risk: number;
  avg_order_value: number;
  top_categories: Array<{ category: string; revenue: number; orders: number }>;
  daily_revenue: Array<{ date: string; revenue: number; profit: number; orders: number }>;
  margin_by_preset: Array<{ preset: string; name: string; avg_margin: number; items_count: number }>;
}

interface SLAOrder {
  id: string;
  external_id: string;
  channel: string;
  buyer_name: string;
  total_amount: number;
  status: string;
  sla_deadline: string;
  hours_remaining: number;
  sla_status: string;
}

export default function DashboardPage() {
  const supabase = createClientComponentClient();
  const [kpis, setKpis] = useState<KPIData | null>(null);
  const [slaOrders, setSlaOrders] = useState<SLAOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState(30);

  async function fetchData() {
    try {
      setLoading(true);
      const [kpisRes, slaRes] = await Promise.all([
        supabase.rpc('get_store_kpis', { p_days: dateRange }),
        supabase.rpc('get_sla_risk_orders', { p_limit: 10 }),
      ]);

      if (kpisRes.error) throw kpisRes.error;
      if (slaRes.error) throw slaRes.error;

      setKpis(kpisRes.data);
      setSlaOrders(slaRes.data || []);
    } catch (err) {
      console.error('Dashboard error:', err);
      setError('Erro ao carregar dashboard');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, [dateRange]);

  function getChangeColor(current: number, previous: number) {
    if (previous === 0) return 'text-muted-foreground';
    return current >= previous ? 'text-success' : 'text-destructive';
  }

  function getChangeIcon(current: number, previous: number) {
    if (previous === 0) return <Minus className="h-4 w-4" />;
    return current >= previous ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />;
  }

  function formatChange(current: number, previous: number) {
    if (previous === 0) return '—';
    const change = ((current - previous) / previous) * 100;
    return `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`;
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-muted rounded-lg" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-64 bg-muted rounded-lg" />
          <div className="h-64 bg-muted rounded-lg" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64 text-center">
        <div>
          <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <p className="text-muted-foreground">{error}</p>
          <button onClick={fetchData} className="mt-4 text-primary hover:underline">Tentar novamente</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Visão geral da operação</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(Number(e.target.value))}
            className="border rounded-lg px-3 py-2 text-sm"
            aria-label="Período"
          >
            <option value={7}>Últimos 7 dias</option>
            <option value={30}>Últimos 30 dias</option>
            <option value={90}>Últimos 90 dias</option>
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <KPICard
          title="Faturamento"
          value={formatBRL(kpis?.revenue || 0)}
          change={formatChange(kpis?.revenue || 0, kpis?.revenue_prev || 0)}
          changeColor={getChangeColor(kpis?.revenue || 0, kpis?.revenue_prev || 0)}
          icon={<DollarSign className="h-5 w-5 text-green-500" />}
          trend={getChangeIcon(kpis?.revenue || 0, kpis?.revenue_prev || 0)}
        />
        <KPICard
          title="Lucro Líquido"
          value={formatBRL(kpis?.net_profit || 0)}
          change={formatChange(kpis?.net_profit || 0, kpis?.net_profit_prev || 0)}
          changeColor={getChangeColor(kpis?.net_profit || 0, kpis?.net_profit_prev || 0)}
          icon={<TrendingUp className="h-5 w-5 text-emerald-500" />}
          trend={getChangeIcon(kpis?.net_profit || 0, kpis?.net_profit_prev || 0)}
        />
        <KPICard
          title="Pedidos"
          value={formatCompact(kpis?.orders_count || 0)}
          change={formatChange(kpis?.orders_count || 0, kpis?.orders_count_prev || 0)}
          changeColor={getChangeColor(kpis?.orders_count || 0, kpis?.orders_count_prev || 0)}
          icon={<ShoppingCart className="h-5 w-5 text-blue-500" />}
          trend={getChangeIcon(kpis?.orders_count || 0, kpis?.orders_count_prev || 0)}
        />
        <KPICard
          title="Pendentes"
          value={kpis?.pending_orders || 0}
          subtitle="Aguardando envio"
          icon={<Clock className="h-5 w-5 text-amber-500" />}
        />
        <KPICard
          title="SLA em Risco"
          value={kpis?.sla_at_risk || 0}
          subtitle={kpis?.sla_at_risk ? 'Precisam de ação' : 'Todos no prazo'}
          icon={<AlertTriangle className={cn('h-5 w-5', kpis?.sla_at_risk ? 'text-destructive' : 'text-success')} />}
        />
      </div>

      {/* Charts & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Revenue Chart - Full width on mobile, 2/3 on desktop */}
        <div className="lg:col-span-2">
          <RevenueChart data={kpis?.daily_revenue || []} />
        </div>

        {/* SLA Alerts */}
        <div>
          <SLAAlertCard orders={slaOrders} />
        </div>
      </div>

      {/* Second row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Margin by Preset */}
        <div className="bg-card border rounded-lg p-4">
          <h3 className="font-semibold mb-4">Margem por Preset</h3>
          <MarginChart data={kpis?.margin_by_preset || []} />
        </div>

        {/* Top Categories */}
        <div className="bg-card border rounded-lg p-4">
          <h3 className="font-semibold mb-4">Top Categorias</h3>
          <div className="space-y-3">
            {kpis?.top_categories?.slice(0, 5).map((cat, i) => (
              <div key={cat.category} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-muted-foreground w-6">{i + 1}</span>
                  <div>
                    <p className="text-sm font-medium truncate max-w-[200px]">{cat.category}</p>
                    <p className="text-xs text-muted-foreground">{cat.orders} pedidos</p>
                  </div>
                </div>
                <span className="text-sm font-semibold">{formatBRL(cat.revenue)}</span>
              </div>
            ))}
            {(!kpis?.top_categories?.length) && (
              <p className="text-center text-muted-foreground py-8">Nenhum dado no período</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}