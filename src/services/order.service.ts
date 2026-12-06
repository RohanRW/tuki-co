import { prisma } from '@/lib/database/prisma';
import { orderRepo } from '@/repositories/order.repo';
import type { OrderStatus, PaymentStatus } from '@/types/enums';
import { auditService } from './audit.service';
import { revalidateStorefront } from './revalidate.service';

const RESTORING_STATUSES = new Set<string>(['CANCELLED', 'RETURNED']);

export const orderService = {
  async listOrders(params?: { status?: string; paymentStatus?: string }) {
    return orderRepo.list(params);
  },

  async getOrderById(id: string) {
    return orderRepo.findById(id);
  },

  async updateStatus(params: {
    orderId: string;
    newStatus: OrderStatus;
    note: string;
    actor: { id: string; email: string; ip?: string };
  }) {
    const { orderId, newStatus, note, actor } = params;

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      if (!order) throw new Error('Order not found');

      if (order.status === newStatus) {
        return order;
      }

      const wasRestored = RESTORING_STATUSES.has(order.status);
      const willRestore = RESTORING_STATUSES.has(newStatus);

      // Transition into CANCELLED or RETURNED from active status -> restore variant stock
      if (!wasRestored && willRestore) {
        for (const item of order.items) {
          if (!item.variantId) continue;
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
          });
          if (!variant) continue;

          await tx.productVariant.update({
            where: { id: variant.id },
            data: { stock: { increment: item.quantity } },
          });

          await tx.inventoryMovement.create({
            data: {
              variantId: variant.id,
              delta: item.quantity,
              previousStock: variant.stock,
              newStock: variant.stock + item.quantity,
              type: 'RETURN',
              reason: `Order ${order.orderReference} marked ${newStatus}`,
              referenceType: 'ORDER',
              referenceId: order.id,
              adminUserId: actor.id,
            },
          });
        }
      }

      // Transition back from CANCELLED/RETURNED to active -> re-deduct stock safely
      if (wasRestored && !willRestore) {
        for (const item of order.items) {
          if (!item.variantId) continue;
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
          });
          if (!variant || variant.stock < item.quantity) {
            throw new Error(
              `Insufficient stock to reactivate order for SKU ${item.variantSku}`
            );
          }

          await tx.productVariant.update({
            where: { id: variant.id },
            data: { stock: { decrement: item.quantity } },
          });

          await tx.inventoryMovement.create({
            data: {
              variantId: variant.id,
              delta: -item.quantity,
              previousStock: variant.stock,
              newStock: variant.stock - item.quantity,
              type: 'SALE',
              reason: `Order ${order.orderReference} reactivated to ${newStatus}`,
              referenceType: 'ORDER',
              referenceId: order.id,
              adminUserId: actor.id,
            },
          });
        }
      }

      const updated = await tx.order.update({
        where: { id: orderId },
        data: { status: newStatus },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          previousStatus: order.status,
          newStatus,
          note: note || `Status updated from ${order.status} to ${newStatus}`,
          changedById: actor.id,
        },
      });

      return updated;
    });

    await auditService.log({
      adminUserId: actor.id,
      adminEmail: actor.email,
      action: 'ORDER_STATUS',
      entityType: 'Order',
      entityId: orderId,
      summary: `Order ${result.orderReference} status -> ${newStatus}`,
      ipAddress: actor.ip,
    });

    revalidateStorefront();
    return orderRepo.findById(orderId);
  },

  async updateDetails(params: {
    orderId: string;
    adminNote?: string | null;
    trackingNumber?: string | null;
    actor: { id: string; email: string; ip?: string };
  }) {
    const updated = await prisma.order.update({
      where: { id: params.orderId },
      data: {
        adminNote: params.adminNote,
        trackingNumber: params.trackingNumber,
      },
    });
    await auditService.log({
      adminUserId: params.actor.id,
      adminEmail: params.actor.email,
      action: 'UPDATE',
      entityType: 'Order',
      entityId: params.orderId,
      summary: `Updated logistics details for ${updated.orderReference}`,
      ipAddress: params.actor.ip,
    });
    return orderRepo.findById(params.orderId);
  },

  async recordPaymentUpdate(params: {
    orderId: string;
    status: PaymentStatus;
    reference?: string | null;
    note?: string | null;
    actor: { id: string; email: string; ip?: string };
  }) {
    const order = await prisma.order.findUnique({
      where: { id: params.orderId },
      include: { payments: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    if (!order) throw new Error('Order not found');

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: params.orderId },
        data: { paymentStatus: params.status },
      });

      const latestPayment = order.payments[0];
      if (latestPayment) {
        await tx.payment.update({
          where: { id: latestPayment.id },
          data: {
            status: params.status,
            reference: params.reference ?? latestPayment.reference,
            note: params.note ?? latestPayment.note,
            receivedById: params.actor.id,
            paidAt: params.status === 'PAID' ? new Date() : null,
          },
        });
      } else {
        await tx.payment.create({
          data: {
            orderId: params.orderId,
            method: order.paymentMethod,
            status: params.status,
            amountMinor: order.totalMinor,
            reference: params.reference ?? null,
            note: params.note ?? null,
            receivedById: params.actor.id,
            paidAt: params.status === 'PAID' ? new Date() : null,
          },
        });
      }
    });

    await auditService.log({
      adminUserId: params.actor.id,
      adminEmail: params.actor.email,
      action: 'PAYMENT_UPDATE',
      entityType: 'Order',
      entityId: params.orderId,
      summary: `Updated payment status for ${order.orderReference} -> ${params.status}`,
      ipAddress: params.actor.ip,
    });

    return orderRepo.findById(params.orderId);
  },
};
