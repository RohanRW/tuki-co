import type { ProductVariantDTO } from '@/types/domain';

export function findMatchingVariant(
  variants: ProductVariantDTO[],
  selectedSize: string | null,
  selectedColor: string | null
): ProductVariantDTO | null {
  if (variants.length === 0) return null;
  if (variants.length === 1 && !variants[0]!.size && !variants[0]!.colorName) {
    return variants[0]!;
  }

  return (
    variants.find(
      (v) =>
        (selectedSize === null || v.size === selectedSize) &&
        (selectedColor === null || v.colorName === selectedColor)
    ) ?? null
  );
}

export function isOptionAvailable(
  variants: ProductVariantDTO[],
  optionType: 'size' | 'color',
  optionValue: string,
  otherSelection: string | null
): boolean {
  const activeVariants = variants.filter((v) => v.isActive && v.stock > 0);
  if (optionType === 'size') {
    if (otherSelection) {
      return activeVariants.some(
        (v) => v.size === optionValue && v.colorName === otherSelection
      );
    }
    return activeVariants.some((v) => v.size === optionValue);
  }

  if (otherSelection) {
    return activeVariants.some(
      (v) => v.colorName === optionValue && v.size === otherSelection
    );
  }
  return activeVariants.some((v) => v.colorName === optionValue);
}

export function hasCombinationInStock(
  variants: ProductVariantDTO[],
  size: string | null,
  color: string | null
): boolean {
  return variants.some(
    (v) =>
      v.isActive &&
      v.stock > 0 &&
      (size === null || v.size === size) &&
      (color === null || v.colorName === color)
  );
}
