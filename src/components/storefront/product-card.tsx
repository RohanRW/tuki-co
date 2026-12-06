import Image from 'next/image';
import Link from 'next/link';
import { formatBdt } from '@/lib/database/money';
import type { ProductCardDTO } from '@/types/domain';

export function ProductCard({
  product,
  currencySymbol = '৳',
}: {
  product: ProductCardDTO;
  currencySymbol?: string;
}) {
  const priceOnRequest = product.regularPrice === 0;
  const hasDiscount = product.salePrice !== null && product.salePrice < product.regularPrice;

  // A single, quiet status label keeps the image clean.
  const badge = !product.inStock
    ? { text: priceOnRequest ? 'Enquire' : 'Sold Out', tone: 'bg-ink/85 text-white' }
    : hasDiscount
      ? { text: 'Sale', tone: 'bg-terracotta text-white' }
      : product.isNewArrival
        ? { text: 'New', tone: 'bg-white/95 text-ink' }
        : null;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50 focus-visible:ring-offset-4 focus-visible:ring-offset-canvas"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-cream sm:rounded-2xl">
        {product.primaryImage ? (
          <Image
            src={product.primaryImage}
            alt={product.primaryAlt}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 300px"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-ink-subtle">
            Image coming soon
          </div>
        )}

        {badge && (
          <span
            className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] sm:left-3 sm:top-3 ${badge.tone}`}
          >
            {badge.text}
          </span>
        )}
      </div>

      <div className="mt-3 px-0.5 text-center sm:mt-4">
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-subtle">
          {product.categoryName}
        </p>
        <h3 className="mt-1 line-clamp-1 text-[13px] font-medium text-ink transition-colors duration-200 group-hover:text-terracotta-ink sm:text-sm">
          {product.name}
        </h3>
        <div className="mt-1 flex items-baseline justify-center gap-2 text-[13px] sm:text-sm">
          <span className="font-semibold text-ink">
            {priceOnRequest
              ? 'Price on request'
              : formatBdt(product.effectivePrice, currencySymbol)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-ink-subtle line-through">
              {formatBdt(product.regularPrice, currencySymbol)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
