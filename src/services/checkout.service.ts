import { getEffectivePrice } from '@/lib/database/money';
import { prisma } from '@/lib/database/prisma';
import type { CheckoutInput } from '@/lib/validation/checkout';
import { orderRepo } from '@/repositories/order.repo';
import { revalidateStorefront } from './revalidate.service';
import { shippingService } from './shipping.service';

export class CheckoutError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400
  ) {
    super(message);
  }
}

export const checkoutService = {
  async placeGuestOrder(params: {
    cartToken: string | null;
    input: CheckoutInput;
  }) {
    const { cartToken, input } = params;

    // Prevent duplicate submissions when client retries with same idempotencyKey
    if (input.idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: { items: true, statusHistory: { orderBy: { createdAt: 'desc' } } },
      });
      if (existing) {
        return { order: existing, deduplicated: true };
      }
    }

    if (!cartToken) {
      throw new CheckoutError('Your shopping bag is empty.', 400);
    }

    const whatsappNumber = input.whatsappSameAsPhone
      ? input.phone
      : input.whatsappNumber || input.phone;

    const orderResult = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { token: cartToken },
        include: {
          items: {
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

      if (!cart || cart.items.length === 0) {
        throw new CheckoutError('Your shopping bag is empty.', 400);
      }

      const settings = await tx.siteSettings.findUnique({ where: { id: 'default' } });
      const prefix = settings?.orderPrefix || 'TK';

      const preparedItems: {
        productId: string;
        variantId: string;
        productName: string;
        productCode: string;
        variantSku: string;
        size: string | null;
        colorName: string | null;
        colorHex: string | null;
        imageUrl: string | null;
        unitRegularPrice: number;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
      }[] = [];

      let subtotalMinor = 0;

      for (const item of cart.items) {
        if (!item.product.isPublished || !item.variant.isActive) {
          throw new CheckoutError(
            `"${item.product.name}" is no longer available.`,
            409
          );
        }

        const freshVariant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
        });
        if (!freshVariant) {
          throw new CheckoutError(`Variant unavailable for "${item.product.name}".`, 409);
        }

        const available = freshVariant.stock - freshVariant.reservedStock;
        if (available < item.quantity) {
          throw new CheckoutError(
            `Insufficient stock for "${item.product.name}" (${freshVariant.sku}). Available: ${Math.max(0, available)}.`,
            409
          );
        }

        // Atomic conditional decrement to guard against concurrent checkouts
        const updatedCount = await tx.productVariant.updateMany({
          where: {
            id: freshVariant.id,
            stock: { gte: item.quantity + freshVariant.reservedStock },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        if (updatedCount.count === 0) {
          throw new CheckoutError(
            `Stock changed while placing order for "${item.product.name}". Please review your bag.`,
            409
          );
        }

        await tx.inventoryMovement.create({
          data: {
            variantId: freshVariant.id,
            delta: -item.quantity,
            previousStock: freshVariant.stock,
            newStock: freshVariant.stock - item.quantity,
            type: 'SALE',
            reason: 'Customer order placed',
            referenceType: 'ORDER',
          },
        });

        await tx.product.update({
          where: { id: item.productId },
          data: { salesCount: { increment: item.quantity } },
        });

        const { unitRegularPrice, unitPrice } = getEffectivePrice({
          regularPrice: item.product.regularPrice,
          salePrice: item.product.salePrice,
          variantPriceOverride: freshVariant.priceOverride,
        });

        const colorImg = freshVariant.colorName
          ? item.product.images.find(
              (img) =>
                img.colorName?.toLowerCase() === freshVariant.colorName!.toLowerCase()
            )
          : undefined;
        const image =
          colorImg ?? item.product.images.find((i) => i.isPrimary) ?? item.product.images[0];

        const lineTotal = unitPrice * item.quantity;
        subtotalMinor += lineTotal;

        preparedItems.push({
          productId: item.productId,
          variantId: freshVariant.id,
          productName: item.product.name,
          productCode: item.product.productCode,
          variantSku: freshVariant.sku,
          size: freshVariant.size,
          colorName: freshVariant.colorName,
          colorHex: freshVariant.colorHex,
          imageUrl: image?.url ?? null,
          unitRegularPrice,
          unitPrice,
          quantity: item.quantity,
          lineTotal,
        });
      }

      const zone = await shippingService.resolveZoneForCity(input.city, null);
      const { deliveryChargeMinor } = shippingService.calculateCharge(zone, subtotalMinor);
      const totalMinor = subtotalMinor + deliveryChargeMinor;

      // Atomic sequential order reference (e.g. TK-2026-000001)
      const currentYear = new Date().getFullYear();
      const counter = await tx.orderCounter.upsert({
        where: { year: currentYear },
        update: { lastSeq: { increment: 1 } },
        create: { year: currentYear, lastSeq: 1 },
      });
      const orderReference = `${prefix}-${currentYear}-${String(counter.lastSeq).padStart(6, '0')}`;

      const customer = await tx.customer.upsert({
        where: { phone: input.phone },
        update: {
          fullName: input.fullName,
          whatsappNumber,
          email: input.email ?? undefined,
          defaultAddress: input.address,
          defaultCity: input.city,
          totalOrdersCount: { increment: 1 },
          totalSpentMinor: { increment: totalMinor },
        },
        create: {
          fullName: input.fullName,
          phone: input.phone,
          whatsappNumber,
          email: input.email,
          defaultAddress: input.address,
          defaultCity: input.city,
          totalOrdersCount: 1,
          totalSpentMinor: totalMinor,
        },
      });

      const createdOrder = await tx.order.create({
        data: {
          orderReference,
          idempotencyKey: input.idempotencyKey ?? null,
          customerId: customer.id,
          fullName: input.fullName,
          phone: input.phone,
          whatsappNumber,
          whatsappSameAsPhone: input.whatsappSameAsPhone,
          address: input.address,
          city: input.city,
          email: input.email,
          note: input.note,
          shippingZoneId: zone?.id ?? null,
          shippingZoneName: zone?.name ?? 'Standard Delivery',
          subtotalMinor,
          deliveryChargeMinor,
          discountMinor: 0,
          totalMinor,
          status: 'PENDING',
          paymentStatus: 'PENDING',
          paymentMethod: input.paymentMethod,
          items: { create: preparedItems },
          statusHistory: {
            create: {
              previousStatus: null,
              newStatus: 'PENDING',
              note: 'Guest order placed via checkout',
            },
          },
          payments: {
            create: {
              method: input.paymentMethod,
              status: 'PENDING',
              amountMinor: totalMinor,
              note: 'Cash on Delivery awaiting fulfillment',
            },
          },
        },
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: 'desc' } },
        },
      });

      // Backfill referenceId on the SALE movements
      await tx.inventoryMovement.updateMany({
        where: {
          variantId: { in: preparedItems.map((p) => p.variantId) },
          referenceType: 'ORDER',
          referenceId: null,
        },
        data: { referenceId: createdOrder.id },
      });

      // Empty the customer's cart
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return createdOrder;
    });

    revalidateStorefront();
    return { order: orderResult, deduplicated: false };
  },

  async getConfirmationByReference(reference: string) {
    return orderRepo.findByReference(reference.trim().toUpperCase());
  },
};
