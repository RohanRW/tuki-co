import { prisma } from '@/lib/database/prisma';

export const contentRepo = {
  async listHeroSlides(activeOnly = false) {
    const now = new Date();
    const slides = await prisma.heroSlide.findMany({
      where: activeOnly ? { isActive: true } : {},
      orderBy: [{ displayPosition: 'asc' }, { createdAt: 'asc' }],
    });
    if (!activeOnly) return slides;
    return slides.filter(
      (s) => (!s.startsAt || s.startsAt <= now) && (!s.endsAt || s.endsAt >= now)
    );
  },

  async listHomepageSections(enabledOnly = false) {
    return prisma.homepageSection.findMany({
      where: enabledOnly ? { isEnabled: true } : {},
      orderBy: [{ displayPosition: 'asc' }, { createdAt: 'asc' }],
    });
  },

  async listPromotionalBanners(activeOnly = false, placement?: string) {
    const now = new Date();
    const banners = await prisma.promotionalBanner.findMany({
      where: {
        ...(activeOnly ? { isActive: true } : {}),
        ...(placement ? { placement } : {}),
      },
      orderBy: [{ displayPosition: 'asc' }, { createdAt: 'desc' }],
    });
    if (!activeOnly) return banners;
    return banners.filter(
      (b) => (!b.startsAt || b.startsAt <= now) && (!b.endsAt || b.endsAt >= now)
    );
  },
};
