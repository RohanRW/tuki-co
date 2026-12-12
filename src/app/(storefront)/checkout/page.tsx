import { CheckoutForm } from '@/features/checkout/checkout-form';
import { settingsRepo } from '@/repositories/settings.repo';

// Served from the CDN and rebuilt in the background; admin edits and new orders refresh it at once.
export const revalidate = 300;

export default async function CheckoutPage() {
  const settings = await settingsRepo.get();

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-hairline pb-5">
        <h1 className="font-serif text-3xl font-medium italic text-ink sm:text-4xl">
          Guest Checkout
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Complete your delivery details below — fast Cash on Delivery across Bangladesh.
        </p>
      </div>
      <CheckoutForm currencySymbol={settings.currencySymbol} />
    </div>
  );
}
