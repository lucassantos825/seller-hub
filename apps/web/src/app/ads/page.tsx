'use client';

import { useState } from 'react';
import { cn, formatBRL, formatPercent } from '@seller-hub/shared/utils';
import { Megaphone, Plus, TrendingUp, DollarSign, Tag, Loader2, Calendar, Target, BarChart2 } from 'lucide-react';

interface Campaign {
  id: string;
  name: string;
  channel: 'mercadolivre' | 'shopee';
  status: 'active' | 'paused' | 'completed';
  budget: number;
  spent: number;
  roas: number;
  acos: number;
  impressions: number;
  clicks: number;
  conversions: number;
  start_date: string;
  end_date: string | null;
}

interface Coupon {
  id: string;
  code: string;
  name: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_purchase: number;
  max_uses: number;
  used_count: number;
  valid_from: string;
  valid_until: string;
  status: 'active' | 'expired' | 'exhausted';
}

const mockCampaigns: Campaign[] = [
  {
    id: '1',
    name: 'Black Friday 2024',
    channel: 'mercadolivre',
    status: 'active',
    budget: 5000,
    spent: 3240,
    roas: 4.2,
    acos: 23.8,
    impressions: 125000,
    clicks: 3200,
    conversions: 156,
    start_date: '2024-11-20',
    end_date: '2024-11-30',
  },
  {
    id: '2',
    name: 'Natal - Eletrônicos',
    channel: 'shopee',
    status: 'active',
    budget: 3000,
    spent: 1890,
    roas: 3.8,
    acos: 26.3,
    impressions: 89000,
    clicks: 2100,
    conversions: 98,
    start_date: '2024-12-01',
    end_date: '2024-12-25',
  },
  {
    id: '3',
    name: 'Volta às Aulas',
    channel: 'mercadolivre',
    status: 'paused',
    budget: 2000,
    spent: 2000,
    roas: 2.1,
    acos: 47.6,
    impressions: 45000,
    clicks: 890,
    conversions: 23,
    start_date: '2025-01-15',
    end_date: '2025-02-15',
  },
];

const mockCoupons: Coupon[] = [
  {
    id: '1',
    code: 'BEMVINDO10',
    name: 'Boas-vindas 10%',
    discount_type: 'percentage',
    discount_value: 10,
    min_purchase: 100,
    max_uses: 500,
    used_count: 127,
    valid_from: '2024-11-01',
    valid_until: '2024-12-31',
    status: 'active',
  },
  {
    id: '2',
    code: 'FRETEGRATIS',
    name: 'Frete Grátis',
    discount_type: 'fixed',
    discount_value: 15,
    min_purchase: 200,
    max_uses: 200,
    used_count: 89,
    valid_from: '2024-11-15',
    valid_until: '2025-01-15',
    status: 'active',
  },
  {
    id: '3',
    code: 'NATAL20',
    name: 'Natal 20%',
    discount_type: 'percentage',
    discount_value: 20,
    min_purchase: 150,
    max_uses: 300,
    used_count: 300,
    valid_from: '2024-12-01',
    valid_until: '2024-12-25',
    status: 'exhausted',
  },
];

export default function AdsPage() {
  const [activeTab, setActiveTab] = useState<'campaigns' | 'coupons' | 'create'>('campaigns');
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-primary" />
            Ads & Cupons
          </h1>
          <p className="text-muted-foreground">ROAS/ACOS, campanhas e gestão de cupons (modo manual)</p>
        </div>
        <button onClick={() => { setActiveTab('create'); setCreating(true); }} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Nova Campanha/Cupom
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-card border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">ROAS Médio</p>
          <p className="text-2xl font-bold">3.7x</p>
          <p className="text-xs text-success">Meta: 4.0x</p>
        </div>
        <div className="bg-card border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">ACOS Médio</p>
          <p className="text-2xl font-bold">27.0%</p>
          <p className="text-xs text-warning">Limite: 30%</p>
        </div>
        <div className="bg-card border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Investimento Total</p>
          <p className="text-2xl font-bold">{formatBRL(7130)}</p>
          <p className="text-xs text-muted-foreground">de R$ 10.000</p>
        </div>
        <div className="bg-card border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Conversões</p>
          <p className="text-2xl font-bold">277</p>
          <p className="text-xs text-muted-foreground">CPA médio R$ 25,70</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-card border rounded-lg overflow-hidden">
        <div className="border-b flex gap-1 p-1">
          {[
            { key: 'campaigns', label: 'Campanhas', icon: BarChart2 },
            { key: 'coupons', label: 'Cupons', icon: Tag },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'px-4 py-2 text-sm font-medium rounded transition-colors',
                  activeTab === tab.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon className="h-4 w-4 mr-2" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-4">
          {activeTab === 'campaigns' && <CampaignsTable campaigns={mockCampaigns} />}
          {activeTab === 'coupons' && <CouponsTable coupons={mockCoupons} />}
          {activeTab === 'create' && <CreateForm onClose={() => { setActiveTab('campaigns'); setCreating(false); }} />}
        </div>
      </div>
    </div>
  );
}

function CampaignsTable({ campaigns }: { campaigns: Campaign[] }) {
  const statusColors: Record<string, string> = {
    active: 'bg-green-100 text-green-700',
    paused: 'bg-yellow-100 text-yellow-700',
    completed: 'bg-gray-100 text-gray-700',
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b">
            <th className="pb-3 pr-4">Campanha</th>
            <th className="pb-3 pr-4">Canal</th>
            <th className="pb-3 pr-4">Status</th>
            <th className="pb-3 pr-4 text-right">Orçamento</th>
            <th className="pb-3 pr-4 text-right">Gasto</th>
            <th className="pb-3 pr-4 text-right">ROAS</th>
            <th className="pb-3 pr-4 text-right">ACOS</th>
            <th className="pb-3 pr-4 text-right">Conversões</th>
            <th className="pb-3 pr-4">Período</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {campaigns.map((c) => (
            <tr key={c.id} className="hover:bg-muted/50">
              <td className="py-3 pr-4">
                <p className="font-medium">{c.name}</p>
                <p className="text-xs text-muted-foreground">{c.impressions.toLocaleString()} impressões</p>
              </td>
              <td className="py-3 pr-4">
                <span className={cn('px-2 py-0.5 text-xs rounded', c.channel === 'mercadolivre' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700')}>
                  {c.channel === 'mercadolivre' ? 'Mercado Livre' : 'Shopee'}
                </span>
              </td>
              <td className="py-3 pr-4">
                <span className={cn('px-2 py-0.5 text-xs rounded font-medium', statusColors[c.status])}>
                  {c.status}
                </span>
              </td>
              <td className="py-3 pr-4 text-right font-mono">{formatBRL(c.budget)}</td>
              <td className="py-3 pr-4 text-right font-mono">{formatBRL(c.spent)}</td>
              <td className="py-3 pr-4 text-right font-mono font-semibold text-success">{c.roas.toFixed(1)}x</td>
              <td className="py-3 pr-4 text-right font-mono {c.acos > 30 ? 'text-destructive' : 'text-success'}">{c.acos.toFixed(1)}%</td>
              <td className="py-3 pr-4 text-right font-mono">{c.conversions}</td>
              <td className="py-3 pr-4 text-xs text-muted-foreground">
                {formatDate(c.start_date)} - {c.end_date ? formatDate(c.end_date) : 'Indeterminado'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CouponsTable({ coupons }: { coupons: Coupon[] }) {
  const statusColors: Record<string, string> = {
    active: 'bg-green-100 text-green-700',
    expired: 'bg-red-100 text-red-700',
    exhausted: 'bg-gray-100 text-gray-700',
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b">
              <th className="pb-3 pr-4">Código</th>
              <th className="pb-3 pr-4">Nome</th>
              <th className="pb-3 pr-4">Desconto</th>
              <th className="pb-3 pr-4 text-right">Mín. Compra</th>
              <th className="pb-3 pr-4 text-right">Usos</th>
              <th className="pb-3 pr-4">Validade</th>
              <th className="pb-3 pr-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-muted/50">
                <td className="py-3 pr-4 font-mono font-medium">{c.code}</td>
                <td className="py-3 pr-4">{c.name}</td>
                <td className="py-3 pr-4">
                  {c.discount_type === 'percentage' ? `${c.discount_value}%` : formatBRL(c.discount_value)}
                </td>
                <td className="py-3 pr-4 text-right font-mono">{formatBRL(c.min_purchase)}</td>
                <td className="py-3 pr-4 text-right">{c.used_count} / {c.max_uses}</td>
                <td className="py-3 pr-4 text-xs text-muted-foreground">
                  {formatDate(c.valid_from)} - {formatDate(c.valid_until)}
                </td>
                <td className="py-3 pr-4">
                  <span className={cn('px-2 py-0.5 text-xs rounded font-medium', statusColors[c.status])}>
                    {c.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CreateForm({ onClose }: { onClose: () => void }) {
  const [type, setType] = useState<'campaign' | 'coupon'>('campaign');
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Criar {type === 'campaign' ? 'Campanha' : 'Cupom'}</h2>
        <button onClick={onClose} className="p-2 rounded hover:bg-accent"><X className="h-5 w-5" /></button>
      </div>
      <div className="flex gap-4 mb-6">
        <button onClick={() => setType('campaign')} className={cn('px-4 py-2 rounded-lg', type === 'campaign' ? 'bg-primary text-primary-foreground' : 'bg-muted')}>Campanha</button>
        <button onClick={() => setType('coupon')} className={cn('px-4 py-2 rounded-lg', type === 'coupon' ? 'bg-primary text-primary-foreground' : 'bg-muted')}>Cupom</button>
      </div>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onClose(); }}>
        {type === 'campaign' ? (
          <>
            <div className="grid grid-cols-2 gap-4">
              <input placeholder="Nome da campanha" className="px-3 py-2 border rounded-lg" required />
              <select className="px-3 py-2 border rounded-lg"><option value="mercadolivre">Mercado Livre</option><option value="shopee">Shopee</option></select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <input type="number" step="0.01" placeholder="Orçamento (R$)" className="px-3 py-2 border rounded-lg" />
              <input type="date" className="px-3 py-2 border rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <input type="date" placeholder="Data fim" className="px-3 py-2 border rounded-lg" />
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <input placeholder="Código (ex: NATAL20)" className="px-3 py-2 border rounded-lg uppercase" required />
              <input placeholder="Nome do cupom" className="px-3 py-2 border rounded-lg" required />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <select className="px-3 py-2 border rounded-lg"><option value="percentage">%</option><option value="fixed">R$</option></select>
              <input type="number" step="0.01" placeholder="Valor" className="px-3 py-2 border rounded-lg" />
              <input type="number" step="0.01" placeholder="Compra mín. (R$)" className="px-3 py-2 border rounded-lg" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <input type="number" placeholder="Max. usos" className="px-3 py-2 border rounded-lg" />
              <input type="date" placeholder="Válido de" className="px-3 py-2 border rounded-lg" />
              <input type="date" placeholder="Válido até" className="px-3 py-2 border rounded-lg" />
            </div>
          </>
        )}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border hover:bg-accent">Cancelar</button>
          <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-primary-foreground">Salvar</button>
        </div>
      </form>
    </div>
  );
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('pt-BR');
}

function formatBRL(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}