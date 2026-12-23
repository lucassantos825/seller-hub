'use client';

import { cn } from '@seller-hub/shared/utils';
import { formatPercent } from '@seller-hub/shared/utils';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from 'recharts';

interface MarginData {
  preset: string;
  name: string;
  avg_margin: number;
  items_count: number;
}

const PRESET_COLORS: Record<string, string> = {
  rapido: 'hsl(var(--warning))',
  equilibrado: 'hsl(var(--primary))',
  'margem-alta': 'hsl(var(--success))',
};

interface MarginChartProps {
  data: MarginData[];
}

export function MarginChart({ data }: MarginChartProps) {
  if (!data.length) {
    return (
      <div className="h-64 flex items-center justify-center">
        <p className="text-muted-foreground">Sem dados de margem</p>
      </div>
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
            axisLine={{ stroke: 'hsl(var(--border))' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => formatPercent(value)}
            domain={[0, 'auto']}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: 'var(--radius)',
            }}
            formatter={(value: number) => [formatPercent(value), 'Margem média']}
          />
          <Legend />
          <Bar dataKey="avg_margin" name="Margem Média" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell key={index} fill={PRESET_COLORS[entry.preset] || 'hsl(var(--primary))'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {data.map((entry) => (
          <div key={entry.preset} className="p-2 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground">{entry.name}</p>
            <p className="font-semibold">{formatPercent(entry.avg_margin)}</p>
            <p className="text-xs text-muted-foreground">{entry.items_count} itens</p>
          </div>
        ))}
      </div>
    </div>
  );
}