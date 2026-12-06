import { prisma } from '@/lib/database/prisma';

export const customerRepo = {
  async list() {
    return prisma.customer.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { orders: true } },
      },
    });
  },

  async findById(id: string) {
    return prisma.customer.findUnique({
      where: { id },
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
          include: { items: true },
        },
      },
    });
  },

  async updateNotes(id: string, notes: string) {
    return prisma.customer.update({
      where: { id },
      data: { notes },
    });
  },
};
