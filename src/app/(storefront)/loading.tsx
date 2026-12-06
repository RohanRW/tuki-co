import { Loader2 } from 'lucide-react';

export default function StorefrontLoading() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-center justify-center gap-2.5 pb-8 text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin text-terracotta" />
        <span>Curating Collection…</span>
      </div>
      <div className="space-y-4 pb-8">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-cream" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-cream/80" />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-square w-full animate-pulse rounded-xl bg-cream sm:rounded-2xl" />
            <div className="mx-auto h-4 w-3/4 animate-pulse rounded bg-cream" />
            <div className="mx-auto h-4 w-1/3 animate-pulse rounded bg-cream/80" />
          </div>
        ))}
      </div>
    </div>
  );
}
