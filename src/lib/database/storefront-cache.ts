import { revalidateTag, unstable_cache } from 'next/cache';

/**
 * Storefront read cache.
 *
 * Inside the Next.js runtime, reads go through Next's shared Data Cache (`unstable_cache`). On
 * Vercel that cache is shared by every serverless instance and region, so a cold function does not
 * have to hit the database, and `revalidateTag` clears it everywhere at once when the admin changes
 * something. A per-instance in-memory cache cannot do either: each instance had its own copy and an
 * edit only cleared the instance that handled it.
 *
 * Outside Next.js (seed/import scripts, Vitest) the loader runs directly.
 */

export const STOREFRONT_CACHE_TAG = 'storefront';

/** Safety net only: every storefront mutation already revalidates the tag immediately. */
const DEFAULT_REVALIDATE_SECONDS = 300;

const globalCache = globalThis as unknown as {
  __tukiStorefrontInflight?: Map<string, Promise<unknown>>;
};

const inflightMap =
  globalCache.__tukiStorefrontInflight ??
  (globalCache.__tukiStorefrontInflight = new Map());

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** The Data Cache stores JSON, so restore Prisma `DateTime` fields (createdAt, startsAt, ...). */
function reviveDates(key: string, value: unknown): unknown {
  if (typeof value === 'string' && key.endsWith('At') && ISO_DATE.test(value)) {
    return new Date(value);
  }
  return value;
}

function insideNextRuntime(): boolean {
  return Boolean(process.env.NEXT_RUNTIME) && !process.env.VITEST;
}

export function invalidateStorefrontCache(): void {
  try {
    revalidateTag(STOREFRONT_CACHE_TAG);
  } catch {
    // Outside a Next.js request (CLI seed, unit tests) there is no cache to clear.
  }
}

export async function cachedStorefrontRead<T>(
  key: string,
  loader: () => Promise<T>,
  revalidateSeconds = DEFAULT_REVALIDATE_SECONDS
): Promise<T> {
  if (!insideNextRuntime()) {
    return loader();
  }

  // Coalesce identical concurrent reads on this instance into one Data Cache lookup.
  const existing = inflightMap.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const read = unstable_cache(
    async () => JSON.stringify(await loader()),
    ['tuki-storefront', key],
    { tags: [STOREFRONT_CACHE_TAG], revalidate: revalidateSeconds }
  );

  const promise = read()
    .then((json) => JSON.parse(json, reviveDates) as T)
    .finally(() => inflightMap.delete(key));

  inflightMap.set(key, promise);
  return promise;
}
