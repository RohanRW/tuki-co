/**
 * Monetary utilities — all amounts stored in integer minor units (paisa: 1 BDT = 100 paisa).
 * This keeps currency arithmetic exact and completely database-provider agnostic.
 */

export function bdtToMinor(bdtAmount: number): number {
  if (!Number.isFinite(bdtAmount)) return 0;
  return Math.round(bdtAmount * 100);
}

export function minorToBdt(minorUnits: number): number {
  if (!Number.isFinite(minorUnits)) return 0;
  return minorUnits / 100;
}

export function formatBdt(minorUnits: number, symbol = '৳'): string {
  const bdt = minorToBdt(minorUnits);
  const hasFraction = Math.abs(minorUnits % 100) !== 0;
  const formatted = new Intl.NumberFormat('en-BD', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(bdt);
  return `${symbol} ${formatted}`;
}

export function getEffectivePrice(params: {
  regularPrice: number;
  salePrice: number | null;
  variantPriceOverride?: number | null;
}): { unitRegularPrice: number; unitPrice: number } {
  const { regularPrice, salePrice, variantPriceOverride } = params;
  if (typeof variantPriceOverride === 'number' && variantPriceOverride >= 0) {
    return {
      unitRegularPrice: Math.max(regularPrice, variantPriceOverride),
      unitPrice: variantPriceOverride,
    };
  }
  const activePrice =
    typeof salePrice === 'number' && salePrice >= 0 && salePrice < regularPrice
      ? salePrice
      : regularPrice;
  return {
    unitRegularPrice: regularPrice,
    unitPrice: activePrice,
  };
}
