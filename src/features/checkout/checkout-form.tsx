'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, ShoppingBag, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { useCart } from '@/features/cart/cart-context';
import { formatBdt } from '@/lib/database/money';
import { isValidBdPhone } from '@/lib/validation/phone';
import { BANGLADESH_DISTRICTS } from '@/types/enums';

export function CheckoutForm({ currencySymbol = '৳' }: { currencySymbol?: string }) {
  const router = useRouter();
  const { cart, loading, updateShipping, refreshCart } = useCart();
  const { toast } = useToast();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappSameAsPhone, setWhatsappSameAsPhone] = useState(true);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod] = useState<'CASH_ON_DELIVERY'>('CASH_ON_DELIVERY');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const idempotencyKey = useMemo(() => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `tuki-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }, []);

  useEffect(() => {
    if (cart && cart.items.length > 0 && cart.city !== city) {
      void updateShipping(city);
    }
  }, [city, cart?.items.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidBdPhone(phone)) {
      setFormError(
        'Please enter a valid Bangladesh mobile number (e.g. 01712345678 or +8801712345678).'
      );
      return;
    }
    if (!whatsappSameAsPhone && whatsappNumber.trim() && !isValidBdPhone(whatsappNumber)) {
      setFormError('Please enter a valid Bangladesh alternative WhatsApp number.');
      return;
    }
    if (!address.trim() || address.trim().length < 5) {
      setFormError('Please provide your complete street / house / area delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          whatsappSameAsPhone,
          whatsappNumber: whatsappSameAsPhone ? '' : whatsappNumber.trim(),
          address: address.trim(),
          city,
          email: email.trim(),
          note: note.trim(),
          paymentMethod,
          idempotencyKey,
        }),
      });
      const data = (await res.json()) as {
        orderReference?: string;
        error?: string;
      };
      if (!res.ok || !data.orderReference) {
        setFormError(data.error || 'Could not place your order. Please verify your details.');
        toast({
          title: 'Checkout error',
          description: data.error || 'Please check the highlighted details.',
          tone: 'error',
        });
        return;
      }

      await refreshCart();
      router.push(`/order-confirmation/${encodeURIComponent(data.orderReference)}`);
    } catch {
      setFormError('Network issue while submitting order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-ink-muted">
        Loading your order summary...
      </div>
    );
  }

  const items = cart?.items ?? [];
  if (items.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-center justify-center rounded-3xl bg-cream/70 px-6 py-20 text-center">
        <ShoppingBag className="h-9 w-9 text-ink-subtle" strokeWidth={1.5} />
        <h2 className="mt-5 font-serif text-[28px] italic text-ink">Your bag is empty</h2>
        <p className="mt-1 max-w-md text-sm text-ink-muted">
          Add products to your shopping bag before completing guest checkout.
        </p>
        <Button asChild variant="primaryDark" className="mt-7 h-11 rounded-full px-7">
          <Link href="/shop">Browse Collection</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10">
      {/* Left: Guest Delivery Details */}
      <div className="space-y-7 rounded-3xl bg-white p-5 sm:p-8 lg:col-span-7">
        <div>
          <h2 className="font-serif text-2xl font-medium italic text-ink">
            Delivery Details
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            No account required. We confirm orders quickly via phone or WhatsApp before dispatch.
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="fullName">Full Name *</Label>
            <Input
              id="fullName"
              name="fullName"
              required
              placeholder="e.g. Nusrat Jahan"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="phone">Phone Number (Bangladesh) *</Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              required
              placeholder="017XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
              <Checkbox
                id="whatsappSameAsPhone"
                checked={whatsappSameAsPhone}
                onCheckedChange={(checked) => setWhatsappSameAsPhone(checked === true)}
              />
              <span>This phone number is also my WhatsApp number.</span>
            </label>
          </div>

          {!whatsappSameAsPhone && (
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="whatsappNumber">Alternative WhatsApp Number (Optional)</Label>
              <Input
                id="whatsappNumber"
                name="whatsappNumber"
                type="tel"
                placeholder="018XXXXXXXX"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
              />
            </div>
          )}

          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="address">Full Delivery Address *</Label>
            <Textarea
              id="address"
              name="address"
              required
              placeholder="House / Flat, Road, Block / Sector, Area"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="city">City / District *</Label>
            <NativeSelect
              id="city"
              name="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              {BANGLADESH_DISTRICTS.map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address (Optional)</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="note">Additional Note (Optional)</Label>
            <Textarea
              id="note"
              name="note"
              placeholder="Delivery time preference, gift wrapping note, or landmark..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="min-h-[72px]"
            />
          </div>
        </div>

        {/* Payment Method */}
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink">
            Payment Method
          </h3>
          <div className="mt-3 flex items-center justify-between rounded-2xl bg-terracotta-soft/60 p-4 ring-1 ring-inset ring-terracotta/40">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-terracotta" />
              <div>
                <p className="text-sm font-semibold text-ink">Cash on Delivery (COD)</p>
                <p className="text-xs text-ink-muted">
                  Pay in cash when your parcel arrives at your doorstep anywhere in Bangladesh.
                </p>
              </div>
            </div>
            <Truck className="h-5 w-5 text-terracotta-ink hidden sm:block" />
          </div>
        </div>
      </div>

      {/* Right: Read-Only Order Summary */}
      <aside className="lg:col-span-5">
        <div className="space-y-5 rounded-3xl bg-cream/70 p-5 sm:p-7 lg:sticky lg:top-24">
          <h2 className="font-serif text-2xl font-medium italic text-ink">Order Summary</h2>

          <ul className="max-h-[380px] space-y-4 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item.id} className="flex gap-3">
                <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-white">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0 text-xs">
                  <p className="text-sm font-medium text-ink truncate">{item.productName}</p>
                  <p className="mt-0.5 text-ink-muted">
                    Code:{' '}
                    <span
                      data-testid="checkout-summary-code"
                      className="font-mono font-semibold text-ink"
                    >
                      {item.productCode}
                    </span>
                  </p>
                  <div className="mt-1 flex flex-wrap gap-x-3 text-ink-muted">
                    {item.size && <span>Size: {item.size}</span>}
                    {item.colorName && <span>Color: {item.colorName}</span>}
                    <span>Qty: {item.quantity}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-ink-muted">
                      Unit: {formatBdt(item.unitPrice, currencySymbol)}
                    </span>
                    <span className="text-sm font-semibold text-ink">
                      {formatBdt(item.lineTotal, currencySymbol)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-2 pt-1 text-sm">
            <div className="flex justify-between text-ink-muted">
              <span>Subtotal</span>
              <span className="font-medium text-ink">
                {formatBdt(cart?.subtotalMinor ?? 0, currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>
                Delivery Charge ({cart?.shippingZoneName ?? city})
              </span>
              <span className="font-medium text-ink">
                {(cart?.deliveryChargeMinor ?? 0) === 0
                  ? 'Free'
                  : formatBdt(cart?.deliveryChargeMinor ?? 0, currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between pt-2 text-lg font-semibold text-ink">
              <span>Total Payable</span>
              <span>
                {formatBdt(cart?.totalMinor ?? 0, currencySymbol)}
              </span>
            </div>
          </div>

          <Button
            type="submit"
            variant="primaryDark"
            loading={submitting}
            data-testid="place-order-btn"
            className="h-12 w-full rounded-full text-[12px] font-semibold uppercase tracking-[0.14em]"
          >
            {submitting ? 'Placing Order...' : 'Place Order'}
          </Button>

          <p className="text-center text-[11px] text-ink-muted">
            Prices and stock are verified securely on our server at order confirmation.
          </p>
        </div>
      </aside>
    </form>
  );
}
