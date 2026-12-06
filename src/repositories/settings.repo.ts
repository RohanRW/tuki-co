import { prisma } from '@/lib/database/prisma';
import {
  cachedStorefrontRead,
  invalidateStorefrontCache,
} from '@/lib/database/storefront-cache';
import type { SiteSettingsInput } from '@/lib/validation/settings';

export const settingsRepo = {
  async get() {
    return cachedStorefrontRead('site-settings', async () => {
      const existing = await prisma.siteSettings.findUnique({
        where: { id: 'default' },
      });
      if (existing) return existing;
      return prisma.siteSettings.create({
        data: { id: 'default' },
      });
    });
  },

  async update(data: Partial<SiteSettingsInput>) {
    await this.get();
    const updated = await prisma.siteSettings.update({
      where: { id: 'default' },
      data,
    });
    invalidateStorefrontCache();
    return updated;
  },
};
