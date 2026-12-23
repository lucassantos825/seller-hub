import type {
  MarginInput,
  MarginResult,
  PriceSuggestionResult,
  BatchMarginInput,
  BatchMarginResult,
  PricingPresetKey,
  Channel,
} from './types';
import { getPresetConfig, getChannelConfig, applyPresetToInput, isValidPreset } from './presets';

/**
 * Calcula a margem de lucro para um produto/anúncio
 * Fórmula: Preço - Comissão - Tarifa fixa - Frete - Imposto - CMV - Ads = Lucro líquido
 * Margem líquida = Lucro líquido / Preço
 */
export function calculateMargin(input: MarginInput): MarginResult {
  const {
    price,
    commissionPct,
    fixedFee,
    shippingCost,
    taxPct,
    cogs,
    adsCost = 0,
    minMarginPct,
  } = input;

  // Validações
  if (price < 0) throw new Error('Preço não pode ser negativo');
  if (commissionPct < 0 || commissionPct > 1) throw new Error('Comissão deve estar entre 0 e 1');
  if (taxPct < 0 || taxPct > 1) throw new Error('Imposto deve estar entre 0 e 1');
  if (minMarginPct < 0 || minMarginPct > 1) throw new Error('Margem mínima deve estar entre 0 e 1');
  if (cogs < 0) throw new Error('CMV não pode ser negativo');
  if (fixedFee < 0) throw new Error('Tarifa fixa não pode ser negativa');
  if (shippingCost < 0) throw new Error('Custo de frete não pode ser negativo');
  if (adsCost < 0) throw new Error('Custo de ads não pode ser negativo');

  // Cálculos dos custos
  const commission = price * commissionPct;
  const tax = price * taxPct;
  const grossProfit = price - commission - fixedFee - shippingCost - tax - cogs - adsCost;
  const netMargin = price > 0 ? grossProfit / price : 0;
  const meetsMinMargin = netMargin >= minMarginPct;

  const breakdown = {
    commission,
    fixedFee,
    shipping: shippingCost,
    tax,
    cogs,
    ads: adsCost,
  };

  // Calcula preço sugerido se não atende margem mínima
  let suggestedPrice: number | undefined;
  if (!meetsMinMargin && price > 0) {
    // Preço necessário para atingir a margem mínima:
    // price * (1 - commissionPct - taxPct) - fixedFee - shippingCost - cogs - adsCost = price * minMarginPct
    // price * (1 - commissionPct - taxPct - minMarginPct) = fixedFee + shippingCost + cogs + adsCost
    // price = (fixedFee + shippingCost + cogs + adsCost) / (1 - commissionPct - taxPct - minMarginPct)
    const denominator = 1 - commissionPct - taxPct - minMarginPct;
    if (denominator > 0) {
      suggestedPrice = (fixedFee + shippingCost + cogs + adsCost) / denominator;
    }
  }

  return {
    grossProfit,
    netMargin,
    meetsMinMargin,
    breakdown,
    suggestedPrice,
    appliedMinMarginPct: minMarginPct,
    preset: input.channel ? undefined : undefined, // Será preenchido pelo caller se usar preset
  };
}

/**
 * Calcula margem aplicando um preset
 */
export function calculateMarginWithPreset(
  input: Omit<MarginInput, 'minMarginPct' | 'commissionPct' | 'fixedFee' | 'shippingCost' | 'taxPct'> & {
    preset: PricingPresetKey;
  }
): MarginResult {
  const { preset, ...rest } = input;
  if (!isValidPreset(preset)) {
    throw new Error(`Preset inválido: ${preset}`);
  }

  const fullInput = applyPresetToInput(rest, preset, rest.channel);
  const result = calculateMargin(fullInput);
  return { ...result, preset };
}

/**
 * Calcula preço sugerido para atingir uma margem alvo
 */
export function calculateSuggestedPrice(
  input: Omit<MarginInput, 'price'> & { targetMarginPct: number }
): PriceSuggestionResult {
  const {
    commissionPct,
    fixedFee,
    shippingCost,
    taxPct,
    cogs,
    adsCost = 0,
    targetMarginPct,
  } = input;

  if (targetMarginPct < 0 || targetMarginPct > 1) {
    throw new Error('Margem alvo deve estar entre 0 e 1');
  }

  const denominator = 1 - commissionPct - taxPct - targetMarginPct;
  if (denominator <= 0) {
    throw new Error('Combinação de comissão, imposto e margem alvo inviável (soma >= 100%)');
  }

  const suggestedPrice = (fixedFee + shippingCost + cogs + adsCost) / denominator;
  const commission = suggestedPrice * commissionPct;
  const tax = suggestedPrice * taxPct;
  const grossProfit = suggestedPrice - commission - fixedFee - shippingCost - tax - cogs - adsCost;
  const resultingMargin = grossProfit / suggestedPrice;

  return {
    suggestedPrice,
    resultingMargin,
    resultingProfit: grossProfit,
    priceDifference: suggestedPrice - (input as any).price, // Será negativo se não tiver price original
  };
}

/**
 * Calcula margem para múltiplos itens em lote
 */
export function calculateBatchMargin(input: BatchMarginInput): BatchMarginResult {
  const results = input.items.map(({ id, sku, name, input: itemInput }) => ({
    id,
    sku,
    name,
    result: calculateMargin(itemInput),
  }));

  const profitableItems = results.filter(r => r.result.meetsMinMargin).length;
  const lossItems = results.filter(r => !r.result.meetsMinMargin && r.result.grossProfit < 0).length;
  const averageMargin = results.length > 0
    ? results.reduce((sum, r) => sum + r.result.netMargin, 0) / results.length
    : 0;
  const totalProjectedProfit = results.reduce((sum, r) => sum + r.result.grossProfit, 0);

  return {
    items: results,
    summary: {
      totalItems: results.length,
      profitableItems,
      lossItems,
      averageMargin,
      totalProjectedProfit,
    },
  };
}

/**
 * Calcula margem para lote aplicando preset
 */
export function calculateBatchMarginWithPreset(
  items: Array<{ id: string; sku: string; name: string } & Omit<MarginInput, 'minMarginPct' | 'commissionPct' | 'fixedFee' | 'shippingCost' | 'taxPct' | 'preset'>>,
  preset: PricingPresetKey
): BatchMarginResult {
  if (!isValidPreset(preset)) {
    throw new Error(`Preset inválido: ${preset}`);
  }

  const batchInput: BatchMarginInput = {
    items: items.map(item => ({
      id: item.id,
      sku: item.sku,
      name: item.name,
      input: applyPresetToInput(item, preset, item.channel),
    })),
  };

  const result = calculateBatchMargin(batchInput);
  // Adiciona preset aos resultados
  result.items.forEach(item => {
    item.result = { ...item.result, preset };
  });
  return result;
}

/**
 * Compara margem entre presets para um mesmo produto
 */
export function comparePresets(
  input: Omit<MarginInput, 'minMarginPct' | 'commissionPct' | 'fixedFee' | 'shippingCost' | 'taxPct'>
): Record<PricingPresetKey, MarginResult> {
  const presets: PricingPresetKey[] = ['rapido', 'equilibrado', 'margem-alta'];
  const results: Partial<Record<PricingPresetKey, MarginResult>> = {};

  for (const preset of presets) {
    results[preset] = calculateMarginWithPreset({ ...input, preset });
  }

  return results as Record<PricingPresetKey, MarginResult>;
}

/**
 * Verifica se um preço é viável (margem >= 0)
 */
export function isPriceViable(input: MarginInput): boolean {
  const result = calculateMargin(input);
  return result.grossProfit >= 0;
}

/**
 * Calcula o preço mínimo para não ter prejuízo (margem = 0)
 */
export function calculateBreakEvenPrice(input: Omit<MarginInput, 'price' | 'minMarginPct'>): number {
  const { commissionPct, fixedFee, shippingCost, taxPct, cogs, adsCost = 0 } = input;
  const denominator = 1 - commissionPct - taxPct;
  if (denominator <= 0) {
    throw new Error('Comissão + Imposto >= 100%, inviável');
  }
  return (fixedFee + shippingCost + cogs + adsCost) / denominator;
}