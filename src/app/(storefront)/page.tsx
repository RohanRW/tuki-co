import { CategoryShowcase } from '@/components/storefront/category-showcase';
import { HeroSlider } from '@/components/storefront/hero-slider';
import { FeatureSplit, ProductRail } from '@/components/storefront/home-sections';
import { LookbookHero } from '@/components/storefront/lookbook-hero';
import { contentService } from '@/services/content.service';

// Served from the CDN and rebuilt in the background; admin edits and new orders refresh it at once.
export const revalidate = 300;

export default async function HomePage() {
  const { settings, heroSlides, lookbook, sections, promoBanner, categories, newArrivals, bestSellers } =
    await contentService.getHomepagePayload();

  const renderSection = (section: (typeof sections)[number]) => {
    switch (section.key) {
      case 'hero':
        // The lookbook replaces the photo slider; the slider stays as a fallback until the
        // lookbook products have been imported (`pnpm db:import-products`).
        if (lookbook.length > 0) {
          return <LookbookHero key={section.id} looks={lookbook} currencySymbol={settings.currencySymbol} />;
        }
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
        if (categories.length === 0) return null;
        return (
          <CategoryShowcase
            key={section.id}
            title={section.title}
            subtitle={section.subtitle || undefined}
            categories={categories}
          />
        );

      case 'new_arrivals':
      case 'best_sellers':
        return (
          <ProductRail
            key={section.id}
            title={section.title}
            subtitle={section.subtitle || undefined}
            products={section.key === 'new_arrivals' ? newArrivals : bestSellers}
            currencySymbol={settings.currencySymbol}
            ctaLabel={section.ctaLabel}
            ctaHref={section.ctaHref}
          />
        );

      case 'promo_banner':
        if (!promoBanner) return null;
        return (
          <FeatureSplit
            key={section.id}
            title={promoBanner.title}
            body={promoBanner.subtitle}
            badge={promoBanner.badgeText}
            ctaLabel={promoBanner.ctaLabel}
            ctaHref={promoBanner.ctaHref}
            imageUrl={promoBanner.imageUrl}
            backgroundColor={promoBanner.backgroundColor}
            imageAlign="right"
          />
        );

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

  return <div className="pb-6">{sections.map(renderSection)}</div>;
}
