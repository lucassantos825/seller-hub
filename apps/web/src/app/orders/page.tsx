'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { cn, formatBRL, formatRelativeTime, getSLAStatus } from '@seller-hub/shared/utils';
import { Search, Filter, ChevronDown, Truck, Package, AlertTriangle, Clock, MoreHorizontal, ExternalLink } from 'lucide-react';
import { ColumnDef } from '@tanstack/react-table';
import { useReactTable, getCoreRowModel, getSortedRowModel, getFilteredRowModel, getPaginationRowModel, flexRender, createColumnHelper } from '@tanstack/react-table';

interface Order {
  id: string;
  store_id: string;
  channel: string;
  external_id: string;
  status: string;
  buyer_name: string;
  buyer_email: string;
  total_amount: number;
  paid_amount: number;
  shipping_cost: number;
  sla_deadline: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  carrier: string | null;
  created_at: string;
  updated_at: string;
  items: Array<{ name: string; quantity: number; unit_price: number }>;
}

const columnHelper = createColumnHelper<Order>();

const columns: ColumnDef<Order>[] = [
  columnHelper.accessor('external_id', {
    header: 'Pedido',
    cell: (info) => (
      <div>
        <p className="font-mono text-sm">{info.getValue()}</p>
        <p className="text-xs text-muted-foreground">{info.row.original.channel === 'mercadolivre' ? 'Mercado Livre' : 'Shopee'}</p>
      </div>
    ),
  }),
  columnHelper.accessor('buyer_name', {
    header: 'Comprador',
    cell: (info) => (
      <div>
        <p className="font-medium">{info.getValue()}</p>
        <p className="text-xs text-muted-foreground truncate max-w-[200px]">{info.row.original.buyer_email}</p>
      </div>
    ),
  }),
  columnHelper.accessor('total_amount', {
    header: 'Total',
    cell: (info) => <span className="font-semibold">{formatBRL(info.getValue())}</span>,
  }),
  columnHelper.accessor('status', {
    header: 'Status',
    cell: (info) => {
      const status = info.getValue();
      const configs: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
        pending: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-700', icon: <Clock className="h-3 w-3" /> },
        paid: { label: 'Pago', color: 'bg-blue-100 text-blue-700', icon: <Package className="h-3 w-3" /> },
        shipped: { label: 'Enviado', color: 'bg-green-100 text-green-700', icon: <Truck className="h-3 w-3" /> },
        delivered: { label: 'Entregue', color: 'bg-gray-100 text-gray-700', icon: <Package className="h-3 w-3" /> },
        cancelled: { label: 'Cancelado', color: 'bg-red-100 text-red-700', icon: <AlertTriangle className="h-3 w-3" /> },
        dispute: { label: 'Disputa', color: 'bg-purple-100 text-purple-700', icon: <AlertTriangle className="h-3 w-3" /> },
      };
      const config = configs[status] || { label: status, color: 'bg-gray-100 text-gray-700', icon: null };
      return (
        <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium', config.color)}>
          {config.icon} {config.label}
        </span>
      );
    },
  }),
  columnHelper.accessor('sla_deadline', {
    header: 'SLA',
    cell: (info) => {
      const deadline = info.getValue();
      if (!deadline) return <span className="text-muted-foreground">—</span>;
      
      const status = getSLAStatus(new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60);
      const hoursRemaining = (new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60);
      const slaStatus = getSLAStatus(hoursRemaining);
      
      const statusColors = {
        safe: 'text-success',
        warning: 'text-warning',
        critical: 'text-destructive',
        overdue: 'text-destructive font-bold',
      };
      
      return (
        <div className={cn('font-mono text-sm', statusColors[slaStatus])}>
          {hoursRemaining <= 0 ? 'Atrasado' : hoursRemaining < 1 ? `${Math.round(hoursRemaining * 60)}min` : `${hoursRemaining.toFixed(1)}h`}
        </div>
      );
    },
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Ações',
    cell: (info) => {
      const order = info.row.original;
      return (
        <div className="flex items-center gap-1">
          {order.tracking_url && (
            <a href={order.tracking_url} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded hover:bg-accent transition-colors" title="Rastrear">
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
          {order.status === 'paid' && (
            <button className="p-1.5 rounded hover:bg-accent transition-colors text-primary" title="Marcar como enviado">
              <Truck className="h-4 w-4" />
            </button>
          )}
        </div>
      );
    },
  }),
];

export default function OrdersPage() {
  const supabase = createClientComponentClient();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [dateRange, setDateRange] = useState(30);

  useEffect(() => {
    fetchOrders();
  }, [statusFilter, channelFilter, dateRange]);

  async function fetchOrders() {
    try {
      setLoading(true);
      let query = supabase
        .from('orders')
        .select(`
          *,
          items:order_items(name, quantity, unit_price)
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      if (statusFilter) query = query.eq('status', statusFilter);
      if (channelFilter) query = query.eq('channel', channelFilter);
      if (dateRange) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - dateRange);
        query = query.gte('created_at', startDate.toISOString());
      }

      const { data, error } = await query;
      if (error) throw error;
      setOrders(data || []);
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  }

  const table = useReactTable({
    data: orders,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const statusCounts = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Pedidos</h1>
          <p className="text-muted-foreground">Fila unificada Mercado Livre + Shopee</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={dateRange} onChange={(e) => setDateRange(Number(e.target.value))} className="border rounded-lg px-3 py-2 text-sm">
            <option value={7}>7 dias</option>
            <option value={30}>30 dias</option>
            <option value={90}>90 dias</option>
          </select>
        </div>
      </div>

      {/* Status Summary */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'paid', label: 'Pagos', color: 'bg-blue-100 text-blue-700' },
          { key: 'shipped', label: 'Enviados', color: 'bg-green-100 text-green-700' },
          { key: 'pending', label: 'Pendentes', color: 'bg-yellow-100 text-yellow-700' },
          { key: 'cancelled', label: 'Cancelados', color: 'bg-red-100 text-red-700' },
        ].map((s) => (
          <button
            key={s.key}
            onClick={() => setStatusFilter(statusFilter === s.key ? '' : s.key)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
              statusFilter === s.key ? s.color : 'bg-muted hover:bg-muted/80'
            )}
          >
            {s.label} ({statusCounts[s.key] || 0})
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por ID, comprador, email..."
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm"
          />
        </div>
        <select value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm w-full sm:w-48">
          <option value="">Todos os canais</option>
          <option value="mercadolivre">Mercado Livre</option>
          <option value="shopee">Shopee</option>
        </select>
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full" role="grid">
            <thead className="bg-muted/50">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-muted-foreground">
                    Carregando...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-muted-foreground">
                    Nenhum pedido encontrado
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-muted/50 transition-colors">
                    {table.getRowModel().rows.find(r => r.original.id === order.id)?.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="border-t px-4 py-3 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {orders.length} pedidos
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} className="p-1.5 rounded hover:bg-accent disabled:opacity-50">
              <ChevronDown className="h-4 w-4 rotate-180" />
            </button>
            <span className="text-sm">Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}</span>
            <button onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} className="p-1.5 rounded hover:bg-accent disabled:opacity-50">
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}