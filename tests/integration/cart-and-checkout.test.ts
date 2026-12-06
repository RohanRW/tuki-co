import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/database/prisma';
import { bdtToMinor } from '@/lib/database/money';
import { checkoutSchema } from '@/lib/validation/checkout';
import { cartService } from '@/services/cart.service';
import { checkoutService } from '@/services/checkout.service';
import { orderService } from '@/services/order.service';

describe('Cart, Transactional Checkout & Stock Restoration Integration', () => {
  let categoryId: string;
  let productId: string;
  let variantId: string;
  let adminUserId: string;
  let createdOrderId: string | null = null;
  let createdCustomerId: string | null = null;
  const cartToken = `test-cart-${crypto.randomBytes(6).toString('hex')}`;
  const testPhone = '01799887766';

  beforeAll(async () => {
    const category = await prisma.category.findFirstOrThrow();
    categoryId = category.id;
    const admin = await prisma.adminUser.findFirstOrThrow();
    adminUserId = admin.id;

    const product = await prisma.product.create({
      data: {
        productCode: `TK-TEST-${Date.now()}`,
        name: 'Integration Test Linen Tunic',
        slug: `integration-test-tunic-${Date.now()}`,
        description: 'Test product',
        categoryId,
        regularPrice: bdtToMinor(2000),
        salePrice: bdtToMinor(1600),
        isPublished: true,
        variants: {
          create: {
            sku: `SKU-INT-${Date.now()}`,
            size: '4–5Y',
            colorName: 'Sage',
            colorHex: '#A5B89E',
            optionKey: 'size=4–5y|color=sage',
            stock: 5,
            isDefault: true,
            isActive: true,
          },
        },
      },
      include: { variants: true },
    });

    productId = product.id;
    variantId = product.variants[0]!.id;
  });

  afterAll(async () => {
    if (createdOrderId) {
      await prisma.order.delete({ where: { id: createdOrderId } }).catch(() => {});
    }
    if (createdCustomerId) {
      await prisma.customer.delete({ where: { id: createdCustomerId } }).catch(() => {});
    }
    await prisma.cart.deleteMany({ where: { token: cartToken } });
    await prisma.product.deleteMany({ where: { id: productId } });
    await prisma.$disconnect();
  });

  it('rejects exceeding stock and computes authoritative server prices', async () => {
    await expect(
      cartService.addItem({ token: cartToken, productId, variantId, quantity: 6 })
    ).rejects.toThrow(/available/i);

    const { cart } = await cartService.addItem({
      token: cartToken,
      productId,
      variantId,
      quantity: 2,
    });

    expect(cart.items).toHaveLength(1);
    expect(cart.items[0]!.unitPrice).toBe(bdtToMinor(1600));
    expect(cart.subtotalMinor).toBe(bdtToMinor(3200));
  });

  it('creates order atomically, enforces idempotency, decrements stock, and restores stock on cancellation', async () => {
    const idempotencyKey = `idem-${crypto.randomUUID()}`;
    const parsedInput = checkoutSchema.parse({
      fullName: 'Test Family Dhaka',
      phone: testPhone,
      whatsappSameAsPhone: true,
      whatsappNumber: '',
      address: 'House 10, Road 4, Banani',
      city: 'Dhaka',
      email: 'test@example.com',
      note: 'Leave at reception',
      paymentMethod: 'CASH_ON_DELIVERY',
      idempotencyKey,
    });

    const first = await checkoutService.placeGuestOrder({
      cartToken,
      input: parsedInput,
    });

    expect(first.deduplicated).toBe(false);
    expect(first.order.orderReference).toMatch(/^TK-\d{4}-\d{6}$/);
    expect(first.order.phone).toBe('+8801799887766');
    expect(first.order.whatsappNumber).toBe('+8801799887766');
    expect(first.order.items[0]!.unitPrice).toBe(bdtToMinor(1600));

    createdOrderId = first.order.id;
    createdCustomerId = first.order.customerId;

    // Duplicate retry with same idempotencyKey returns existing order without touching stock again
    const retry = await checkoutService.placeGuestOrder({
      cartToken,
      input: parsedInput,
    });
    expect(retry.deduplicated).toBe(true);
    expect(retry.order.id).toBe(first.order.id);

    const afterOrderVariant = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variantId },
    });
    expect(afterOrderVariant.stock).toBe(3);

    const emptyCart = await cartService.getCart(cartToken);
    expect(emptyCart.items).toHaveLength(0);

    // Cancelling the order restores the 2 units back to stock
    const cancelled = await orderService.updateStatus({
      orderId: first.order.id,
      newStatus: 'CANCELLED',
      note: 'Customer cancelled test order',
      actor: { id: adminUserId, email: 'admin@tukiandco.com' },
    });
    expect(cancelled?.status).toBe('CANCELLED');

    const restoredVariant = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variantId },
    });
    expect(restoredVariant.stock).toBe(5);
  });
});
