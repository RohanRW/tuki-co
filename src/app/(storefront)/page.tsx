import { Fragment } from 'react';
import { CategoryShowcase } from '@/components/storefront/category-showcase';
import { CustomizeLook } from '@/components/storefront/customize-look';
import { HeroSlider } from '@/components/storefront/hero-slider';
import { FeatureSplit, ProductRail } from '@/components/storefront/home-sections';
import { contentService } from '@/services/content.service';

// Served from the CDN and rebuilt in the background; admin edits and new orders refresh it at once.
export const revalidate = 300;

export default async function HomePage() {
  const { settings, heroSlides, lookbook, tukiPlus, sections, categories, newArrivals } =
    await contentService.getHomepagePayload();

  // "Customize your look" follows Shop by Collection. It appears once the look products have
  // been imported (`pnpm db:import-products`); until then the homepage simply skips it.
  const customizeLook =
    lookbook.length > 0 ? (
      <CustomizeLook looks={lookbook} extras={tukiPlus} currencySymbol={settings.currencySymbol} />
    ) : null;

  const renderSection = (section: (typeof sections)[number]) => {
    switch (section.key) {
      case 'hero':
        return (
          <HeroSlider
            key={section.id}
            slides={heroSlides.map((s) => ({
              id: s.id,
              title: s.title,
              subtitle: s.subtitle,
              ctaLabel: s.ctaLabel,
              ctaHref: s.ctaHref,
              imageUrl: s.imageUrl,
              alignment: s.alignment,
            }))}
          />
        );

      case 'categories':
        return (
          <Fragment key={section.id}>
            {categories.length > 0 && (
              <CategoryShowcase
                title={section.title}
                subtitle={section.subtitle || undefined}
                categories={categories}
              />
            )}
            {customizeLook}
          </Fragment>
        );

      case 'new_arrivals':
        return (
          <ProductRail
            key={section.id}
            title={section.title}
            subtitle={section.subtitle || undefined}
            products={newArrivals}
            currencySymbol={settings.currencySymbol}
            ctaLabel={section.ctaLabel}
            ctaHref={section.ctaHref}
          />
        );

      // The promo banner ("Dhaka Studio Offer") and Best Sellers are no longer shown on the homepage.
      case 'promo_banner':
      case 'best_sellers':
        return null;

      case 'brand_intro': {
        const title = section.title || settings.brandStoryTitle;
        return (
          <FeatureSplit
            key={section.id}
            title={title}
            body={section.subtitle || settings.brandStoryBody}
            ctaLabel={section.ctaLabel || 'Our Story'}
            ctaHref={section.ctaHref || '/about'}
            imageUrl={section.imageUrl || settings.brandStoryImageUrl}
            serifBody
          />
        );
      }

      default:
        return null;
    }
  };

  // If an admin has switched off the collections section, keep the looks on the page anyway.
  const hasCategories = sections.some((s) => s.key === 'categories');

  return (
    <div className="pb-6">
      {sections.map(renderSection)}
      {!hasCategories && customizeLook}
    </div>
  );
}
