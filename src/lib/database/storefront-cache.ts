interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  version: number;
}

const globalCache = globalThis as unknown as {
  __tukiStorefrontCache?: Map<string, CacheEntry<unknown>>;
  __tukiStorefrontInflight?: Map<string, Promise<unknown>>;
  __tukiStorefrontCacheVersion?: number;
};

const cacheMap =
  globalCache.__tukiStorefrontCache ??
  (globalCache.__tukiStorefrontCache = new Map());
const inflightMap =
  globalCache.__tukiStorefrontInflight ??
  (globalCache.__tukiStorefrontInflight = new Map());

function getVersion(): number {
  return globalCache.__tukiStorefrontCacheVersion ?? 1;
}

export function invalidateStorefrontCache(): void {
  globalCache.__tukiStorefrontCacheVersion = getVersion() + 1;
  cacheMap.clear();
}

/**
 * High-concurrency in-memory read cache with single-flight request coalescing
 * and instant invalidation whenever storefront/catalog/order mutations run.
 */
export async function cachedStorefrontRead<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs = 15_000
): Promise<T> {
  if (process.env.VITEST) {
    return loader();
  }

  const now = Date.now();
  const ver = getVersion();
  const hit = cacheMap.get(key) as CacheEntry<T> | undefined;
  if (hit && hit.version === ver && hit.expiresAt > now) {
    return hit.value;
  }

  const inflightKey = `${ver}:${key}`;
  const existing = inflightMap.get(inflightKey) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }

  const promise = loader()
    .then((val) => {
      if (getVersion() === ver) {
        cacheMap.set(key, {
          value: val,
          expiresAt: Date.now() + ttlMs,
          version: ver,
        });
      }
      return val;
    })
    .finally(() => {
      inflightMap.delete(inflightKey);
    });

  inflightMap.set(inflightKey, promise);
  return promise;
}
