'use client';

import { useState } from 'react';
import { cn, formatBRL, formatPercent } from '@/lib/shared/utils';
import { Calculator, Zap, Scale, TrendingUp, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';
import { PRICING_PRESETS } from '@/lib/shared/constants';
import type { PricingPresetKey } from '@/lib/shared/constants';

interface MarginResult {
  suggestedPrice: number;
  grossProfit: number;
  netMargin: number;
  meetsMinMargin: boolean;
  breakdown: {
    commission: number;
    fixedFee: number;
    shipping: number;
    tax: number;
    cogs: number;
    ads: number;
  };
}

const PRESET_CONFIG = {
  rapido: { icon: Zap, label: 'Rápido', desc: 'Margem mínima 10%', color: 'text-warning bg-warning/10' },
  equilibrado: { icon: Scale, label: 'Equilibrado', desc: 'Margem mínima 20%', color: 'text-primary bg-primary/10' },
  'margem-alta': { icon: TrendingUp, label: 'Margem Alta', desc: 'Margem mínima 35%', color: 'text-success bg-success/10' },
} as const;

function calculateSuggestedPrice(cogs: number, preset: PricingPresetKey): MarginResult {
  const config = PRICING_PRESETS[preset];
  const denominator = 1 - config.defaultCommissionPct - config.defaultTaxPct - config.minMarginPct;
  if (denominator <= 0) {
    return {
      suggestedPrice: cogs * 2,
      grossProfit: 0,
      netMargin: 0,
      meetsMinMargin: false,
      breakdown: { commission: 0, fixedFee: 0, shipping: 0, tax: 0, cogs, ads: 0 },
    };
  }
  const price = (config.defaultFixedFee + config.defaultShippingCost + cogs) / denominator;
  const commission = price * config.defaultCommissionPct;
  const tax = price * config.defaultTaxPct;
  const grossProfit = price - commission - config.defaultFixedFee - config.defaultShippingCost - tax - cogs;
  const netMargin = price > 0 ? grossProfit / price : 0;

  return {
    suggestedPrice: price,
    grossProfit,
    netMargin,
    meetsMinMargin: netMargin >= config.minMarginPct,
    breakdown: {
      commission,
      fixedFee: config.defaultFixedFee,
      shipping: config.defaultShippingCost,
      tax,
      cogs,
      ads: 0,
    },
  };
}

export default function MarginPage() {
  const [cogs, setCogs] = useState('');
  const [shipping, setShipping] = useState(15);
  const [fixedFee, setFixedFee] = useState(5);
  const [commission, setCommission] = useState(16);
  const [tax, setTax] = useState(4);
  const [ads, setAds] = useState(0);
  const [activePreset, setActivePreset] = useState<PricingPresetKey>('equilibrado');
  const [results, setResults] = useState<Record<PricingPresetKey, MarginResult>>({
    rapido: calculateSuggestedPrice(0, 'rapido'),
    equilibrado: calculateSuggestedPrice(0, 'equilibrado'),
    'margem-alta': calculateSuggestedPrice(0, 'margem-alta'),
  });
  const [calculating, setCalculating] = useState(false);

  function handleCalculate() {
    const cogsValue = parseFloat(cogs) || 0;
    setCalculating(true);
    // Simulate async calculation
    setTimeout(() => {
      const newResults: Record<PricingPresetKey, MarginResult> = {
        rapido: calculateSuggestedPrice(cogsValue, 'rapido'),
        equilibrado: calculateSuggestedPrice(cogsValue, 'equilibrado'),
        'margem-alta': calculateSuggestedPrice(cogsValue, 'margem-alta'),
      };
      // Override with custom params for active preset
      const customConfig = {
        defaultCommissionPct: commission / 100,
        defaultFixedFee: fixedFee,
        defaultShippingCost: shipping,
        defaultTaxPct: tax / 100,
        minMarginPct: PRICING_PRESETS[activePreset].minMarginPct,
      };
      const denominator = 1 - customConfig.defaultCommissionPct - customConfig.defaultTaxPct - customConfig.minMarginPct;
      if (denominator > 0) {
        const price = (customConfig.defaultFixedFee + customConfig.defaultShippingCost + cogsValue + ads) / denominator;
        const comm = price * customConfig.defaultCommissionPct;
        const tx = price * customConfig.defaultTaxPct;
        const gp = price - comm - customConfig.defaultFixedFee - customConfig.defaultShippingCost - tx - cogsValue - ads;
        const nm = price > 0 ? gp / price : 0;
        newResults[activePreset] = {
          suggestedPrice: price,
          grossProfit: gp,
          netMargin: nm,
          meetsMinMargin: nm >= customConfig.minMarginPct,
          breakdown: { commission: comm, fixedFee: customConfig.defaultFixedFee, shipping: customConfig.defaultShippingCost, tax: tx, cogs: cogsValue, ads },
        };
      }
      setResults(newResults);
      setCalculating(false);
    }, 300);
  }

  function handleCogsChange(value: string) {
    setCogs(value);
    if (value) handleCalculate();
  }

  const activeResult = results[activePreset];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Previsão de Lucro</h1>
        <p className="text-muted-foreground">Calcule margem líquida e preço sugerido por preset</p>
      </div>

      {/* Input Form */}
      <div className="bg-card border rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium mb-1">CMV (Custo da Mercadoria) *</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">R$</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={cogs}
                onChange={(e) => handleCogsChange(e.target.value)}
                className="w-full pl-7 pr-4 py-2 border rounded-lg text-right text-lg font-medium"
                placeholder="0,00"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Frete (R$)</label>
            <input type="number" step="0.01" min="0" value={shipping} onChange={(e) => setShipping(parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Tarifa Fixa (R$)</label>
            <input type="number" step="0.01" min="0" value={fixedFee} onChange={(e) => setFixedFee(parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Comissão (%)</label>
            <input type="number" step="0.1" min="0" max="100" value={commission} onChange={(e) => setCommission(parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Imposto (%)</label>
            <input type="number" step="0.1" min="0" max="100" value={tax} onChange={(e) => setTax(parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Custo Ads (R$)</label>
            <input type="number" step="0.01" min="0" value={ads} onChange={(e) => setAds(parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
        </div>

        <button
          onClick={handleCalculate}
          disabled={calculating || !cogs}
          className="w-full md:w-auto px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {calculating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
          Calcular
        </button>
      </div>

      {/* Results - Three Presets Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(['rapido', 'equilibrado', 'margem-alta'] as PricingPresetKey[]).map((preset) => {
          const config = PRESET_CONFIG[preset];
          const result = results[preset];
          const Icon = config.icon;

          return (
            <div key={preset} className={cn('bg-card border rounded-lg p-6 relative', activePreset === preset && 'border-primary ring-1 ring-primary')}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Icon className={cn('h-5 w-5', config.color.replace('bg-', '').replace('/10', ''))} />
                  <div>
                    <h3 className="font-semibold">{config.label}</h3>
                    <p className="text-xs text-muted-foreground">{config.desc}</p>
                  </div>
                </div>
                <button
                  onClick={() => setActivePreset(preset)}
                  className={cn('p-1.5 rounded', activePreset === preset ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent')}
                >
                  {activePreset === preset ? <CheckCircle className="h-4 w-4" /> : null}
                </button>
              </div>

              <div className="space-y-3">
                <div className={cn('p-4 rounded-lg text-center', result.meetsMinMargin ? 'bg-success/10' : 'bg-destructive/10')}>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Preço Sugerido</p>
                  <p className="text-3xl font-bold font-mono">{formatBRL(result.suggestedPrice)}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className={cn('p-3 rounded-lg text-center', result.grossProfit >= 0 ? 'bg-success/10' : 'bg-destructive/10')}>
                    <p className="text-xs text-muted-foreground">Lucro</p>
                    <p className={cn('font-semibold font-mono', result.grossProfit >= 0 ? 'text-success' : 'text-destructive')}>
                      {formatBRL(result.grossProfit)}
                    </p>
                  </div>
                  <div className={cn('p-3 rounded-lg text-center', result.meetsMinMargin ? 'bg-success/10' : 'bg-destructive/10')}>
                    <p className="text-xs text-muted-foreground">Margem</p>
                    <p className={cn('font-semibold font-mono', result.meetsMinMargin ? 'text-success' : 'text-destructive')}>
                      {formatPercent(result.netMargin)}
                    </p>
                  </div>
                </div>

                <div className={cn('p-3 rounded-lg flex items-center gap-2', result.meetsMinMargin ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive')}>
                  {result.meetsMinMargin ? <CheckCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                  <span className="text-sm font-medium">
                    {result.meetsMinMargin ? 'Atende margem mínima' : 'Abaixo da margem mínima'}
                  </span>
                </div>

                {/* Breakdown */}
                <details className="mt-4">
                  <summary className="text-xs text-muted-foreground cursor-pointer flex items-center gap-1">
                    Ver composição de custos
                    <ChevronDown className="h-3 w-3" />
                  </summary>
                  <div className="mt-2 space-y-1 text-xs">
                    <div className="flex justify-between"><span>Comissão</span><span>{formatBRL(result.breakdown.commission)}</span></div>
                    <div className="flex justify-between"><span>Tarifa Fixa</span><span>{formatBRL(result.breakdown.fixedFee)}</span></div>
                    <div className="flex justify-between"><span>Frete</span><span>{formatBRL(result.breakdown.shipping)}</span></div>
                    <div className="flex justify-between"><span>Imposto</span><span>{formatBRL(result.breakdown.tax)}</span></div>
                    <div className="flex justify-between"><span>CMV</span><span>{formatBRL(result.breakdown.cogs)}</span></div>
                    {result.breakdown.ads > 0 && <div className="flex justify-between"><span>Ads</span><span>{formatBRL(result.breakdown.ads)}</span></div>}
                    <div className="flex justify-between border-t pt-1 font-medium"><span>Total Custos</span><span>{formatBRL(result.breakdown.commission + result.breakdown.fixedFee + result.breakdown.shipping + result.breakdown.tax + result.breakdown.cogs + result.breakdown.ads)}</span></div>
                  </div>
                </details>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Preset Detail */}
      {activeResult && (
        <div className="bg-card border rounded-lg p-6">
          <h3 className="font-semibold mb-4">Detalhamento: {PRESET_CONFIG[activePreset].label}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground">Preço de Venda</p>
              <p className="text-2xl font-bold font-mono">{formatBRL(activeResult.suggestedPrice)}</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground">Lucro Líquido</p>
              <p className={cn('text-2xl font-bold font-mono', activeResult.grossProfit >= 0 ? 'text-success' : 'text-destructive')}>
                {formatBRL(activeResult.grossProfit)}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground">Margem Líquida</p>
              <p className={cn('text-2xl font-bold font-mono', activeResult.meetsMinMargin ? 'text-success' : 'text-destructive')}>
                {formatPercent(activeResult.netMargin)}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground">Margem Mínima</p>
              <p className="text-2xl font-bold font-mono">{formatPercent(PRESETS[activePreset].minMarginPct)}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b">
                  <th className="pb-2">Componente</th>
                  <th className="pb-2 text-right">Valor (R$)</th>
                  <th className="pb-2 text-right">% do Preço</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b"><td>Preço de Venda</td><td className="text-right font-medium">{formatBRL(activeResult.suggestedPrice)}</td><td className="text-right">100%</td></tr>
                <tr className="border-b text-destructive"><td>Comissão ({commission}%)</td><td className="text-right">{formatBRL(activeResult.breakdown.commission)}</td><td className="text-right">{(activeResult.breakdown.commission / activeResult.suggestedPrice * 100).toFixed(1)}%</td></tr>
                <tr className="border-b text-destructive"><td>Tarifa Fixa</td><td className="text-right">{formatBRL(activeResult.breakdown.fixedFee)}</td><td className="text-right">{(activeResult.breakdown.fixedFee / activeResult.suggestedPrice * 100).toFixed(1)}%</td></tr>
                <tr className="border-b text-destructive"><td>Frete</td><td className="text-right">{formatBRL(activeResult.breakdown.shipping)}</td><td className="text-right">{(activeResult.breakdown.shipping / activeResult.suggestedPrice * 100).toFixed(1)}%</td></tr>
                <tr className="border-b text-destructive"><td>Imposto ({tax}%)</td><td className="text-right">{formatBRL(activeResult.breakdown.tax)}</td><td className="text-right">{(activeResult.breakdown.tax / activeResult.suggestedPrice * 100).toFixed(1)}%</td></tr>
                <tr className="border-b text-destructive"><td>CMV</td><td className="text-right">{formatBRL(activeResult.breakdown.cogs)}</td><td className="text-right">{(activeResult.breakdown.cogs / activeResult.suggestedPrice * 100).toFixed(1)}%</td></tr>
                {ads > 0 && <tr className="border-b text-destructive"><td>Ads</td><td className="text-right">{formatBRL(activeResult.breakdown.ads)}</td><td className="text-right">{(activeResult.breakdown.ads / activeResult.suggestedPrice * 100).toFixed(1)}%</td></tr>}
                <tr className="font-semibold"><td>Lucro Líquido</td><td className="text-right text-success">{formatBRL(activeResult.grossProfit)}</td><td className="text-right text-success">{formatPercent(activeResult.netMargin)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
