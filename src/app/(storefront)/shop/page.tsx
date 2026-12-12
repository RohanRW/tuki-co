import { CatalogBrowser } from '@/features/products/catalog-browser';
import { storefrontProductQuerySchema } from '@/lib/validation/product';
import { settingsRepo } from '@/repositories/settings.repo';
import { categoryService } from '@/services/category.service';
import { productService } from '@/services/product.service';

// Depends on the shopper's filters (search params), so it renders per request from cached data.
export const dynamic = 'force-dynamic';

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const flat: Record<string, string> = {};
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
      currencySymbol={settings.currencySymbol}
      pageTitle="Shop Collection"
      pageDescription="Thoughtfully crafted clothing, supportive footwear, and heirloom toys for little ones."
    />
  );
}
