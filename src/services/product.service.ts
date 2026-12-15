import { countByGender, matchesGender, normalizeGender } from '@/lib/catalog';
import { getEffectivePrice } from '@/lib/database/money';
import type { LookItemDTO, LookItemKind } from '@/lib/lookbook';
import { matchesSearch, normalizeSearchTerm } from '@/lib/database/query-helpers';
import type { CreateProductInput, StorefrontProductQuery } from '@/lib/validation/product';
import { categoryRepo } from '@/repositories/category.repo';
import { productRepo } from '@/repositories/product.repo';
import type { ProductCardDTO, ProductDetailDTO, ProductVariantDTO } from '@/types/domain';
import { auditService } from './audit.service';
import { revalidateStorefront } from './revalidate.service';

type ProductWithRelations = Awaited<ReturnType<typeof productRepo.findPublishedWithDetails>>[number];

function mapVariant(
  v: ProductWithRelations['variants'][number],
  product: ProductWithRelations
): ProductVariantDTO {
  const { unitPrice } = getEffectivePrice({
    regularPrice: product.regularPrice,
    salePrice: product.salePrice,
    variantPriceOverride: v.priceOverride,
  });
  return {
    id: v.id,
    sku: v.sku,
    size: v.size,
    colorName: v.colorName,
    colorHex: v.colorHex,
    optionKey: v.optionKey,
    stock: Math.max(0, v.stock - v.reservedStock),
    reservedStock: v.reservedStock,
    priceOverride: v.priceOverride,
    effectivePrice: unitPrice,
    isDefault: v.isDefault,
    isActive: v.isActive,
  };
}

/** A product as one piece of a homepage look: card data plus its selectable options. */
export function toLookItemDTO(product: ProductWithRelations, kind: LookItemKind): LookItemDTO {
  const card = toProductCardDTO(product);
  const variants = product.variants.filter((v) => v.isActive).map((v) => mapVariant(v, product));
  return {
    kind,
    productId: card.id,
    slug: card.slug,
    name: card.name,
    imageUrl: card.primaryImage,
    regularPrice: card.regularPrice,
    effectivePrice: card.effectivePrice,
    inStock: card.inStock,
    defaultVariantId: card.defaultVariantId,
    options:
      variants.length > 1
        ? variants.map((v) => ({
            variantId: v.id,
            label: [v.size, v.colorName].filter(Boolean).join(' · ') || v.sku,
            unitPrice: v.effectivePrice,
            available: v.stock > 0,
          }))
        : [],
  };
}

export function toProductCardDTO(product: ProductWithRelations): ProductCardDTO {
  const activeVariants = product.variants.filter((v) => v.isActive);
  const totalStock = activeVariants.reduce(
    (sum, v) => sum + Math.max(0, v.stock - v.reservedStock),
    0
  );
  const defaultVariant =
    activeVariants.find((v) => v.isDefault && v.stock - v.reservedStock > 0) ??
    activeVariants.find((v) => v.stock - v.reservedStock > 0) ??
    activeVariants[0] ??
    null;

  const primaryImg =
    product.images.find((i) => i.isPrimary) ?? product.images[0] ?? null;

  const { unitPrice } = getEffectivePrice({
    regularPrice: product.regularPrice,
    salePrice: product.salePrice,
    variantPriceOverride: defaultVariant?.priceOverride,
  });

  return {
    id: product.id,
    productCode: product.productCode,
    name: product.name,
    slug: product.slug,
    categoryId: product.categoryId,
    categoryName: product.category.name,
    categorySlug: product.category.slug,
    regularPrice: product.regularPrice,
    salePrice: product.salePrice,
    effectivePrice: unitPrice,
    gender: normalizeGender(product.gender),
    isNewArrival: product.isNewArrival,
    isBestSeller: product.isBestSeller,
    primaryImage: primaryImg?.url ?? null,
    primaryAlt: primaryImg?.altText || product.name,
    totalStock,
    inStock: totalStock > 0,
    defaultVariantId: defaultVariant?.id ?? null,
    hasMultipleVariants: activeVariants.length > 1,
  };
}

export function toProductDetailDTO(product: ProductWithRelations): ProductDetailDTO {
  const card = toProductCardDTO(product);
  const variants = product.variants.map((v) => mapVariant(v, product));

  const sizeSet = new Set<string>();
  const colorMap = new Map<string, string | null>();
  for (const v of variants) {
    if (v.size) sizeSet.add(v.size);
    if (v.colorName && !colorMap.has(v.colorName)) {
      colorMap.set(v.colorName, v.colorHex);
    }
  }

  return {
    ...card,
    description: product.description,
    sizeGuide: product.sizeGuide,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    parentCategoryName: product.category.parent?.name ?? null,
    parentCategorySlug: product.category.parent?.slug ?? null,
    variants,
    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      altText: img.altText || product.name,
      colorName: img.colorName,
      displayPosition: img.displayPosition,
      isPrimary: img.isPrimary,
    })),
    availableSizes: Array.from(sizeSet),
    availableColors: Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex })),
  };
}

export const productService = {
  async queryCatalog(query: StorefrontProductQuery) {
    const [allProducts, allCategories] = await Promise.all([
      productRepo.findPublishedWithDetails(),
      categoryRepo.listAll(false),
    ]);

    const q = normalizeSearchTerm(query.q);
    const activeCatSlug = (query.subcategory || query.category || '').toLowerCase();

    let allowedCategoryIds: Set<string> | null = null;
    if (activeCatSlug && activeCatSlug !== 'all') {
      const matched = allCategories.find((c) => c.slug.toLowerCase() === activeCatSlug);
      if (matched) {
        allowedCategoryIds = new Set<string>([matched.id]);
        for (const c of allCategories) {
          if (c.parentId === matched.id) allowedCategoryIds.add(c.id);
        }
      } else {
        allowedCategoryIds = new Set<string>();
      }
    }

    // Collect facet options across category-matched items before size/color/price filter
    const facetProducts = allProducts.filter((p) => {
      if (allowedCategoryIds && !allowedCategoryIds.has(p.categoryId)) return false;
      if (q && !matchesSearch(q, p.name, p.productCode, p.description, p.category.name)) {
        return false;
      }
      return true;
    });

    // Build each card DTO once; the filter, sort and page slice below all reuse it.
    const cardById = new Map(facetProducts.map((p) => [p.id, toProductCardDTO(p)]));
    const cardOf = (p: ProductWithRelations) => cardById.get(p.id)!;

    const sizeFacets = new Set<string>();
    const colorFacets = new Map<string, string | null>();
    let maxCatalogPrice = 0;

    for (const p of facetProducts) {
      const card = cardOf(p);
      if (card.effectivePrice > maxCatalogPrice) maxCatalogPrice = card.effectivePrice;
      for (const v of p.variants) {
        if (v.size) sizeFacets.add(v.size);
        if (v.colorName && !colorFacets.has(v.colorName)) {
          colorFacets.set(v.colorName, v.colorHex);
        }
      }
    }

    const filtered = facetProducts.filter((p) => {
      const card = cardOf(p);
      if (query.gender && !matchesGender(p.gender, query.gender)) return false;
      if (query.newArrival !== undefined && p.isNewArrival !== query.newArrival) return false;
      if (query.minPrice !== undefined && card.effectivePrice < query.minPrice) return false;
      if (query.maxPrice !== undefined && card.effectivePrice > query.maxPrice) return false;
      if (query.inStock && !card.inStock) return false;
      if (query.size) {
        const hasSize = p.variants.some(
          (v) => v.size?.toLowerCase() === query.size!.toLowerCase() && v.stock - v.reservedStock > 0
        );
        if (!hasSize) return false;
      }
      if (query.color) {
        const hasColor = p.variants.some(
          (v) =>
            v.colorName?.toLowerCase() === query.color!.toLowerCase() &&
            v.stock - v.reservedStock > 0
        );
        if (!hasColor) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (query.sort === 'price_asc') {
        return cardOf(a).effectivePrice - cardOf(b).effectivePrice;
      }
      if (query.sort === 'price_desc') {
        return cardOf(b).effectivePrice - cardOf(a).effectivePrice;
      }
      if (query.sort === 'best_selling') {
        return b.salesCount - a.salesCount || b.createdAt.getTime() - a.createdAt.getTime();
      }
      if (query.sort === 'name_asc') {
        return a.name.localeCompare(b.name);
      }
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / query.limit));
    const safePage = Math.min(query.page, totalPages);
    const start = (safePage - 1) * query.limit;
    const items = filtered.slice(start, start + query.limit).map(cardOf);

    return {
      items,
      pagination: {
        total,
        page: safePage,
        limit: query.limit,
        totalPages,
      },
      facets: {
        sizes: Array.from(sizeFacets),
        colors: Array.from(colorFacets.entries()).map(([name, hex]) => ({ name, hex })),
        maxPriceMinor: maxCatalogPrice,
        genderCounts: countByGender(facetProducts),
      },
    };
  },

  async getDetailBySlug(slug: string) {
    // The published catalog is already cached (same filter and relations as findBySlug),
    // so the product page needs no extra database round trip.
    const all = await productRepo.findPublishedWithDetails();
    const product = all.find((p) => p.slug === slug);
    if (!product) return null;

    const related = all
      .filter(
        (p) =>
          p.id !== product.id &&
          (p.categoryId === product.categoryId ||
            (product.category.parentId && p.category.parentId === product.category.parentId))
      )
      .slice(0, 4)
      .map(toProductCardDTO);

    return {
      product: toProductDetailDTO(product),
      relatedProducts: related,
    };
  },

  async listAdmin() {
    return productRepo.listForAdmin();
  },

  async getAdminById(id: string) {
    return productRepo.findByIdForAdmin(id);
  },

  async create(
    input: CreateProductInput,
    actor: { id: string; email: string; ip?: string }
  ) {
    const created = await productRepo.create(input, actor.id);
    await auditService.log({
      adminUserId: actor.id,
      adminEmail: actor.email,
      action: 'CREATE',
      entityType: 'Product',
      entityId: created.id,
      summary: `Created product "${created.name}" (${created.productCode})`,
      afterJson: JSON.stringify({ id: created.id, productCode: created.productCode, name: created.name }),
      ipAddress: actor.ip,
    });
    revalidateStorefront();
    return created;
  },

  async update(
    id: string,
    input: CreateProductInput,
    actor: { id: string; email: string; ip?: string }
  ) {
    const before = await productRepo.findByIdForAdmin(id);
    if (!before) throw new Error('Product not found');

    const updated = await productRepo.update(id, input, actor.id);
    await auditService.log({
      adminUserId: actor.id,
      adminEmail: actor.email,
      action: 'UPDATE',
      entityType: 'Product',
      entityId: id,
      summary: `Updated product "${updated.name}" (${updated.productCode})`,
      beforeJson: JSON.stringify({ name: before.name, regularPrice: before.regularPrice, salePrice: before.salePrice }),
      afterJson: JSON.stringify({ name: updated.name, regularPrice: updated.regularPrice, salePrice: updated.salePrice }),
      ipAddress: actor.ip,
    });
    revalidateStorefront();
    return updated;
  },

  async remove(id: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await productRepo.findByIdForAdmin(id);
    if (!existing) throw new Error('Product not found');

    await productRepo.remove(id);
    await auditService.log({
      adminUserId: actor.id,
      adminEmail: actor.email,
      action: 'DELETE',
      entityType: 'Product',
      entityId: id,
      summary: `Deleted product "${existing.name}" (${existing.productCode})`,
      ipAddress: actor.ip,
    });
    revalidateStorefront();
  },
};
