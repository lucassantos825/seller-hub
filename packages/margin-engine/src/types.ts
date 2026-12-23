import type { PricingPresetKey, Channel } from '@seller-hub/shared/constants';

/**
 * Input for margin calculation
 */
export interface MarginInput {
  /** Preço de venda final ao consumidor */
  price: number;
  /** Comissão do marketplace em % (ex: 0.16 = 16%) */
  commissionPct: number;
  /** Tarifa fixa por venda */
  fixedFee: number;
  /** Custo de frete (se por conta do vendedor) */
  shippingCost: number;
  /** Impostos em % (ex: 0.04 = 4% Simples Nacional) */
  taxPct: number;
  /** CMV - Custo da Mercadoria Vendida */
  cogs: number;
  /** Custo de ads atribuído a esta venda (opcional) */
  adsCost?: number;
  /** Margem mínima exigida em % (ex: 0.15 = 15%) */
  minMarginPct: number;
  /** Canal de venda (para defaults específicos) */
  channel?: Channel;
  /** Categoria do produto (para margem padrão da categoria) */
  category?: string;
}

/**
 * Resultado do cálculo de margem
 */
export interface MarginResult {
  /** Lucro bruto: Preço - Comissão - Tarifa fixa - Frete - Imposto - CMV - Ads */
  grossProfit: number;
  /** Margem líquida: grossProfit / price */
  netMargin: number;
  /** Se atende a margem mínima */
  meetsMinMargin: boolean;
  /** Breakdown detalhado dos custos */
  breakdown: {
    commission: number;
    fixedFee: number;
    shipping: number;
    tax: number;
    cogs: number;
    ads: number;
  };
  /** Preço sugerido para atingir a margem mínima (se não atender) */
  suggestedPrice?: number;
  /** Margem mínima aplicada */
  appliedMinMarginPct: number;
  /** Preset utilizado (se aplicável) */
  preset?: PricingPresetKey;
}

/**
 * Configuração de um preset de precificação
 */
export interface PricingPresetConfig {
  name: string;
  description: string;
  minMarginPct: number;
  defaultCommissionPct: number;
  defaultFixedFee: number;
  defaultShippingCost: number;
  defaultTaxPct: number;
}

/**
 * Resultado do cálculo de preço sugerido
 */
export interface PriceSuggestionResult {
  /** Preço sugerido para atingir a margem mínima */
  suggestedPrice: number;
  /** Margem que seria atingida com esse preço */
  resultingMargin: number;
  /** Lucro resultante */
  resultingProfit: number;
  /** Diferença do preço atual */
  priceDifference: number;
}

/**
 * Cálculo de margem para múltiplos SKUs/variantes
 */
export interface BatchMarginInput {
  items: Array<{
    id: string;
    sku: string;
    name: string;
    input: MarginInput;
  }>;
}

/**
 * Resultado de margem em lote
 */
export interface BatchMarginResult {
  items: Array<{
    id: string;
    sku: string;
    name: string;
    result: MarginResult;
  }>;
  summary: {
    totalItems: number;
    profitableItems: number;
    lossItems: number;
    averageMargin: number;
    totalProjectedProfit: number;
  };
}

/**
 * Configuração de canal para defaults
 */
export interface ChannelConfig {
  channel: Channel;
  defaultCommissionPct: number;
  defaultFixedFee: number;
  defaultShippingCost: number;
  defaultTaxPct: number;
  feeStructure?: {
    type: 'percentage' | 'fixed' | 'tiered';
    tiers?: Array<{ min: number; max: number; commissionPct: number }>;
  };
}