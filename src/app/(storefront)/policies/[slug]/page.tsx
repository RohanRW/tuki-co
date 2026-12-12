import { notFound } from 'next/navigation';
import { settingsRepo } from '@/repositories/settings.repo';

// Served from the CDN and rebuilt in the background; admin edits and new orders refresh it at once.
export const revalidate = 300;

// Only these four policy pages exist; any other slug is a plain 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return ['privacy', 'terms', 'shipping-returns', 'size-guide'].map((slug) => ({ slug }));
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const settings = await settingsRepo.get();

  const map: Record<string, { title: string; body: string }> = {
    privacy: {
      title: 'Privacy Policy',
      body: settings.privacyPolicyContent,
    },
    terms: {
      title: 'Terms of Service',
      body: settings.termsPolicyContent,
    },
    'shipping-returns': {
      title: 'Shipping & Returns',
      body: settings.shippingPolicyContent,
    },
    'size-guide': {
      title: 'Size Guide & Care',
      body: settings.defaultSizeGuideContent,
    },
  };

  const entry = map[slug];
  if (!entry) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-8 sm:px-6 sm:pt-14">
      <div className="rounded-3xl bg-white px-6 py-10 sm:p-12">
        <h1 className="font-serif text-[34px] font-medium italic leading-tight text-ink sm:text-[44px]">
          {entry.title}
        </h1>
        <div className="mt-6 whitespace-pre-line text-sm leading-[1.8] text-ink-muted">
          {entry.body}
        </div>
      </div>
    </div>
  );
}
