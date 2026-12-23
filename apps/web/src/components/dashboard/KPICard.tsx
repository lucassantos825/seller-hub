'use client';

import { cn } from '@seller-hub/shared/utils';
import { ReactNode } from 'react';

interface KPICardProps {
  title: string;
  value: string | number;
  change?: string;
  changeColor?: string;
  icon: ReactNode;
  trend?: ReactNode;
  subtitle?: string;
}

export function KPICard({ title, value, change, changeColor, icon, trend, subtitle }: KPICardProps) {
  return (
    <div className="bg-card border rounded-lg p-4">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold mt-1 truncate">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </div>
      </div>
      {(change || trend) && (
        <div className="mt-3 flex items-center gap-2">
          {trend && <span className={cn('flex', changeColor)}>{trend}</span>}
          {change && (
            <span className={cn('text-xs font-medium', changeColor)}>
              {change} vs período anterior
            </span>
          )}
        </div>
      )}
    </div>
  );
}