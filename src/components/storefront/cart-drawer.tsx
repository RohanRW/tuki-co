'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ShoppingBag, Trash2 } from 'lucide-react';
import { QuantityStepper } from '@/components/storefront/quantity-stepper';
import { SideSheet } from '@/components/storefront/side-sheet';
import { Button } from '@/components/ui/button';
import { useCart } from '@/features/cart/cart-context';
import { formatBdt } from '@/lib/database/money';

export function CartDrawer({ currencySymbol = '৳' }: { currencySymbol?: string }) {
  const { cart, drawerOpen, closeDrawer, updateQuantity, removeItem, mutating } = useCart();
  const items = cart?.items ?? [];

  return (
    <SideSheet
      open={drawerOpen}
      onClose={closeDrawer}
      label="Shopping Bag"
      side="right"
      className="max-w-md"
      header={
        <h2 className="font-serif text-2xl font-medium italic text-ink">
          Your Bag
          <span className="ml-2 align-middle font-sans text-xs font-medium not-italic text-ink-subtle">
            ({cart?.itemCount ?? 0})
          </span>
        </h2>
      }
      footer={
        items.length > 0 && cart ? (
          <div className="space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span className="text-ink">{formatBdt(cart.subtotalMinor, currencySymbol)}</span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Delivery{cart.shippingZoneName ? ` · ${cart.shippingZoneName}` : ''}</span>
                <span className="text-ink">
                  {cart.deliveryChargeMinor === 0
                    ? 'Free'
                    : formatBdt(cart.deliveryChargeMinor, currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 text-base font-semibold text-ink">
                <span>Total</span>
                <span>{formatBdt(cart.totalMinor, currencySymbol)}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Button asChild variant="outline" className="h-12 rounded-full" onClick={closeDrawer}>
                <Link href="/cart">View Bag</Link>
              </Button>
              <Button asChild variant="primaryDark" className="h-12 rounded-full" onClick={closeDrawer}>
                <Link href="/checkout">Checkout</Link>
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {items.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cream text-ink-muted">
            <ShoppingBag className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <p className="mt-5 font-serif text-2xl italic text-ink">Your bag is empty</p>
          <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-ink-muted">
            Discover soft everyday wear, comfy shoes, and playful toys.
          </p>
          <Button asChild variant="primaryDark" className="mt-7 h-11 rounded-full px-7" onClick={closeDrawer}>
            <Link href="/shop">Start Shopping</Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-5 pt-2">
          {items.map((item) => (
            <li key={item.id} className="flex gap-4">
              <Link
                href={`/products/${item.productSlug}`}
                onClick={closeDrawer}
                className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-cream"
              >
                {item.imageUrl ? (
                  <Image src={item.imageUrl} alt={item.productName} fill sizes="80px" className="object-cover" />
                ) : null}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/products/${item.productSlug}`}
                    onClick={closeDrawer}
                    className="line-clamp-2 text-sm font-medium leading-snug text-ink hover:text-terracotta-ink"
                  >
                    {item.productName}
                  </Link>
                  <button
                    type="button"
                    disabled={mutating}
                    onClick={() => void removeItem(item.id)}
                    aria-label={`Remove ${item.productName}`}
                    className="-mr-1.5 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-cream hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
                <p className="mt-0.5 text-xs text-ink-subtle">
                  {[item.size, item.colorName].filter(Boolean).join(' · ') || item.productCode}
                </p>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <QuantityStepper
                    value={item.quantity}
                    canDecrease={!mutating && item.quantity > 1}
                    canIncrease={!mutating && item.quantity < item.maxAvailableStock}
                    onDecrease={() => void updateQuantity(item.id, item.quantity - 1)}
                    onIncrease={() => void updateQuantity(item.id, item.quantity + 1)}
                  />
                  <span className="text-sm font-semibold text-ink">
                    {formatBdt(item.lineTotal, currencySymbol)}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SideSheet>
  );
}
