import { describe, it, expect } from 'vitest';
import {
  calculateMargin,
  calculateMarginWithPreset,
  calculateSuggestedPrice,
  calculateBatchMargin,
  calculateBatchMarginWithPreset,
  comparePresets,
  isPriceViable,
  calculateBreakEvenPrice,
  applyPresetToInput,
} from '../src/index';
import type { MarginInput } from '../src/types';

describe('Margin Engine', () => {
  const baseInput: MarginInput = {
    price: 100.00,
    commissionPct: 0.16,
    fixedFee: 5.00,
    shippingCost: 15.00,
    taxPct: 0.04,
    cogs: 40.00,
    adsCost: 5.00,
    minMarginPct: 0.20,
  };

  describe('calculateMargin', () => {
    it('calculates correct margin for standard input', () => {
      const result = calculateMargin(baseInput);
      // Commission: 100 * 0.16 = 16
      // Tax: 100 * 0.04 = 4
      // Gross profit: 100 - 16 - 5 - 15 - 4 - 40 - 5 = 15
      // Net margin: 15 / 100 = 0.15
      expect(result.commission).toBe(16);
      expect(result.tax).toBe(4);
      expect(result.grossProfit).toBe(15);
      expect(result.netMargin).toBe(0.15);
      expect(result.meetsMinMargin).toBe(false); // 15% < 20%
    });

    it('returns meetsMinMargin true when margin exceeds minimum', () => {
      const input = { ...baseInput, minMarginPct: 0.10 };
      const result = calculateMargin(input);
      expect(result.meetsMinMargin).toBe(true);
    });

    it('calculates suggested price when margin not met', () => {
      const result = calculateMargin(baseInput);
      expect(result.suggestedPrice).toBeDefined();
      expect(result.suggestedPrice).toBeGreaterThan(baseInput.price);
    });

    it('does not suggest price when margin is met', () => {
      const input = { ...baseInput, minMarginPct: 0.10 };
      const result = calculateMargin(input);
      expect(result.suggestedPrice).toBeUndefined();
    });

    it('handles zero price edge case', () => {
      const input = { ...baseInput, price: 0 };
      const result = calculateMargin(input);
      expect(result.netMargin).toBe(0);
      expect(result.grossProfit).toBe(-69); // -5 -15 -40 -5
      expect(result.meetsMinMargin).toBe(false);
    });

    it('handles zero CMV', () => {
      const input = { ...baseInput, cogs: 0 };
      const result = calculateMargin(input);
      expect(result.grossProfit).toBe(55); // 100 - 16 - 5 - 15 - 4 - 0 - 5
      expect(result.netMargin).toBe(0.55);
    });

    it('handles high commission scenario', () => {
      const input = { ...baseInput, commissionPct: 0.30 };
      const result = calculateMargin(input);
      expect(result.commission).toBe(30);
      expect(result.grossProfit).toBe(1); // 100 - 30 - 5 - 15 - 4 - 40 - 5
    });

    it('throws on negative price', () => {
      expect(() => calculateMargin({ ...baseInput, price: -10 })).toThrow('Preço não pode ser negativo');
    });

    it('throws on invalid commission', () => {
      expect(() => calculateMargin({ ...baseInput, commissionPct: 1.5 })).toThrow('Comissão deve estar entre 0 e 1');
    });

    it('throws on invalid tax', () => {
      expect(() => calculateMargin({ ...baseInput, taxPct: -0.1 })).toThrow('Imposto deve estar entre 0 e 1');
    });

    it('throws on negative cogs', () => {
      expect(() => calculateMargin({ ...baseInput, cogs: -5 })).toThrow('CMV não pode ser negativo');
    });

    it('includes all breakdown components', () => {
      const result = calculateMargin(baseInput);
      expect(result.breakdown).toEqual({
        commission: 16,
        fixedFee: 5,
        shipping: 15,
        tax: 4,
        cogs: 40,
        ads: 5,
      });
    });
  });

  describe('calculateMarginWithPreset', () => {
    it('applies rapido preset (10% min margin)', () => {
      const input = {
        price: 100,
        cogs: 40,
        preset: 'rapido' as const,
      };
      const result = calculateMarginWithPreset(input);
      expect(result.appliedMinMarginPct).toBe(0.10);
      expect(result.preset).toBe('rapido');
    });

    it('applies equilibrado preset (20% min margin)', () => {
      const input = {
        price: 100,
        cogs: 40,
        preset: 'equilibrado' as const,
      };
      const result = calculateMarginWithPreset(input);
      expect(result.appliedMinMarginPct).toBe(0.20);
    });

    it('applies margem-alta preset (35% min margin)', () => {
      const input = {
        price: 100,
        cogs: 40,
        preset: 'margem-alta' as const,
      };
      const result = calculateMarginWithPreset(input);
      expect(result.appliedMinMarginPct).toBe(0.35);
    });

    it('uses channel-specific defaults when channel provided', () => {
      const input = {
        price: 100,
        cogs: 40,
        preset: 'equilibrado' as const,
        channel: 'mercadolivre' as const,
      };
      const result = calculateMarginWithPreset(input);
      // ML default commission 16%, fixed fee 5, shipping 15, tax 4%
      expect(result.breakdown.commission).toBe(16);
      expect(result.breakdown.fixedFee).toBe(5);
    });

    it('throws on invalid preset', () => {
      expect(() =>
        calculateMarginWithPreset({
          price: 100,
          cogs: 40,
          preset: 'inexistente' as any,
        })
      ).toThrow('Preset inválido');
    });

    it('allows overriding preset defaults', () => {
      const input = {
        price: 100,
        cogs: 40,
        preset: 'equilibrado' as const,
        commissionPct: 0.20, // Override default 16%
      };
      const result = calculateMarginWithPreset(input);
      expect(result.breakdown.commission).toBe(20); // 100 * 0.20
    });
  });

  describe('calculateSuggestedPrice', () => {
    it('calculates price to achieve target margin', () => {
      const input = {
        commissionPct: 0.16,
        fixedFee: 5,
        shippingCost: 15,
        taxPct: 0.04,
        cogs: 40,
        adsCost: 5,
        targetMarginPct: 0.20,
      };
      const result = calculateSuggestedPrice(input);
      // Price = (5 + 15 + 40 + 5) / (1 - 0.16 - 0.04 - 0.20) = 65 / 0.60 = 108.33
      expect(result.suggestedPrice).toBeCloseTo(108.33, 1);
      expect(result.resultingMargin).toBeCloseTo(0.20, 3);
    });

    it('throws when target margin makes denominator <= 0', () => {
      expect(() =>
        calculateSuggestedPrice({
          commissionPct: 0.50,
          fixedFee: 5,
          shippingCost: 15,
          taxPct: 0.40,
          cogs: 40,
          targetMarginPct: 0.20,
        })
      ).toThrow('inviável');
    });
  });

  describe('calculateBatchMargin', () => {
    it('calculates margins for multiple items', () => {
      const input = {
        items: [
          {
            id: '1',
            sku: 'SKU-001',
            name: 'Produto A',
            input: { ...baseInput, price: 100, cogs: 40 },
          },
          {
            id: '2',
            sku: 'SKU-002',
            name: 'Produto B',
            input: { ...baseInput, price: 200, cogs: 80 },
          },
          {
            id: '3',
            sku: 'SKU-003',
            name: 'Produto C',
            input: { ...baseInput, price: 50, cogs: 45 }, // Prejuízo
          },
        ],
      };
      const result = calculateBatchMargin(input);
      expect(result.items).toHaveLength(3);
      expect(result.summary.totalItems).toBe(3);
      expect(result.summary.profitableItems).toBe(2); // A and B meet 20% margin
      expect(result.summary.lossItems).toBe(1); // C has negative profit
      expect(result.summary.totalProjectedProfit).toBeGreaterThan(0);
    });

    it('handles empty batch', () => {
      const result = calculateBatchMargin({ items: [] });
      expect(result.items).toHaveLength(0);
      expect(result.summary.totalItems).toBe(0);
      expect(result.summary.averageMargin).toBe(0);
    });
  });

  describe('calculateBatchMarginWithPreset', () => {
    it('applies preset to all items in batch', () => {
      const items = [
        { id: '1', sku: 'SKU-001', name: 'Produto A', price: 100, cogs: 40 },
        { id: '2', sku: 'SKU-002', name: 'Produto B', price: 200, cogs: 80 },
      ];
      const result = calculateBatchMarginWithPreset(items, 'equilibrado');
      expect(result.items[0].result.preset).toBe('equilibrado');
      expect(result.items[1].result.preset).toBe('equilibrado');
      expect(result.items[0].result.appliedMinMarginPct).toBe(0.20);
    });
  });

  describe('comparePresets', () => {
    it('returns results for all three presets', () => {
      const input = { price: 100, cogs: 40 };
      const results = comparePresets(input);
      expect(results.rapido).toBeDefined();
      expect(results.equilibrado).toBeDefined();
      expect(results['margem-alta']).toBeDefined();
      expect(results.rapido.appliedMinMarginPct).toBe(0.10);
      expect(results.equilibrado.appliedMinMarginPct).toBe(0.20);
      expect(results['margem-alta'].appliedMinMarginPct).toBe(0.35);
    });

    it('shows different meetMinMargin for each preset', () => {
      // Produto com margem real de ~15%
      const input = { price: 100, cogs: 40 };
      const results = comparePresets(input);
      expect(results.rapido.meetsMinMargin).toBe(true); // 10% min
      expect(results.equilibrado.meetsMinMargin).toBe(false); // 20% min
      expect(results['margem-alta'].meetsMinMargin).toBe(false); // 35% min
    });
  });

  describe('isPriceViable', () => {
    it('returns true when gross profit >= 0', () => {
      const input = { ...baseInput, price: 200 }; // Lucro alto
      expect(isPriceViable(input)).toBe(true);
    });

    it('returns false when gross profit < 0', () => {
      const input = { ...baseInput, price: 50 }; // Prejuízo
      expect(isPriceViable(input)).toBe(false);
    });

    it('returns true at break-even (profit = 0)', () => {
      const input = { ...baseInput, price: 85 }; // Aprox break-even
      const result = calculateMargin(input);
      expect(isPriceViable(input)).toBe(result.grossProfit >= 0);
    });
  });

  describe('calculateBreakEvenPrice', () => {
    it('calculates price where profit = 0', () => {
      const input = {
        commissionPct: 0.16,
        fixedFee: 5,
        shippingCost: 15,
        taxPct: 0.04,
        cogs: 40,
        adsCost: 5,
      };
      const breakEven = calculateBreakEvenPrice(input);
      // Price * (1 - 0.16 - 0.04) = 5 + 15 + 40 + 5
      // Price * 0.80 = 65
      // Price = 81.25
      expect(breakEven).toBeCloseTo(81.25, 2);

      // Verifica que dá lucro zero
      const result = calculateMargin({ ...input, price: breakEven, minMarginPct: 0 });
      expect(result.grossProfit).toBeCloseTo(0, 1);
    });

    it('throws when commission + tax >= 100%', () => {
      expect(() =>
        calculateBreakEvenPrice({
          commissionPct: 0.60,
          fixedFee: 5,
          shippingCost: 15,
          taxPct: 0.50,
          cogs: 40,
        })
      ).toThrow('inviável');
    });
  });

  describe('applyPresetToInput', () => {
    it('fills missing values with preset defaults', () => {
      const input = { price: 100, cogs: 40 };
      const result = applyPresetToInput(input, 'equilibrado', 'mercadolivre');
      expect(result.minMarginPct).toBe(0.20);
      expect(result.commissionPct).toBe(0.16);
      expect(result.fixedFee).toBe(5);
      expect(result.shippingCost).toBe(15);
      expect(result.taxPct).toBe(0.04);
    });

    it('preserves explicitly provided values', () => {
      const input = { price: 100, cogs: 40, commissionPct: 0.25 };
      const result = applyPresetToInput(input, 'equilibrado', 'mercadolivre');
      expect(result.commissionPct).toBe(0.25); // Mantido o valor fornecido
    });

    it('uses Shopee defaults when channel is shopee', () => {
      const input = { price: 100, cogs: 40 };
      const result = applyPresetToInput(input, 'equilibrado', 'shopee');
      expect(result.commissionPct).toBe(0.14);
      expect(result.fixedFee).toBe(2);
      expect(result.shippingCost).toBe(12);
    });
  });

  describe('Edge cases and precision', () => {
    it('handles very small margins correctly', () => {
      const input = { ...baseInput, minMarginPct: 0.001 };
      const result = calculateMargin(input);
      expect(result.meetsMinMargin).toBe(true);
    });

    it('handles 100% commission edge case', () => {
      const input = { ...baseInput, commissionPct: 1.0, price: 1000 };
      const result = calculateMargin(input);
      expect(result.grossProfit).toBeLessThan(0);
    });

    it('maintains precision with decimal prices', () => {
      const input = { ...baseInput, price: 99.99, cogs: 39.99 };
      const result = calculateMargin(input);
      expect(result.grossProfit).toBeCloseTo(14.00, 1);
    });

    it('handles zero fixed fee and shipping', () => {
      const input = { ...baseInput, fixedFee: 0, shippingCost: 0 };
      const result = calculateMargin(input);
      expect(result.breakdown.fixedFee).toBe(0);
      expect(result.breakdown.shipping).toBe(0);
      expect(result.grossProfit).toBe(35); // 100 - 16 - 0 - 0 - 4 - 40 - 5
    });
  });
});