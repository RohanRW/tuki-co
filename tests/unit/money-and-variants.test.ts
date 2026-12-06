import { describe, expect, it } from 'vitest';
import {
  findMatchingVariant,
  hasCombinationInStock,
  isOptionAvailable,
} from '@/features/products/variant-utils';
import {
  bdtToMinor,
  formatBdt,
  getEffectivePrice,
  minorToBdt,
} from '@/lib/database/money';
import { buildOptionKey } from '@/lib/database/query-helpers';
import type { ProductVariantDTO } from '@/types/domain';

describe('Money & Variant Option Helpers', () => {
  it('converts and formats BDT minor units accurately', () => {
    expect(bdtToMinor(2190)).toBe(219000);
    expect(minorToBdt(219000)).toBe(2190);
    expect(formatBdt(219000)).toBe('৳ 2,190');
    expect(formatBdt(15050)).toBe('৳ 150.50');
  });

  it('resolves effective price respecting salePrice and variant override', () => {
    expect(
      getEffectivePrice({ regularPrice: 249000, salePrice: 219000 })
    ).toEqual({ unitRegularPrice: 249000, unitPrice: 219000 });

    expect(
      getEffectivePrice({
        regularPrice: 195000,
        salePrice: null,
        variantPriceOverride: 205000,
      })
    ).toEqual({ unitRegularPrice: 205000, unitPrice: 205000 });
  });

  it('builds canonical option keys for all 4 variant modes', () => {
    expect(buildOptionKey(null, null)).toBe('default');
    expect(buildOptionKey('2–3Y', null)).toBe('size=2–3y');
    expect(buildOptionKey(null, 'Cream')).toBe('color=cream');
    expect(buildOptionKey('2–3Y', 'Cream')).toBe('size=2–3y|color=cream');
  });

  it('detects unavailable size/color combinations accurately', () => {
    const variants: ProductVariantDTO[] = [
      {
        id: 'v1',
        sku: 'SKU-1',
        size: '2–3Y',
        colorName: 'Cream',
        colorHex: '#F3EAD8',
        optionKey: 'size=2–3y|color=cream',
        stock: 10,
        reservedStock: 0,
        priceOverride: null,
        effectivePrice: 219000,
        isDefault: true,
        isActive: true,
      },
      {
        id: 'v2',
        sku: 'SKU-2',
        size: '6–7Y',
        colorName: 'Cream',
        colorHex: '#F3EAD8',
        optionKey: 'size=6–7y|color=cream',
        stock: 0,
        reservedStock: 0,
        priceOverride: null,
        effectivePrice: 219000,
        isDefault: false,
        isActive: true,
      },
      {
        id: 'v3',
        sku: 'SKU-3',
        size: '6–7Y',
        colorName: 'Terracotta',
        colorHex: '#D66D5B',
        optionKey: 'size=6–7y|color=terracotta',
        stock: 5,
        reservedStock: 0,
        priceOverride: null,
        effectivePrice: 219000,
        isDefault: false,
        isActive: true,
      },
    ];

    expect(hasCombinationInStock(variants, '6–7Y', 'Cream')).toBe(false);
    expect(hasCombinationInStock(variants, '6–7Y', 'Terracotta')).toBe(true);
    expect(isOptionAvailable(variants, 'size', '6–7Y', 'Cream')).toBe(false);
    expect(isOptionAvailable(variants, 'size', '6–7Y', 'Terracotta')).toBe(true);
    expect(findMatchingVariant(variants, '6–7Y', 'Terracotta')?.id).toBe('v3');
  });
});
