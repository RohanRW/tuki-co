import { notFound } from 'next/navigation';
import { CatalogBrowser } from '@/features/products/catalog-browser';
import { storefrontProductQuerySchema } from '@/lib/validation/product';
import { cachedStorefrontRead } from '@/lib/database/storefront-cache';
import { categoryRepo } from '@/repositories/category.repo';
import { settingsRepo } from '@/repositories/settings.repo';
import { categoryService } from '@/services/category.service';
import { productService } from '@/services/product.service';

// Depends on the shopper's filters (search params), so it renders per request from cached data.
export const dynamic = 'force-dynamic';

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const category = await cachedStorefrontRead(`category:${slug}`, () =>
    categoryRepo.findBySlug(slug)
  );
  if (!category || !category.isActive) {
    notFound();
  }

  const raw = await searchParams;
  const flat: Record<string, string> = { category: slug };
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string') flat[k] = v;
  }

  const parsed = storefrontProductQuerySchema.parse(flat);
  const [catalog, categories, settings] = await Promise.all([
    productService.queryCatalog(parsed),
    categoryService.listTree(false),
    settingsRepo.get(),
  ]);

  return (
    <CatalogBrowser
      initialProducts={catalog.items}
      pagination={catalog.pagination}
      facets={catalog.facets}
      categories={categories}
      activeCategorySlug={slug}
      currencySymbol={settings.currencySymbol}
      pageTitle={category.name}
      pageDescription={category.description}
    />
  );
}
