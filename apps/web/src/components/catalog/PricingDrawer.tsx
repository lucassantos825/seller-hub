'use client';

import { useState, useEffect } from 'react';
import { cn, formatBRL, formatPercent } from '@seller-hub/shared/utils';
import { X, AlertTriangle, CheckCircle, Loader2, Zap, Balance, TrendingUp } from 'lucide-react';
import { PRESETS } from '@seller-hub/shared/constants';
import type { PricingPresetKey } from '@seller-hub/shared/constants';

interface PricingDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Array<{
    id: string;
    sku: string;
    name: string;
    cogs: number;
    variants?: Array<{ id: string; sku: string; name: string; cogs: number }>;
  }>;
}

interface MarginCalculation {
  preset: PricingPresetKey;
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

const PRESET_ICONS: Record<PricingPresetKey, React.ComponentType<{ className?: string }>> = {
  rapido: Zap,
  equilibrado: Balance,
  'margem-alta': TrendingUp,
};

const PRESET_LABELS: Record<PricingPresetKey, string> = {
  rapido: 'Rápido',
  equilibrado: 'Equilibrado',
  'margem-alta': 'Margem Alta',
};

const PRESET_DESCRIPTIONS: Record<PricingPresetKey, string> = {
  rapido: 'Venda rápida, margem mínima (10%)',
  equilibrado: 'Equilíbrio entre velocidade e lucro (20%)',
  'margem-alta': 'Máximo lucro por venda (35%)',
};

function calculateMargin(price: number, cogs: number, preset: PricingPresetKey): MarginCalculation {
  const config = PRESETS[preset];
  const commission = price * config.defaultCommissionPct;
  const tax = price * config.defaultTaxPct;
  const grossProfit = price - commission - config.defaultFixedFee - config.defaultShippingCost - tax - cogs - 0; // ads = 0 for now
  const netMargin = price > 0 ? grossProfit / price : 0;
  const meetsMinMargin = netMargin >= config.minMarginPct;

  return {
    preset,
    suggestedPrice: price,
    grossProfit,
    netMargin,
    meetsMinMargin,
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

function calculateSuggestedPrice(cogs: number, preset: PricingPresetKey): number {
  const config = PRESETS[preset];
  const denominator = 1 - config.defaultCommissionPct - config.defaultTaxPct - config.minMarginPct;
  if (denominator <= 0) return cogs * 2; // fallback
  return (config.defaultFixedFee + config.defaultShippingCost + cogs) / denominator;
}

export function PricingDrawer({ open, onOpenChange, products }: PricingDrawerProps) {
  const [activePreset, setActivePreset] = useState<PricingPresetKey>('equilibrado');
  const [calculations, setCalculations] = useState<Record<string, Record<PricingPresetKey, MarginCalculation>>>({});
  const [customPrices, setCustomPrices] = useState<Record<string, number>>({});
  const [publishing, setPublishing] = useState(false);

  // Calculate margins for all products and presets
  useEffect(() => {
    const newCalculations: Record<string, Record<PricingPresetKey, MarginCalculation>> = {};
    const presets: PricingPresetKey[] = ['rapido', 'equilibrado', 'margem-alta'];

    products.forEach((product) => {
      const items = product.variants?.length ? product.variants : [{ id: product.id, sku: product.sku, name: product.name, cogs: product.cogs }];
      
      items.forEach((item) => {
        const key = `${product.id}-${item.id}`;
        newCalculations[key] = {} as Record<PricingPresetKey, MarginCalculation>;
        
        presets.forEach((preset) => {
          const suggestedPrice = calculateSuggestedPrice(item.cogs, preset);
          newCalculations[key][preset] = calculateMargin(suggestedPrice, item.cogs, preset);
        });
      });
    });

    setCalculations(newCalculations);
  }, [products]);

  const allMeetMargin = Object.values(calculations).every(
    (presets) => presets[activePreset]?.meetsMinMargin
  );

  function handleCustomPriceChange(itemKey: string, price: number) {
    setCustomPrices((prev) => ({ ...prev, [itemKey]: price }));
    const itemCalc = calculations[itemKey];
    if (itemCalc) {
      const presetConfig = PRESETS[activePreset];
      const commission = price * presetConfig.defaultCommissionPct;
      const tax = price * presetConfig.defaultTaxPct;
      const grossProfit = price - commission - presetConfig.defaultFixedFee - presetConfig.defaultShippingCost - tax - itemCalc.breakdown.cogs;
      const netMargin = price > 0 ? grossProfit / price : 0;
      
      setCalculations((prev) => ({
        ...prev,
        [itemKey]: {
          ...prev[itemKey],
          [activePreset]: {
            ...prev[itemKey][activePreset],
            suggestedPrice: price,
            grossProfit,
            netMargin,
            meetsMinMargin: netMargin >= presetConfig.minMarginPct,
            breakdown: {
              ...prev[itemKey][activePreset].breakdown,
              commission,
              tax,
            },
          },
        },
      }));
    }
  }

  async function handlePublish() {
    setPublishing(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setPublishing(false);
    onOpenChange(false);
    // In real app: call batch publish API
    console.log('Publish products with prices:', customPrices);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={() => onOpenChange(false)} />
      <div className="relative w-full sm:max-w-4xl max-h-[90vh] bg-card shadow-xl rounded-t-lg sm:rounded-lg animate-in slide-in-from-right sm:slide-in-from-bottom">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-card border-b px-4 py-3 flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Precificação em Lote</h2>
            <p className="text-sm text-muted-foreground">{products.length} produto{products.length !== 1 ? 's' : ''} selecionado{products.length !== 1 ? 's' : ''}</p>
          </div>
          <button onClick={() => onOpenChange(false)} className="p-2 rounded-lg hover:bg-accent transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Preset Tabs */}
        <div className="border-b px-4">
          <div className="flex gap-1 overflow-x-auto pb-1">
            {(['rapido', 'equilibrado', 'margem-alta'] as PricingPresetKey[]).map((preset) => {
              const Icon = PRESET_ICONS[preset];
              const allMeet = Object.values(calculations).every((c) => c[preset]?.meetsMinMargin);
              
              return (
                <button
                  key={preset}
                  onClick={() => setActivePreset(preset)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-medium whitespace-nowrap transition-colors',
                    activePreset === preset
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{PRESET_LABELS[preset]}</span>
                  {allMeet && <CheckCircle className="h-3.5 w-3.5 text-success" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Products List */}
        <div className="p-4 max-h-[60vh] overflow-y-auto space-y-4">
          {products.flatMap((product) => {
            const items = product.variants?.length ? product.variants : [{ id: product.id, sku: product.sku, name: product.name, cogs: product.cogs }];
            
            return items.map((item) => {
              const key = `${product.id}-${item.id}`;
              const calc = calculations[key]?.[activePreset];
              const customPrice = customPrices[key];
              const displayPrice = customPrice ?? calc?.suggestedPrice ?? 0;
              
              return (
                <div key={key} className="border rounded-lg p-4 bg-muted/30">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.name}</p>
                      <p className="text-sm text-muted-foreground">SKU: {item.sku} • CMV: {formatBRL(item.cogs)}</p>
                    </div>
                    {calc && !calc.meetsMinMargin && (
                      <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-destructive/10 text-destructive text-xs">
                        <AlertTriangle className="h-3 w-3" />
                        <span>Margem abaixo do mínimo ({formatPercent(PRESETS[activePreset].minMarginPct)})</span>
                      </div>
                    )}
                  </div>

                  {/* Price Input & Margin Preview */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-xs text-muted-foreground mb-1">Preço de Venda</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">R$</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={displayPrice.toFixed(2)}
                          onChange={(e) => handleCustomPriceChange(key, parseFloat(e.target.value) || 0)}
                          className={cn(
                            'w-full pl-7 pr-4 py-2 border rounded-lg text-right',
                            calc && !calc.meetsMinMargin && 'border-destructive/50 focus:ring-destructive/50'
                          )}
                        />
                      </div>
                    </div>

                    {calc && (
                      <>
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Lucro</label>
                          <div className={cn('font-mono font-semibold', calc.grossProfit >= 0 ? 'text-success' : 'text-destructive')}>
                            {formatBRL(calc.grossProfit)}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Margem</label>
                          <div className={cn('font-mono font-semibold', calc.meetsMinMargin ? 'text-success' : 'text-destructive')}>
                            {formatPercent(calc.netMargin)}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Status</label>
                          <div className={cn('flex items-center gap-1 font-medium', calc.meetsMinMargin ? 'text-success' : 'text-destructive')}>
                            {calc.meetsMinMargin ? <CheckCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                            {calc.meetsMinMargin ? 'OK' : 'Baixa'}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Breakdown */}
                  {calc && (
                    <details className="mt-3">
                      <summary className="text-xs text-muted-foreground cursor-pointer flex items-center gap-1">
                        Ver composição
                        <ChevronDown className="h-3 w-3" />
                      </summary>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                        <div className="p-2 bg-muted rounded">
                          <p className="text-muted-foreground">Comissão</p>
                          <p className="font-medium">{formatBRL(calc.breakdown.commission)}</p>
                        </div>
                        <div className="p-2 bg-muted rounded">
                          <p className="text-muted-foreground">Tarifa Fixa</p>
                          <p className="font-medium">{formatBRL(calc.breakdown.fixedFee)}</p>
                        </div>
                        <div className="p-2 bg-muted rounded">
                          <p className="text-muted-foreground">Frete</p>
                          <p className="font-medium">{formatBRL(calc.breakdown.shipping)}</p>
                        </div>
                        <div className="p-2 bg-muted rounded">
                          <p className="text-muted-foreground">Imposto</p>
                          <p className="font-medium">{formatBRL(calc.breakdown.tax)}</p>
                        </div>
                        <div className="p-2 bg-muted rounded">
                          <p className="text-muted-foreground">CMV</p>
                          <p className="font-medium">{formatBRL(calc.breakdown.cogs)}</p>
                        </div>
                        <div className="p-2 bg-muted rounded">
                          <p className="text-muted-foreground">Total Custos</p>
                          <p className="font-medium">{formatBRL(calc.breakdown.commission + calc.breakdown.fixedFee + calc.breakdown.shipping + calc.breakdown.tax + calc.breakdown.cogs)}</p>
                        </div>
                      </div>
                    </details>
                  )}
                </div>
              );
            });
          })}
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 bg-card border-t px-4 py-3 flex items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground">
            Preset: <span className="font-medium capitalize">{PRESET_LABELS[activePreset]}</span> —{' '}
            {PRESET_DESCRIPTIONS[activePreset]}
          </div>
          <div className="flex gap-2">
            <button onClick={() => onOpenChange(false)} className="px-4 py-2 rounded-lg border hover:bg-accent">
              Cancelar
            </button>
            <button
              onClick={handlePublish}
              disabled={publishing}
              className={cn(
                'px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-50',
                !allMeetMargin && 'bg-warning text-warning-foreground hover:bg-warning/90'
              )}
            >
              {publishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Publicar {products.length} item{products.length !== 1 ? 's' : ''}
                  {!allMeetMargin && <AlertTriangle className="h-4 w-4 ml-1" />}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}