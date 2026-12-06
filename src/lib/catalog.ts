import type { ProductGender } from '@/types/enums';

/**
 * Shared, framework-agnostic catalog helpers (safe for server and client).
 * Unisex products belong to both the Boys and Girls audiences.
 */

export function normalizeGender(gender: string | null | undefined): ProductGender {
  const g = (gender || 'UNISEX').toUpperCase();
  return g === 'BOY' || g === 'GIRL' ? g : 'UNISEX';
}

export function matchesGender(
  productGender: string | null | undefined,
  filter: ProductGender
): boolean {
  const g = normalizeGender(productGender);
  if (filter === 'UNISEX') return g === 'UNISEX';
  return g === filter || g === 'UNISEX';
}

export function countByGender(products: { gender: string | null }[]) {
  let boy = 0;
  let girl = 0;
  for (const p of products) {
    if (matchesGender(p.gender, 'BOY')) boy += 1;
    if (matchesGender(p.gender, 'GIRL')) girl += 1;
  }
  return { all: products.length, boy, girl };
}

export function genderLabel(gender: string | null | undefined): 'Boys' | 'Girls' | null {
  const g = normalizeGender(gender);
  return g === 'BOY' ? 'Boys' : g === 'GIRL' ? 'Girls' : null;
}

export function whatsappHref(number: string, text?: string): string {
  const digits = number.replace(/[^\d]/g, '');
  return text
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${digits}`;
}
