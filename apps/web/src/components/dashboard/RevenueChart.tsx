'use client';

import { cn } from '@seller-hub/shared/utils';
import { formatBRL, formatDate } from '@seller-hub/shared/utils';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface DailyData {
  date: string;
  revenue: number;
  profit: number;
  orders: number;
}

interface RevenueChartProps {
  data: DailyData[];
}

export function RevenueChart({ data }: RevenueChartProps) {
  if (!data.length) {
    return (
      <div className="bg-card border rounded-lg p-4 h-64 flex items-center justify-center">
        <p className="text-muted-foreground">Sem dados no período</p>
      </div>
    );
  }

  const formattedData = data.map((d) => ({
    ...d,
    dateLabel: formatDate(d.date),
  }));

  return (
    <div className="bg-card border rounded-lg p-4 h-64">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Faturamento Diário</h3>
        <Legend
          wrapper={(props) => (
            <div className="flex items-center gap-4" {...props} />
          )}
        />
      </div>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={formattedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="dateLabel"
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => formatBRL(value).replace('R$\u00A0', '')}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: 'var(--radius)',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              }}
              formatter={(value: number, name: string) => [
                name === 'revenue' ? 'Faturamento' : 'Lucro',
                formatBRL(value),
              ]}
              labelFormatter={(date) => formatDate(date)}
            />
            <Legend />
            <Area
              type="monotone"
              dataKey="revenue"
              name="Faturamento"
              stroke="hsl(var(--primary))"
              fillOpacity={1}
              fill="url(#revenueGradient)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="profit"
              name="Lucro"
              stroke="hsl(var(--success))"
              fillOpacity={1}
              fill="url(#profitGradient)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}