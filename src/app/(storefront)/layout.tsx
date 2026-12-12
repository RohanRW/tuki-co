import { AnnouncementBar } from '@/components/storefront/announcement-bar';
import { CartDrawer } from '@/components/storefront/cart-drawer';
import { StorefrontFooter } from '@/components/storefront/footer';
import { StorefrontHeader } from '@/components/storefront/header';
import { NavigationProgress } from '@/components/storefront/navigation-progress';
import { CartProvider } from '@/features/cart/cart-context';
import { toCategoryTreeDTO } from '@/services/category.service';
import { contentService } from '@/services/content.service';

// Served from the CDN and rebuilt in the background; admin edits and new orders refresh it at once.
export const revalidate = 300;

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { settings, navCategories } = await contentService.getStorefrontShellData();
  const categories = navCategories.map(toCategoryTreeDTO);

  return (
    <CartProvider>
      <NavigationProgress />
      <div className="flex min-h-screen flex-col bg-canvas">
        <AnnouncementBar
          active={settings.announcementActive}
          text={settings.announcementText}
          href={settings.announcementHref}
        />
        <StorefrontHeader
          brandName={settings.brandName}
          logoUrl={settings.logoUrl}
          categories={categories}
        />
        <main className="flex-1">{children}</main>
        <StorefrontFooter settings={settings} categories={categories} />
        <CartDrawer currencySymbol={settings.currencySymbol} />
      </div>
    </CartProvider>
  );
}
