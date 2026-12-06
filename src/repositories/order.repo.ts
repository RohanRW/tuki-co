import { prisma } from '@/lib/database/prisma';

export const orderRepo = {
  async list(params?: { status?: string; paymentStatus?: string }) {
    return prisma.order.findMany({
      where: {
        ...(params?.status ? { status: params.status } : {}),
        ...(params?.paymentStatus ? { paymentStatus: params.paymentStatus } : {}),
      },
      include: {
        items: true,
        payments: true,
        customer: { select: { id: true, fullName: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async findById(id: string) {
    return prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        statusHistory: {
          include: { changedBy: { select: { id: true, name: true, email: true } } },
          orderBy: { createdAt: 'desc' },
        },
        payments: {
          include: { receivedBy: { select: { id: true, name: true, email: true } } },
          orderBy: { createdAt: 'desc' },
        },
        customer: true,
        shippingZone: true,
      },
    });
  },

  async findByReference(orderReference: string) {
    return prisma.order.findUnique({
      where: { orderReference },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });
  },
};
