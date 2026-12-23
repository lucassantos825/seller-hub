'use client';

import { cn } from '@seller-hub/shared/utils';
import { AlertTriangle, Clock, Truck, CheckCircle, XCircle } from 'lucide-react';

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

interface SLAAlertCardProps {
  orders: SLAOrder[];
}

function getStatusConfig(status: string) {
  switch (status) {
    case 'overdue':
      return { icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10', label: 'Atrasado' };
    case 'critical':
      return { icon: AlertTriangle, color: 'text-destructive', bg: 'bg-destructive/10', label: 'Crítico (<1h)' };
    case 'warning':
      return { icon: Clock, color: 'text-warning', bg: 'bg-warning/10', label: 'Atenção (<4h)' };
    default:
      return { icon: CheckCircle, color: 'text-success', bg: 'bg-success/10', label: 'No prazo' };
  }
}

function formatHours(hours: number) {
  if (hours <= 0) return 'Atrasado';
  if (hours < 1) return `${Math.round(hours * 60)}min`;
  return `${hours.toFixed(1)}h`;
}

export function SLAAlertCard({ orders }: SLAAlertCardProps) {
  const criticalOrders = orders.filter(o => o.sla_status === 'critical' || o.sla_status === 'overdue');
  const warningOrders = orders.filter(o => o.sla_status === 'warning');

  if (orders.length === 0) {
    return (
      <div className="bg-card border rounded-lg p-4">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-success" />
          SLA de Despacho
        </h3>
        <div className="text-center py-8">
          <CheckCircle className="h-12 w-12 text-success mx-auto mb-3" />
          <p className="text-muted-foreground">Todos os pedidos dentro do prazo</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Truck className="h-5 w-5" />
          SLA de Despacho
        </h3>
        <div className="flex items-center gap-2">
          <span className={cn('px-2 py-0.5 text-xs font-medium rounded', criticalOrders.length > 0 ? 'bg-destructive/10 text-destructive' : 'bg-warning/10 text-warning')}>
            {criticalOrders.length} crítico{criticalOrders.length !== 1 ? 's' : ''}
          </span>
          {warningOrders.length > 0 && (
            <span className="px-2 py-0.5 text-xs font-medium rounded bg-warning/10 text-warning">
              {warningOrders.length} atenção
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2 max-h-64 overflow-y-auto">
        {orders.slice(0, 10).map((order) => {
          const config = getStatusConfig(order.sla_status);
          const Icon = config.icon;

          return (
            <div
              key={order.id}
              className={cn('flex items-center gap-3 p-3 rounded-lg border', config.bg)}
            >
              <Icon className={cn('h-5 w-5 flex-shrink-0', config.color)} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm text-muted-foreground">{order.external_id}</span>
                  <span className="px-1.5 py-0.5 text-xs rounded bg-muted">{order.channel}</span>
                </div>
                <p className="text-sm truncate">{order.buyer_name}</p>
              </div>
              <div className="text-right">
                <p className={cn('text-lg font-mono font-semibold', config.color)}>
                  {formatHours(order.hours_remaining)}
                </p>
                <p className="text-xs text-muted-foreground">{config.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {orders.length > 10 && (
        <div className="mt-3 text-center">
          <span className="text-sm text-muted-foreground">
            +{orders.length - 10} pedido{orders.length - 10 !== 1 ? 's' : ''} em risco
          </span>
        </div>
      )}
    </div>
  );
}