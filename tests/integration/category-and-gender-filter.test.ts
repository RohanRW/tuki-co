import { describe, expect, it } from 'vitest';
import { storefrontProductQuerySchema } from '@/lib/validation/product';
import { categoryService } from '@/services/category.service';
import { productService } from '@/services/product.service';

describe('Organized Categories & Boy/Girl Filter Verification', () => {
  it('returns the 3 organized root collections and 4 active sub-collections with accurate rolled-up counts', async () => {
    const tree = await categoryService.listTree(false);
    expect(tree.map((c) => c.slug)).toEqual(['tuki-wear', 'tuki-play', 'tuki-feet']);

    const wear = tree.find((c) => c.slug === 'tuki-wear')!;
    const play = tree.find((c) => c.slug === 'tuki-play')!;
    const feet = tree.find((c) => c.slug === 'tuki-feet')!;

    expect(wear.children?.map((s) => s.slug)).toEqual(['clothing-sets', 'school-bags']);
    expect(play.children?.map((s) => s.slug)).toEqual(['toys-games']);
    expect(feet.children?.map((s) => s.slug)).toEqual(['kids-shoes']);

    expect(wear.productCount).toBe(23);
    expect(play.productCount).toBe(8);
    expect(feet.productCount).toBe(7);
  });

  it('verifies every active category & subcategory returns published products with zero empty categories', async () => {
    const expectedCounts: Record<string, number> = {
      'tuki-wear': 23,
      'clothing-sets': 13,
      'school-bags': 10,
      'tuki-play': 8,
      'toys-games': 8,
      'tuki-feet': 7,
      'kids-shoes': 7,
    };

    for (const [slug, expectedTotal] of Object.entries(expectedCounts)) {
      const res = await productService.queryCatalog(
        storefrontProductQuerySchema.parse({ category: slug, limit: '48' })
      );
      expect(res.pagination.total).toBe(expectedTotal);
      expect(res.items.length).toBe(expectedTotal);
      for (const item of res.items) {
        expect(item.primaryImage).toBeTruthy();
        expect(item.regularPrice).toBeGreaterThan(0);
      }
    }
  });

  it('filters accurately by Boy and Girl while including Unisex items in both', async () => {
    const allShop = await productService.queryCatalog(
      storefrontProductQuerySchema.parse({ limit: '48' })
    );
    expect(allShop.pagination.total).toBe(38);

    const boys = await productService.queryCatalog(
      storefrontProductQuerySchema.parse({ gender: 'boy', limit: '48' })
    );
    expect(boys.pagination.total).toBe(15);
    expect(boys.items.every((p) => p.gender === 'BOY' || p.gender === 'UNISEX')).toBe(true);

    const girls = await productService.queryCatalog(
      storefrontProductQuerySchema.parse({ gender: 'girl', limit: '48' })
    );
    expect(girls.pagination.total).toBe(36);
    expect(girls.items.every((p) => p.gender === 'GIRL' || p.gender === 'UNISEX')).toBe(true);

    // School Bags has Boy (2), Girl (3), Unisex (1) -> Boy filter = 3, Girl filter = 4
    const boyBags = await productService.queryCatalog(
      storefrontProductQuerySchema.parse({ category: 'school-bags', gender: 'boy', limit: '48' })
    );
    expect(boyBags.pagination.total).toBe(3);

    const girlBags = await productService.queryCatalog(
      storefrontProductQuerySchema.parse({ category: 'school-bags', gender: 'girl', limit: '48' })
    );
    expect(girlBags.pagination.total).toBe(8);
  });
});
