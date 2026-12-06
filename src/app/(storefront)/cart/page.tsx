'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { QuantityStepper } from '@/components/storefront/quantity-stepper';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/features/cart/cart-context';
import { formatBdt } from '@/lib/database/money';
import { BANGLADESH_DISTRICTS } from '@/types/enums';

export default function CartPage() {
  const { cart, loading, mutating, updateQuantity, removeItem, updateShipping } = useCart();

  if (loading) {
    return (
      <div className="mx-auto max-w-[1280px] space-y-4 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const items = cart?.items ?? [];

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <h1 className="font-serif text-[34px] font-medium italic text-ink sm:text-[44px]">
        Shopping Bag
      </h1>

      {items.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-3xl bg-cream/70 px-6 py-20 text-center">
          <ShoppingBag className="h-9 w-9 text-ink-subtle" strokeWidth={1.5} />
          <h2 className="mt-5 font-serif text-[28px] italic text-ink">Your bag is empty</h2>
          <p className="mt-2 max-w-md text-sm text-ink-muted">
            Browse Tuki Wear, Tuki Play, and Tuki Feet to find something lovely.
          </p>
          <Button asChild variant="primaryDark" className="mt-7 h-11 rounded-full px-7">
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <ul className="space-y-3 lg:col-span-8">
            {items.map((item) => (
              <li key={item.id} className="flex gap-4 rounded-2xl bg-white p-3 sm:gap-5 sm:p-4">
                <Link
                  href={`/products/${item.productSlug}`}
                  className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-cream sm:h-32 sm:w-28"
                >
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt={item.productName} fill sizes="112px" className="object-cover" />
                  ) : null}
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="line-clamp-2 text-sm font-medium leading-snug text-ink hover:text-terracotta-ink sm:text-base"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-1 text-xs text-ink-subtle">
                        {[
                          item.size && `Size ${item.size}`,
                          item.colorName,
                          `Code ${item.productCode}`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={mutating}
                      onClick={() => void removeItem(item.id)}
                      aria-label={`Remove ${item.productName}`}
                      className="-mr-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-cream hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                    <QuantityStepper
                      value={item.quantity}
                      canDecrease={!mutating && item.quantity > 1}
                      canIncrease={!mutating && item.quantity < item.maxAvailableStock}
                      onDecrease={() => void updateQuantity(item.id, item.quantity - 1)}
                      onIncrease={() => void updateQuantity(item.id, item.quantity + 1)}
                    />
                    <span className="text-sm font-semibold text-ink sm:text-base">
                      {formatBdt(item.lineTotal)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <aside className="lg:col-span-4">
            <div className="space-y-6 rounded-3xl bg-cream/70 p-6 sm:p-7 lg:sticky lg:top-24">
              <h2 className="font-serif text-2xl font-medium italic text-ink">Order Summary</h2>

              <div>
                <label
                  htmlFor="cart-city"
                  className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted"
                >
                  Delivery district
                </label>
                <div className="mt-2">
                  <NativeSelect
                    id="cart-city"
                    value={cart?.city ?? 'Dhaka'}
                    onChange={(e) => void updateShipping(e.target.value)}
                    className="h-11 rounded-full pl-4"
                  >
                    {BANGLADESH_DISTRICTS.map((district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-ink-muted">
                  <span>Subtotal</span>
                  <span className="text-ink">{formatBdt(cart?.subtotalMinor ?? 0)}</span>
                </div>
                <div className="flex justify-between text-ink-muted">
                  <span>Delivery{cart?.shippingZoneName ? ` · ${cart.shippingZoneName}` : ''}</span>
                  <span className="text-ink">
                    {(cart?.deliveryChargeMinor ?? 0) === 0
                      ? 'Free'
                      : formatBdt(cart?.deliveryChargeMinor ?? 0)}
                  </span>
                </div>
                {cart &&
                  cart.freeShippingRemainingMinor !== null &&
                  cart.freeShippingRemainingMinor > 0 && (
                    <p className="rounded-xl bg-white px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
                      Add {formatBdt(cart.freeShippingRemainingMinor)} more for free delivery.
                    </p>
                  )}
                <div className="flex justify-between pt-2 text-base font-semibold text-ink">
                  <span>Total</span>
                  <span>{formatBdt(cart?.totalMinor ?? 0)}</span>
                </div>
              </div>

              <Button
                asChild
                variant="primaryDark"
                className="h-12 w-full rounded-full text-[12px] font-semibold uppercase tracking-[0.14em]"
              >
                <Link href="/checkout">
                  Checkout
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
