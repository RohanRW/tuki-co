'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SideSheet } from '@/components/storefront/side-sheet';
import { useCart } from '@/features/cart/cart-context';
import { cn } from '@/lib/utils';
import type { CategoryDTO } from '@/types/domain';

interface StorefrontHeaderProps {
  brandName: string;
  logoUrl: string;
  categories: CategoryDTO[];
}

const PAGE_LINKS = [
  { label: 'About Us', href: '/about' },
  { label: 'Contact Us', href: '/contact' },
] as const;

const desktopLinkClass = (active: boolean) =>
  cn(
    'relative inline-flex items-center gap-1 py-2 text-[12px] font-medium uppercase tracking-[0.14em] transition-colors',
    active ? 'text-terracotta-ink' : 'text-ink-muted hover:text-ink'
  );

const iconButtonClass =
  'relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-cream active:scale-95';

export function StorefrontHeader({ brandName, logoUrl, categories }: StorefrontHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { cart, openDrawer } = useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  const navCategories = categories.slice(0, 3);
  const itemCount = cart?.itemCount ?? 0;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close any open overlays after navigating.
  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setHoveredCatId(null);
  }, [pathname]);

  const closeMobileMenu = React.useCallback(() => setMobileMenuOpen(false), []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
  };

  const isCategoryActive = (cat: CategoryDTO) =>
    pathname.startsWith(`/category/${cat.slug}`) ||
    Boolean(cat.children?.some((sub) => pathname === `/category/${sub.slug}`));

  return (
    <header
      className={cn(
        'sticky top-0 z-40 bg-canvas/95 backdrop-blur-md transition-shadow duration-300 supports-[backdrop-filter]:bg-canvas/85',
        scrolled ? 'shadow-[0_1px_0_rgba(38,35,32,0.06)]' : 'shadow-none'
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center px-2 sm:px-6 lg:h-[76px] lg:px-8">
        {/* Phone/tablet: menu trigger */}
        <div className="flex flex-1 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className={iconButtonClass}
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Logo: centred on phones, left on desktop */}
        <div className="flex shrink-0 justify-center lg:flex-1 lg:justify-start">
          <Link href="/" aria-label={brandName} className="flex items-center">
            <Image
              src={logoUrl}
              alt={brandName}
              width={168}
              height={42}
              priority
              className="h-8 w-auto object-contain sm:h-9 lg:h-10"
            />
          </Link>
        </div>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-9 lg:flex">
          {navCategories.map((cat) => {
            const href = `/category/${cat.slug}`;
            const hasSub = Boolean(cat.children && cat.children.length > 0);
            const isHovered = hoveredCatId === cat.id;

            return (
              <div
                key={cat.id}
                className="relative"
                onMouseEnter={() => setHoveredCatId(cat.id)}
                onMouseLeave={() => setHoveredCatId(null)}
              >
                <Link href={href} className={desktopLinkClass(isCategoryActive(cat) || isHovered)}>
                  <span>{cat.name}</span>
                  {hasSub && (
                    <ChevronDown
                      className={cn(
                        'h-3 w-3 opacity-60 transition-transform duration-200',
                        isHovered && 'rotate-180'
                      )}
                    />
                  )}
                </Link>

                <AnimatePresence>
                  {hasSub && isHovered && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3"
                    >
                      <div className="w-56 rounded-2xl bg-white p-2 shadow-[0_18px_44px_rgba(38,35,32,0.12)]">
                        <Link
                          href={href}
                          className="block rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-cream"
                        >
                          All {cat.name}
                        </Link>
                        {cat.children!.map((sub) => (
                          <Link
                            key={sub.id}
                            href={`/category/${sub.slug}`}
                            className="block rounded-xl px-3.5 py-2.5 text-[13px] text-ink-muted transition-colors hover:bg-cream hover:text-ink"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}

          {PAGE_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={desktopLinkClass(pathname.startsWith(link.href))}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Search & bag */}
        <div className="flex flex-1 items-center justify-end gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Toggle product search"
            aria-expanded={searchOpen}
            className={iconButtonClass}
          >
            {searchOpen ? (
              <X className="h-[19px] w-[19px]" strokeWidth={1.75} />
            ) : (
              <Search className="h-[19px] w-[19px]" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={openDrawer}
            aria-label="Shopping Cart"
            data-testid="open-cart-btn"
            data-cart-anchor
            className={iconButtonClass}
          >
            <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.75} />
            {itemCount > 0 && (
              <span
                data-testid="cart-badge"
                className="absolute right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-terracotta px-1 text-[9.5px] font-semibold leading-none text-white"
              >
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Search panel */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-2xl items-center gap-2 px-4 pb-4 pt-1 sm:px-6"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search outfits, bags, shoes, toys…"
                  aria-label="Search products"
                  className="h-11 w-full rounded-full bg-white pl-11 pr-4 text-sm text-ink ring-1 ring-hairline placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-terracotta/40"
                />
              </div>
              <button
                type="submit"
                className="h-11 shrink-0 rounded-full bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-terracotta active:scale-95"
              >
                Search
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phone/tablet navigation */}
      <SideSheet
        open={mobileMenuOpen}
        onClose={closeMobileMenu}
        label="Navigation menu"
        header={
          <Link href="/" aria-label={brandName} onClick={closeMobileMenu} className="inline-flex">
            <Image
              src={logoUrl}
              alt={brandName}
              width={136}
              height={34}
              className="h-8 w-auto object-contain"
            />
          </Link>
        }
      >
        <nav
          className="mt-4 flex flex-col"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('a')) closeMobileMenu();
          }}
        >
          <Link
            href="/shop"
            className="py-3 text-[13px] font-semibold uppercase tracking-[0.16em] text-terracotta-ink"
          >
            Shop All
          </Link>

          {navCategories.map((cat) => (
            <div key={cat.id} className="py-2">
              <Link
                href={`/category/${cat.slug}`}
                className="block py-1.5 font-serif text-[22px] font-medium italic text-ink"
              >
                {cat.name}
              </Link>
              {cat.children && cat.children.length > 0 && (
                <div className="mt-0.5 flex flex-col">
                  {cat.children.map((sub) => (
                    <Link
                      key={sub.id}
                      href={`/category/${sub.slug}`}
                      className="py-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
                    >
                      {sub.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}

          <div className="mt-6 flex flex-col">
            {[...PAGE_LINKS, { label: 'Shopping Bag', href: '/cart' }].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="py-2.5 text-[13px] font-medium uppercase tracking-[0.14em] text-ink"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      </SideSheet>
    </header>
  );
}
