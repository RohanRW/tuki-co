import { prisma } from '@/lib/database/prisma';

export const inventoryRepo = {
  async listVariantsWithProduct() {
    return prisma.productVariant.findMany({
      include: {
        product: {
          include: {
            category: true,
            images: { where: { isPrimary: true }, take: 1 },
          },
        },
      },
      orderBy: [{ stock: 'asc' }, { updatedAt: 'desc' }],
    });
  },

  async listMovements(limit = 100) {
    return prisma.inventoryMovement.findMany({
      include: {
        variant: {
          include: {
            product: { select: { id: true, name: true, productCode: true } },
          },
        },
        adminUser: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  },
};
