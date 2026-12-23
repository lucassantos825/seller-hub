import type { PricingPresetKey, Channel, PRICING_PRESETS } from '@seller-hub/shared/constants';
import type { PricingPresetConfig, ChannelConfig } from './types';

/**
 * Presets de precificação disponíveis
 * Valores baseados em médias do Mercado Livre e Shopee Brasil
 */
export const PRESETS: Record<PricingPresetKey, PricingPresetConfig> = {
  rapido: {
    name: 'Rápido',
    description: 'Venda rápida, margem mínima para girar estoque',
    minMarginPct: 0.10, // 10%
    defaultCommissionPct: 0.16,
    defaultFixedFee: 5.00,
    defaultShippingCost: 15.00,
    defaultTaxPct: 0.04,
  },
  equilibrado: {
    name: 'Equilibrado',
    description: 'Equilíbrio entre velocidade de venda e lucro',
    minMarginPct: 0.20, // 20%
    defaultCommissionPct: 0.16,
    defaultFixedFee: 5.00,
    defaultShippingCost: 15.00,
    defaultTaxPct: 0.04,
  },
  'margem-alta': {
    name: 'Margem Alta',
    description: 'Máximo lucro por venda, para produtos diferenciados',
    minMarginPct: 0.35, // 35%
    defaultCommissionPct: 0.16,
    defaultFixedFee: 5.00,
    defaultShippingCost: 15.00,
    defaultTaxPct: 0.04,
  },
} as const;

/**
 * Configurações padrão por canal
 */
export const CHANNEL_CONFIGS: Record<Channel, ChannelConfig> = {
  mercadolivre: {
    channel: 'mercadolivre',
    defaultCommissionPct: 0.16, // Média 11-20% dependendo da categoria
    defaultFixedFee: 5.00, // Tarifa fixa por venda
    defaultShippingCost: 15.00, // Custo médio de frete (pode variar)
    defaultTaxPct: 0.04, // Simples Nacional 4%
    feeStructure: {
      type: 'percentage',
      // Tiers simplificados - em produção viriam da API do ML
      tiers: [
        { min: 0, max: 50, commissionPct: 0.18 },
        { min: 50, max: 200, commissionPct: 0.16 },
        { min: 200, max: Infinity, commissionPct: 0.14 },
      ],
    },
  },
  shopee: {
    channel: 'shopee',
    defaultCommissionPct: 0.14, // Média 10-18%
    defaultFixedFee: 2.00,
    defaultShippingCost: 12.00,
    defaultTaxPct: 0.04,
    feeStructure: {
      type: 'percentage',
      tiers: [
        { min: 0, max: 100, commissionPct: 0.16 },
        { min: 100, max: Infinity, commissionPct: 0.12 },
      ],
    },
  },
} as const;

/**
 * Obtém configuração de um preset
 */
export function getPresetConfig(preset: PricingPresetKey): PricingPresetConfig {
  return PRESETS[preset];
}

/**
 * Obtém configuração de um canal
 */
export function getChannelConfig(channel: Channel): ChannelConfig {
  return CHANNEL_CONFIGS[channel];
}

/**
 * Aplica preset a um input de margem, preenchendo defaults do canal
 */
export function applyPresetToInput(
  input: Partial<import('./types').MarginInput>,
  preset: PricingPresetKey,
  channel?: Channel
): import('./types').MarginInput {
  const presetConfig = getPresetConfig(preset);
  const channelConfig = channel ? getChannelConfig(channel) : null;

  return {
    price: input.price ?? 0,
    commissionPct: input.commissionPct ?? channelConfig?.defaultCommissionPct ?? presetConfig.defaultCommissionPct,
    fixedFee: input.fixedFee ?? channelConfig?.defaultFixedFee ?? presetConfig.defaultFixedFee,
    shippingCost: input.shippingCost ?? channelConfig?.defaultShippingCost ?? presetConfig.defaultShippingCost,
    taxPct: input.taxPct ?? channelConfig?.defaultTaxPct ?? presetConfig.defaultTaxPct,
    cogs: input.cogs ?? 0,
    adsCost: input.adsCost ?? 0,
    minMarginPct: presetConfig.minMarginPct,
    channel: input.channel ?? channel,
    category: input.category,
  };
}

/**
 * Lista todos os presets disponíveis
 */
export function listPresets(): Array<{ key: PricingPresetKey; config: PricingPresetConfig }> {
  return Object.entries(PRESETS).map(([key, config]) => ({
    key: key as PricingPresetKey,
    config,
  }));
}

/**
 * Valida se um preset existe
 */
export function isValidPreset(preset: string): preset is PricingPresetKey {
  return preset in PRESETS;
}