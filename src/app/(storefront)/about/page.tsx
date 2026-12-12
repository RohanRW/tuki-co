import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { settingsRepo } from '@/repositories/settings.repo';

// Served from the CDN and rebuilt in the background; admin edits and new orders refresh it at once.
export const revalidate = 300;

export default async function AboutPage() {
  const settings = await settingsRepo.get();

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      {settings.brandStoryImageUrl ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-cream sm:aspect-[16/9] sm:rounded-3xl">
          <Image
            src={settings.brandStoryImageUrl}
            alt={settings.brandStoryTitle}
            fill
            priority
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover"
          />
        </div>
      ) : null}

      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-1 pt-10 sm:pt-14 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <Image
            src={settings.logoStackedUrl}
            alt={settings.brandName}
            width={140}
            height={92}
            className="mb-6 h-14 w-auto object-contain sm:h-16"
          />
          <h1 className="font-serif text-[34px] font-medium italic leading-tight text-ink sm:text-[44px]">
            {settings.brandStoryTitle}
          </h1>
          <p className="mt-4 font-serif text-lg italic leading-relaxed text-ink-muted">
            {settings.brandStoryBody}
          </p>
        </div>
        <div className="lg:col-span-7 lg:pt-2">
          <div className="space-y-4 whitespace-pre-line text-[15px] leading-relaxed text-ink-muted">
            {settings.brandStoryFullContent}
          </div>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild variant="primaryDark" className="h-11 rounded-full px-7">
              <Link href="/shop">Explore the Collection</Link>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-full px-7">
              <Link href="/contact">Visit Our Studio</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
