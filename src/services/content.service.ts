import { parseJsonString } from '@/lib/database/json';
import { prisma } from '@/lib/database/prisma';
import { cachedStorefrontRead } from '@/lib/database/storefront-cache';
import { categoryRepo } from '@/repositories/category.repo';
import { contentRepo } from '@/repositories/content.repo';
import { productRepo } from '@/repositories/product.repo';
import { settingsRepo } from '@/repositories/settings.repo';
import { toCategoryTreeDTO } from './category.service';
import { LOOKS, TUKI_PLUS_LIMIT, type LookDTO, type LookItemDTO } from '@/lib/lookbook';
import { toLookItemDTO, toProductCardDTO } from './product.service';

export const contentService = {
  async getStorefrontShellData() {
    return cachedStorefrontRead('storefront-shell', async () => {
      const [settings, navCategories] = await Promise.all([
        settingsRepo.get(),
        categoryRepo.listMainActive(true),
      ]);
      return { settings, navCategories };
    });
  },

  async getHomepagePayload() {
    return cachedStorefrontRead('homepage-payload', async () => {
      const [settings, heroSlides, sections, banners, mainCategories, allProducts] =
        await Promise.all([
          settingsRepo.get(),
          contentRepo.listHeroSlides(true),
          contentRepo.listHomepageSections(true),
          contentRepo.listPromotionalBanners(true, 'HOMEPAGE_MID'),
          categoryRepo.listMainActive(false),
          productRepo.findPublishedWithDetails(),
        ]);

    const cards = allProducts.map(toProductCardDTO);

    const newArrivalsSection = sections.find((s) => s.key === 'new_arrivals');
    const bestSellersSection = sections.find((s) => s.key === 'best_sellers');

    const newArrivalsLimit = parseJsonString<{ limit?: number }>(
      newArrivalsSection?.configJson,
      {}
    ).limit ?? 4;
    const bestSellersLimit = parseJsonString<{ limit?: number }>(
      bestSellersSection?.configJson,
      {}
    ).limit ?? 4;

    const newArrivals = cards.filter((p) => p.isNewArrival).slice(0, newArrivalsLimit);

    const sortedBestSellers = [...allProducts]
      .sort(
        (a, b) =>
          Number(b.isBestSeller) - Number(a.isBestSeller) ||
          b.salesCount - a.salesCount
      )
      .slice(0, bestSellersLimit)
      .map(toProductCardDTO);

      const bySlug = new Map(allProducts.map((p) => [p.slug, p]));
      const lookbook: LookDTO[] = LOOKS.map(({ items, ...look }) => ({
        ...look,
        items: items.flatMap(({ kind, slug }) => {
          const product = bySlug.get(slug);
          return product ? [toLookItemDTO(product, kind)] : [];
        }),
      })).filter((look) => look.items.length > 0);

      // Tuki Plus: small extras under the looks — toys first, then anything else not worn in a look.
      const lookSlugs = new Set(LOOKS.flatMap((look) => look.items.map((item) => item.slug)));
      const extras = allProducts.filter((p) => !lookSlugs.has(p.slug) && p.images.length > 0);
      const isPlay = (p: (typeof allProducts)[number]) =>
        (p.category.parent?.slug ?? p.category.slug) === 'tuki-play';
      const tukiPlus: LookItemDTO[] = [...extras.filter(isPlay), ...extras.filter((p) => !isPlay(p))]
        .map((p) => toLookItemDTO(p, 'extra'))
        .filter((item) => item.inStock)
        .slice(0, TUKI_PLUS_LIMIT);

      return {
        settings,
        heroSlides,
        lookbook,
        tukiPlus,
        sections,
        promoBanner: banners[0] ?? null,
        categories: mainCategories.slice(0, 3).map(toCategoryTreeDTO),
        newArrivals,
        bestSellers: sortedBestSellers,
      };
    });
  },

  async listAllSections() {
    return prisma.homepageSection.findMany({
      orderBy: [{ displayPosition: 'asc' }, { createdAt: 'asc' }],
    });
  },
};
