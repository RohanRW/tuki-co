import { revalidatePath } from 'next/cache';
import { invalidateStorefrontCache } from '@/lib/database/storefront-cache';

export function revalidateStorefront() {
  invalidateStorefrontCache();
  try {
    revalidatePath('/');
    revalidatePath('/shop');
    revalidatePath('/about');
    revalidatePath('/contact');
    revalidatePath('/category/[slug]', 'page');
    revalidatePath('/products/[slug]', 'page');
    revalidatePath('/policies/[slug]', 'page');
  } catch {
    // No-op outside Next.js request context (e.g., CLI seed or unit tests)
  }
}
