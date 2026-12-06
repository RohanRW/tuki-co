'use client';

import React, { useCallback, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight, Loader2, Search, SlidersHorizontal, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ProductCard } from '@/components/storefront/product-card';
import { SideSheet } from '@/components/storefront/side-sheet';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/select';
import { bdtToMinor, minorToBdt } from '@/lib/database/money';
import { cn } from '@/lib/utils';
import type { CategoryDTO, ProductCardDTO } from '@/types/domain';

interface CatalogBrowserProps {
  initialProducts: ProductCardDTO[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  facets: {
    sizes: string[];
    colors: { name: string; hex: string | null }[];
    maxPriceMinor: number;
  };
  categories: CategoryDTO[];
  activeCategorySlug?: string;
  currencySymbol?: string;
  pageTitle: string;
  pageDescription?: string;
}

const GENDER_TABS = [
  { key: '', label: 'All' },
  { key: 'girl', label: 'Girls' },
  { key: 'boy', label: 'Boys' },
] as const;

const filterHeading = 'text-[11px] font-semibold uppercase tracking-[0.18em] text-ink';

const chipClass = (active: boolean) =>
  cn(
    'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-medium transition-all duration-200 active:scale-[0.97]',
    active
      ? 'bg-ink text-white'
      : 'bg-white text-ink-muted ring-1 ring-inset ring-hairline hover:text-ink hover:ring-ink/30'
  );

export function CatalogBrowser({
  initialProducts,
  pagination,
  facets,
  categories,
  activeCategorySlug,
  currencySymbol = '৳',
  pageTitle,
  pageDescription,
}: CatalogBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const prefersReduced = useReducedMotion();
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const closeMobileFilter = useCallback(() => setMobileFilterOpen(false), []);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') ?? '');
  const [minBdt, setMinBdt] = useState(
    searchParams.get('minPrice') ? String(minorToBdt(Number(searchParams.get('minPrice')))) : ''
  );
  const [maxBdt, setMaxBdt] = useState(
    searchParams.get('maxPrice') ? String(minorToBdt(Number(searchParams.get('maxPrice')))) : ''
  );

  const selectedSubcategory = searchParams.get('subcategory') ?? '';
  const selectedGender = (searchParams.get('gender') ?? '').toLowerCase(); // '' | 'boy' | 'girl'
  const selectedSize = searchParams.get('size') ?? '';
  const selectedColor = searchParams.get('color') ?? '';
  const inStockOnly = searchParams.get('inStock') === 'true';
  const currentSort = searchParams.get('sort') ?? 'newest';
  const searchQuery = searchParams.get('q');

  const currentRootCategory = useMemo(() => {
    if (!activeCategorySlug) return null;
    return (
      categories.find(
        (c) =>
          c.slug === activeCategorySlug ||
          c.children?.some((sub) => sub.slug === activeCategorySlug)
      ) ?? null
    );
  }, [categories, activeCategorySlug]);

  const isViewingChildRoute = Boolean(
    currentRootCategory && currentRootCategory.slug !== activeCategorySlug
  );

  const isBusy = (actionKey: string) => isPending && pendingAction === actionKey;

  const navigateWithTransition = (targetHref: string, actionKey: string) => {
    setPendingAction(actionKey);
    startTransition(() => {
      router.push(targetHref, { scroll: false });
    });
  };

  const buildPathWithGender = (basePath: string) =>
    selectedGender ? `${basePath}?gender=${encodeURIComponent(selectedGender)}` : basePath;

  const updateParams = (updates: Record<string, string | null>, actionKey = 'filter') => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    if (!('page' in updates)) next.delete('page');
    const qs = next.toString();
    navigateWithTransition(qs ? `${pathname}?${qs}` : pathname, actionKey);
  };

  /**
   * Selecting a sub-collection: on its own parent page we toggle the `subcategory` param,
   * otherwise we navigate to the sub-collection route.
   */
  const selectSubCollection = (parentSlug: string, subSlug: string, actionKey: string) => {
    if (activeCategorySlug === parentSlug) {
      updateParams(
        { subcategory: selectedSubcategory === subSlug ? null : subSlug },
        actionKey
      );
    } else {
      navigateWithTransition(buildPathWithGender(`/category/${subSlug}`), actionKey);
    }
  };

  const applySearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ q: searchTerm.trim() || null }, 'search');
  };

  const applyPrice = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams(
      {
        minPrice: minBdt ? String(bdtToMinor(Number(minBdt))) : null,
        maxPrice: maxBdt ? String(bdtToMinor(Number(maxBdt))) : null,
      },
      'price'
    );
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setMinBdt('');
    setMaxBdt('');
    navigateWithTransition(pathname, 'reset');
  };

  const hasActiveFilters = Boolean(
    searchQuery ||
      selectedSubcategory ||
      selectedGender ||
      selectedSize ||
      selectedColor ||
      inStockOnly ||
      searchParams.get('minPrice') ||
      searchParams.get('maxPrice')
  );

  const activeChips: { key: string; label: string; clear: Record<string, null> }[] = [];
  if (selectedSize) activeChips.push({ key: 'size', label: `Size ${selectedSize}`, clear: { size: null } });
  if (selectedColor) activeChips.push({ key: 'color', label: selectedColor, clear: { color: null } });
  if (inStockOnly) activeChips.push({ key: 'inStock', label: 'In stock', clear: { inStock: null } });
  if (searchParams.get('minPrice') || searchParams.get('maxPrice')) {
    activeChips.push({ key: 'price', label: 'Price range', clear: { minPrice: null, maxPrice: null } });
  }
  if (searchQuery) activeChips.push({ key: 'q', label: `“${searchQuery}”`, clear: { q: null } });

  /* ---------- Collection chips row (sub-collections on a category, collections on /shop) ---------- */
  const collectionChips = currentRootCategory ? (
    currentRootCategory.children && currentRootCategory.children.length > 0 ? (
      <>
        <button
          type="button"
          onClick={() =>
            isViewingChildRoute
              ? navigateWithTransition(
                  buildPathWithGender(`/category/${currentRootCategory.slug}`),
                  'pill-root'
                )
              : updateParams({ subcategory: null }, 'pill-root')
          }
          className={chipClass(!isViewingChildRoute && !selectedSubcategory)}
        >
          {isBusy('pill-root') && <Loader2 className="h-3 w-3 animate-spin" />}
          All {currentRootCategory.name}
        </button>
        {currentRootCategory.children.map((sub) => {
          const key = `pill-${sub.slug}`;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => selectSubCollection(currentRootCategory.slug, sub.slug, key)}
              className={chipClass(
                activeCategorySlug === sub.slug || selectedSubcategory === sub.slug
              )}
            >
              {isBusy(key) && <Loader2 className="h-3 w-3 animate-spin" />}
              {sub.name}
            </button>
          );
        })}
      </>
    ) : null
  ) : (
    <>
      <span className={chipClass(true)}>All Collections</span>
      {categories.map((cat) => {
        const key = `shop-cat-${cat.slug}`;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => navigateWithTransition(buildPathWithGender(`/category/${cat.slug}`), key)}
            className={chipClass(false)}
          >
            {isBusy(key) && <Loader2 className="h-3 w-3 animate-spin" />}
            {cat.name}
          </button>
        );
      })}
    </>
  );

  /* ---------- Filter panel (desktop sidebar + phone/tablet sheet) ---------- */
  const filterPanel = (
    <div className="space-y-9">
      <div>
        <h3 className={filterHeading}>Collections</h3>
        <ul className="mt-4 space-y-1">
          <li>
            <button
              type="button"
              onClick={() => {
                navigateWithTransition(buildPathWithGender('/shop'), 'cat-all');
                closeMobileFilter();
              }}
              className={cn(
                'flex w-full items-center justify-between py-1.5 text-left text-sm transition-colors',
                !activeCategorySlug ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
              )}
            >
              All Collections
              {isBusy('cat-all') && <Loader2 className="h-3.5 w-3.5 animate-spin text-terracotta" />}
            </button>
          </li>

          {categories.map((cat) => {
            const rootAction = `cat-${cat.slug}`;
            const isRootSelected = activeCategorySlug === cat.slug && !selectedSubcategory;
            return (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => {
                    navigateWithTransition(buildPathWithGender(`/category/${cat.slug}`), rootAction);
                    closeMobileFilter();
                  }}
                  className={cn(
                    'flex w-full items-center justify-between py-1.5 text-left text-sm transition-colors',
                    isRootSelected ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
                  )}
                >
                  {cat.name}
                  {isBusy(rootAction) && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-terracotta" />
                  )}
                </button>

                {cat.children && cat.children.length > 0 && (
                  <ul className="mb-1 pl-3.5">
                    {cat.children.map((sub) => {
                      const subAction = `sub-${sub.slug}`;
                      const subActive =
                        activeCategorySlug === sub.slug || selectedSubcategory === sub.slug;
                      return (
                        <li key={sub.id}>
                          <button
                            type="button"
                            onClick={() => {
                              selectSubCollection(cat.slug, sub.slug, subAction);
                              closeMobileFilter();
                            }}
                            className={cn(
                              'flex w-full items-center justify-between py-1 text-left text-[13px] transition-colors',
                              subActive
                                ? 'font-semibold text-terracotta-ink'
                                : 'text-ink-subtle hover:text-ink'
                            )}
                          >
                            {sub.name}
                            {isBusy(subAction) && (
                              <Loader2 className="h-3 w-3 animate-spin text-terracotta" />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <form onSubmit={applyPrice}>
        <h3 className={filterHeading}>Price ({currencySymbol})</h3>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Min"
            value={minBdt}
            onChange={(e) => setMinBdt(e.target.value)}
            aria-label="Minimum price"
            className="h-11 rounded-full px-4"
          />
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Max"
            value={maxBdt}
            onChange={(e) => setMaxBdt(e.target.value)}
            aria-label="Maximum price"
            className="h-11 rounded-full px-4"
          />
        </div>
        <Button
          type="submit"
          variant="secondary"
          loading={isBusy('price')}
          className="mt-2.5 h-10 w-full rounded-full text-xs"
        >
          Apply
        </Button>
      </form>

      {facets.sizes.length > 0 && (
        <div>
          <h3 className={filterHeading}>Size</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {facets.sizes.map((size) => {
              const active = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => updateParams({ size: active ? null : size }, `size-${size}`)}
                  className={cn(chipClass(active), 'h-9 min-w-[48px] justify-center px-3')}
                >
                  {isBusy(`size-${size}`) && <Loader2 className="h-3 w-3 animate-spin" />}
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {facets.colors.length > 0 && (
        <div>
          <h3 className={filterHeading}>Color</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {facets.colors.map((c) => {
              const active = selectedColor === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => updateParams({ color: active ? null : c.name }, `color-${c.name}`)}
                  className={cn(chipClass(active), 'px-3')}
                >
                  {c.hex && (
                    <span
                      className="h-3 w-3 rounded-full ring-1 ring-ink/15"
                      style={{ backgroundColor: c.hex }}
                    />
                  )}
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <label className="flex cursor-pointer items-center gap-3 text-sm text-ink">
        <Checkbox
          checked={inStockOnly}
          onCheckedChange={(checked) =>
            updateParams({ inStock: checked === true ? 'true' : null }, 'instock')
          }
        />
        In stock only
      </label>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-6 sm:px-6 sm:pt-10 lg:px-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-ink-subtle"
      >
        <Link href="/" className="transition-colors hover:text-ink">
          Home
        </Link>
        <ChevronRight className="h-3 w-3" />
        {currentRootCategory && isViewingChildRoute ? (
          <>
            <Link
              href={buildPathWithGender(`/category/${currentRootCategory.slug}`)}
              className="transition-colors hover:text-ink"
            >
              {currentRootCategory.name}
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-ink">{pageTitle}</span>
          </>
        ) : (
          <span className="text-ink">{currentRootCategory ? pageTitle : 'Shop'}</span>
        )}
      </nav>

      {/* Title + audience switch */}
      <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-serif text-[34px] font-medium italic leading-tight text-ink sm:text-[44px]">
            {pageTitle}
          </h1>
          {pageDescription && (
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">{pageDescription}</p>
          )}
        </div>

        <div
          role="group"
          aria-label="Filter by Boy or Girl"
          data-testid="gender-filter-bar"
          className="grid w-full grid-cols-3 rounded-full bg-cream p-1 sm:w-[320px]"
        >
          {GENDER_TABS.map((tab) => {
            const active = selectedGender === tab.key;
            const actionKey = `gender-${tab.key || 'all'}`;
            return (
              <button
                key={tab.key || 'all'}
                type="button"
                data-testid={`gender-tab-${tab.key || 'all'}`}
                aria-pressed={active}
                onClick={() => updateParams({ gender: tab.key || null }, actionKey)}
                className={cn(
                  'relative inline-flex h-10 items-center justify-center rounded-full text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors duration-200',
                  active ? 'text-white' : 'text-ink-muted hover:text-ink'
                )}
              >
                {active && (
                  <motion.span
                    layoutId={prefersReduced ? undefined : 'catalog-gender-pill'}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-ink"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {isBusy(actionKey) && <Loader2 className="h-3 w-3 animate-spin" />}
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Collection chips: one swipeable row on phones */}
      {collectionChips && (
        <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {collectionChips}
        </div>
      )}

      {/* Toolbar */}
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={applySearch} className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <Input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name or code"
            aria-label="Search products"
            className="h-11 rounded-full pl-11 pr-11"
          />
          {isBusy('search') && (
            <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-terracotta" />
          )}
        </form>

        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-full lg:hidden"
            onClick={() => setMobileFilterOpen(true)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>
          <div className="sm:w-48">
            <NativeSelect
              aria-label="Sort products"
              value={currentSort}
              onChange={(e) => updateParams({ sort: e.target.value }, 'sort')}
              className="h-11 rounded-full pl-4"
            >
              <option value="newest">Newest</option>
              <option value="best_selling">Best Selling</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </NativeSelect>
          </div>
        </div>
      </div>

      {/* Active filter chips */}
      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => {
                if (chip.key === 'q') setSearchTerm('');
                if (chip.key === 'price') {
                  setMinBdt('');
                  setMaxBdt('');
                }
                updateParams(chip.clear, `clear-${chip.key}`);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-terracotta-soft px-3.5 text-xs font-medium text-terracotta-ink transition-colors hover:bg-terracotta hover:text-white"
            >
              {chip.label}
              <X className="h-3 w-3" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearAllFilters}
            className="px-2 text-xs font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Main content */}
      <div className="mt-8 grid grid-cols-1 gap-10 sm:mt-10 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-28">{filterPanel}</div>
        </aside>

        <div className="lg:col-span-9">
          <div
            className={cn(
              'transition-opacity duration-200 ease-out',
              isPending && 'pointer-events-none opacity-50'
            )}
            aria-busy={isPending}
          >
            {initialProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl bg-cream/70 px-6 py-20 text-center">
                <h2 className="font-serif text-[28px] italic text-ink">Nothing here just yet</h2>
                <p className="mt-2 max-w-sm text-sm text-ink-muted">
                  Try removing a filter, or browse across every collection.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <Button
                    variant="primaryDark"
                    className="h-11 rounded-full px-6"
                    onClick={clearAllFilters}
                    loading={isBusy('reset')}
                  >
                    Reset Filters
                  </Button>
                  {selectedGender && activeCategorySlug && (
                    <Button
                      variant="outline"
                      className="h-11 rounded-full px-6"
                      loading={isBusy('all-gender-shop')}
                      onClick={() =>
                        navigateWithTransition(
                          `/shop?gender=${encodeURIComponent(selectedGender)}`,
                          'all-gender-shop'
                        )
                      }
                    >
                      All {selectedGender === 'boy' ? 'Boys' : 'Girls'} Pieces
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <motion.div
                  key={`${activeCategorySlug ?? 'shop'}-${selectedSubcategory}-${selectedGender}-${currentSort}-${pagination.page}`}
                  initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                  animate={prefersReduced ? undefined : { opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-2 gap-x-3 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:gap-x-6"
                >
                  {initialProducts.map((product) => (
                    <ProductCard key={product.id} product={product} currencySymbol={currencySymbol} />
                  ))}
                </motion.div>

                {pagination.totalPages > 1 && (
                  <div className="mt-14 flex items-center justify-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 rounded-full px-5"
                      disabled={pagination.page <= 1}
                      loading={isBusy('page-prev')}
                      onClick={() => updateParams({ page: String(pagination.page - 1) }, 'page-prev')}
                    >
                      Previous
                    </Button>
                    <span className="px-2 text-xs font-medium tabular-nums text-ink-muted">
                      {pagination.page} / {pagination.totalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 rounded-full px-5"
                      disabled={pagination.page >= pagination.totalPages}
                      loading={isBusy('page-next')}
                      onClick={() => updateParams({ page: String(pagination.page + 1) }, 'page-next')}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Phone/tablet filters */}
      <SideSheet
        open={mobileFilterOpen}
        onClose={closeMobileFilter}
        label="Filters"
        header={<h2 className="font-serif text-2xl font-medium italic text-ink">Filters</h2>}
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              type="button"
              variant="outline"
              className="h-12 rounded-full"
              disabled={!hasActiveFilters}
              loading={isBusy('reset')}
              onClick={clearAllFilters}
            >
              Clear all
            </Button>
            <Button
              type="button"
              variant="primaryDark"
              className="h-12 rounded-full"
              onClick={closeMobileFilter}
            >
              Show results
            </Button>
          </div>
        }
      >
        <div className="pt-3">{filterPanel}</div>
      </SideSheet>
    </div>
  );
}
