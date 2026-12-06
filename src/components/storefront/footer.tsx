import Image from 'next/image';
import Link from 'next/link';
import { Facebook, Instagram, Youtube } from 'lucide-react';
import type { CategoryDTO } from '@/types/domain';

interface FooterSettings {
  brandName: string;
  logoUrl: string;
  footerDescription: string;
  contactPhone: string;
  contactEmail: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
}

const headingClass = 'text-[11px] font-semibold uppercase tracking-[0.18em] text-ink';
const listClass = 'mt-4 space-y-3 text-[13px] text-ink-muted';
const linkClass = 'transition-colors hover:text-ink';

export function StorefrontFooter({
  settings,
  categories,
}: {
  settings: FooterSettings;
  categories: CategoryDTO[];
}) {
  const year = new Date().getFullYear();
  const socials = [
    { href: settings.instagramUrl, label: 'Instagram', Icon: Instagram },
    { href: settings.facebookUrl, label: 'Facebook', Icon: Facebook },
    { href: settings.youtubeUrl, label: 'YouTube', Icon: Youtube },
  ].filter((s) => s.href);

  return (
    <footer className="mt-20 bg-cream/70 sm:mt-28">
      <div className="mx-auto max-w-[1280px] px-5 pb-8 pt-14 sm:px-6 sm:pt-16 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-12">
          <div className="col-span-2 md:col-span-5">
            <Link href="/" className="inline-block">
              <Image
                src={settings.logoUrl}
                alt={settings.brandName}
                width={154}
                height={38}
                className="h-9 w-auto object-contain"
              />
            </Link>
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-ink-muted">
              {settings.footerDescription}
            </p>
            {socials.length > 0 && (
              <div className="-ml-2 mt-5 flex items-center gap-1 text-ink">
                {socials.map(({ href, label, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white"
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <h3 className={headingClass}>Shop</h3>
            <ul className={listClass}>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link href={`/category/${cat.slug}`} className={linkClass}>
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/shop?sort=newest" className={linkClass}>
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link href="/shop" className={linkClass}>
                  All Products
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className={headingClass}>About</h3>
            <ul className={listClass}>
              <li>
                <Link href="/about" className={linkClass}>
                  Our Story
                </Link>
              </li>
              <li>
                <Link href="/policies/size-guide" className={linkClass}>
                  Size Guide
                </Link>
              </li>
              <li>
                <Link href="/policies/shipping-returns" className={linkClass}>
                  Shipping &amp; Returns
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-2 md:col-span-3">
            <h3 className={headingClass}>Contact</h3>
            <ul className={listClass}>
              <li>
                <Link href="/contact" className={linkClass}>
                  Get in Touch
                </Link>
              </li>
              <li>
                <a href={`tel:${settings.contactPhone}`} className={linkClass}>
                  {settings.contactPhone}
                </a>
              </li>
              <li>
                <a href={`mailto:${settings.contactEmail}`} className={`${linkClass} break-all`}>
                  {settings.contactEmail}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-3 text-[11.5px] text-ink-subtle sm:flex-row">
          <p>
            &copy; {year} {settings.brandName}. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/policies/privacy" className={linkClass}>
              Privacy Policy
            </Link>
            <Link href="/policies/terms" className={linkClass}>
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
