import { prisma } from '@/lib/database/prisma';

export const cartRepo = {
  async findByToken(token: string) {
    return prisma.cart.findUnique({
      where: { token },
      include: {
        shippingZone: true,
        items: {
          orderBy: { createdAt: 'asc' },
          include: {
            product: {
              include: {
                images: { orderBy: [{ isPrimary: 'desc' }, { displayPosition: 'asc' }] },
              },
            },
            variant: true,
          },
        },
      },
    });
  },

  async findOrCreateByToken(token: string) {
    const existing = await this.findByToken(token);
    if (existing) return existing;
    await prisma.cart.create({ data: { token } });
    return (await this.findByToken(token))!;
  },

  async upsertItem(cartId: string, productId: string, variantId: string, quantity: number) {
    return prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId, variantId } },
      update: { quantity },
      create: { cartId, productId, variantId, quantity },
    });
  },

  async updateItemQuantity(itemId: string, cartId: string, quantity: number) {
    return prisma.cartItem.updateMany({
      where: { id: itemId, cartId },
      data: { quantity },
    });
  },

  async removeItem(itemId: string, cartId: string) {
    return prisma.cartItem.deleteMany({
      where: { id: itemId, cartId },
    });
  },

  async updateShipping(cartId: string, shippingZoneId: string | null, city: string | null) {
    return prisma.cart.update({
      where: { id: cartId },
      data: { shippingZoneId, city },
    });
  },

  async clearItems(cartId: string) {
    return prisma.cartItem.deleteMany({ where: { cartId } });
  },
};
