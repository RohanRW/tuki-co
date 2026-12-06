import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, MessageCircle, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { whatsappHref } from '@/lib/catalog';
import { formatBdt } from '@/lib/database/money';
import { settingsRepo } from '@/repositories/settings.repo';
import { checkoutService } from '@/services/checkout.service';

export const dynamic = 'force-dynamic';

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const [order, settings] = await Promise.all([
    checkoutService.getConfirmationByReference(reference),
    settingsRepo.get(),
  ]);

  if (!order) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-8 sm:px-6 sm:pt-14">
      <div className="rounded-3xl bg-white px-5 py-8 sm:p-12">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-terracotta-ink">
            Order Received
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium italic text-ink sm:text-4xl">
            Thank you, {order.fullName}!
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Your order reference is{' '}
            <strong
              data-testid="order-reference"
              className="font-mono text-base font-semibold text-ink"
            >
              {order.orderReference}
            </strong>
          </p>
        </div>

        {/* Delivery & Contact Summary */}
        <div className="mt-8 grid grid-cols-1 gap-5 rounded-2xl bg-cream/70 p-5 text-xs sm:grid-cols-2">
          <div>
            <p className="font-semibold uppercase tracking-wider text-ink-muted">
              Recipient &amp; Contact
            </p>
            <p className="mt-1.5 text-sm font-medium text-ink">{order.fullName}</p>
            <p className="mt-0.5 text-ink-muted">Phone: {order.phone}</p>
            <p className="mt-0.5 text-ink-muted">WhatsApp: {order.whatsappNumber}</p>
            {order.email && <p className="mt-0.5 text-ink-muted">Email: {order.email}</p>}
          </div>
          <div>
            <p className="font-semibold uppercase tracking-wider text-ink-muted">
              Delivery &amp; Payment
            </p>
            <p className="mt-1.5 text-sm font-medium text-ink">{order.city}</p>
            <p className="mt-0.5 text-ink-muted">{order.address}</p>
            <p className="mt-1 text-ink-muted">
              Payment: <strong className="text-ink">Cash on Delivery</strong> ({order.shippingZoneName})
            </p>
          </div>
        </div>

        {/* Ordered Items */}
        <div className="mt-7">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink">
            <Package className="h-4 w-4 text-terracotta" />
            Order Items
          </h2>
          <ul className="mt-3 divide-y divide-hairline">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3.5 py-3.5 text-sm">
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-cream">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-ink">{item.productName}</p>
                  <p className="text-xs text-ink-muted">
                    Code: <span className="font-mono">{item.productCode}</span>
                    {item.size ? ` • Size: ${item.size}` : ''}
                    {item.colorName ? ` • Color: ${item.colorName}` : ''}
                  </p>
                  <p className="text-xs text-ink-muted">
                    Qty: {item.quantity} × {formatBdt(item.unitPrice, settings.currencySymbol)}
                  </p>
                </div>
                <span className="font-semibold text-ink">
                  {formatBdt(item.lineTotal, settings.currencySymbol)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-ink-muted">
              <span>Subtotal</span>
              <span>{formatBdt(order.subtotalMinor, settings.currencySymbol)}</span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Delivery ({order.shippingZoneName})</span>
              <span>
                {order.deliveryChargeMinor === 0
                  ? 'Free'
                  : formatBdt(order.deliveryChargeMinor, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between pt-2.5 text-base font-semibold text-ink">
              <span>Total Payable on Delivery</span>
              <span>
                {formatBdt(order.totalMinor, settings.currencySymbol)}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Button asChild variant="outline" className="h-11 rounded-full px-6">
            <a
              href={whatsappHref(
                settings.contactWhatsapp,
                `Hello Tuki & Co., I just placed order ${order.orderReference}`
              )}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle className="h-4 w-4" />
              Message Us on WhatsApp
            </a>
          </Button>
          <Button asChild variant="primaryDark" className="h-11 rounded-full px-6">
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
