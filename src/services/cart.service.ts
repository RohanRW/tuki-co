import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { getEffectivePrice } from '@/lib/database/money';
import { prisma } from '@/lib/database/prisma';
import { cartRepo } from '@/repositories/cart.repo';
import type { CartDTO, CartItemDTO } from '@/types/domain';
import { shippingService } from './shipping.service';

export const CART_COOKIE_NAME = 'tuki_cart_token';

function getCartSecret(): string {
  return process.env.CART_SIGNING_SECRET || 'tuki-dev-cart-secret-change-me';
}

export function signCartToken(rawToken: string): string {
  const sig = crypto
    .createHmac('sha256', getCartSecret())
    .update(rawToken)
    .digest('hex');
  return `${rawToken}.${sig}`;
}

export function verifySignedCartToken(signed: string | undefined): string | null {
  if (!signed) return null;
  const dotIdx = signed.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  const rawToken = signed.slice(0, dotIdx);
  const sig = signed.slice(dotIdx + 1);
  const expected = crypto
    .createHmac('sha256', getCartSecret())
    .update(rawToken)
    .digest('hex');
  try {
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    return rawToken;
  } catch {
    return null;
  }
}

export function generateCartToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

export async function getCartTokenFromCookies(): Promise<string | null> {
  try {
    const store = await cookies();
    const raw = store.get(CART_COOKIE_NAME)?.value;
    return verifySignedCartToken(raw);
  } catch {
    return null;
  }
}

export function attachCartCookie(response: NextResponse, rawToken: string): void {
  response.cookies.set(CART_COOKIE_NAME, signCartToken(rawToken), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

type LoadedCart = NonNullable<Awaited<ReturnType<typeof cartRepo.findByToken>>>;

async function mapCartToDTO(cart: LoadedCart): Promise<CartDTO> {
  const items: CartItemDTO[] = [];

  for (const item of cart.items) {
    if (!item.product.isPublished || !item.variant.isActive) {
      continue;
    }
    const available = Math.max(0, item.variant.stock - item.variant.reservedStock);
    const { unitRegularPrice, unitPrice } = getEffectivePrice({
      regularPrice: item.product.regularPrice,
      salePrice: item.product.salePrice,
      variantPriceOverride: item.variant.priceOverride,
    });

    const colorImage = item.variant.colorName
      ? item.product.images.find(
          (i) => i.colorName?.toLowerCase() === item.variant.colorName!.toLowerCase()
        )
      : undefined;
    const primaryImage =
      colorImage ?? item.product.images.find((i) => i.isPrimary) ?? item.product.images[0];

    const qty = Math.min(item.quantity, Math.max(1, available));

    items.push({
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      productCode: item.product.productCode,
      productName: item.product.name,
      productSlug: item.product.slug,
      variantSku: item.variant.sku,
      size: item.variant.size,
      colorName: item.variant.colorName,
      colorHex: item.variant.colorHex,
      imageUrl: primaryImage?.url ?? null,
      unitRegularPrice,
      unitPrice,
      quantity: available === 0 ? 0 : qty,
      maxAvailableStock: available,
      lineTotal: unitPrice * (available === 0 ? 0 : qty),
    });
  }

  const subtotalMinor = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const resolvedZone = await shippingService.resolveZoneForCity(
    cart.city,
    cart.shippingZoneId
  );
  const { deliveryChargeMinor, freeShippingRemainingMinor } =
    shippingService.calculateCharge(resolvedZone, subtotalMinor);

  return {
    id: cart.id,
    items,
    itemCount,
    subtotalMinor,
    deliveryChargeMinor,
    totalMinor: subtotalMinor + deliveryChargeMinor,
    shippingZoneId: resolvedZone?.id ?? null,
    shippingZoneName: resolvedZone?.name ?? null,
    city: cart.city ?? null,
    freeShippingRemainingMinor,
  };
}

export const cartService = {
  async getCart(token: string | null): Promise<CartDTO> {
    if (!token) {
      const defaultZone = await shippingService.resolveZoneForCity(null, null);
      return {
        id: '',
        items: [],
        itemCount: 0,
        subtotalMinor: 0,
        deliveryChargeMinor: 0,
        totalMinor: 0,
        shippingZoneId: defaultZone?.id ?? null,
        shippingZoneName: defaultZone?.name ?? null,
        city: null,
        freeShippingRemainingMinor: defaultZone?.freeShippingThreshold ?? null,
      };
    }

    const cart = await cartRepo.findByToken(token);
    if (!cart) {
      const defaultZone = await shippingService.resolveZoneForCity(null, null);
      return {
        id: '',
        items: [],
        itemCount: 0,
        subtotalMinor: 0,
        deliveryChargeMinor: 0,
        totalMinor: 0,
        shippingZoneId: defaultZone?.id ?? null,
        shippingZoneName: defaultZone?.name ?? null,
        city: null,
        freeShippingRemainingMinor: defaultZone?.freeShippingThreshold ?? null,
      };
    }
    return mapCartToDTO(cart);
  },

  async addItem(params: {
    token: string | null;
    productId: string;
    variantId: string;
    quantity: number;
  }): Promise<{ token: string; cart: CartDTO }> {
    const token = params.token || generateCartToken();
    // Independent reads: run them together instead of one after the other.
    const [cart, variant] = await Promise.all([
      cartRepo.findOrCreateByToken(token),
      prisma.productVariant.findUnique({
        where: { id: params.variantId },
        include: { product: true },
      }),
    ]);

    if (
      !variant ||
      variant.productId !== params.productId ||
      !variant.isActive ||
      !variant.product.isPublished
    ) {
      throw new Error('Selected product variant is unavailable.');
    }

    const available = Math.max(0, variant.stock - variant.reservedStock);
    if (available <= 0) {
      throw new Error('This product variant is currently out of stock.');
    }

    const existingItem = cart.items.find((i) => i.variantId === variant.id);
    const desiredQty = (existingItem?.quantity ?? 0) + params.quantity;
    if (desiredQty > available) {
      throw new Error(
        `Only ${available} item${available === 1 ? '' : 's'} currently available in stock.`
      );
    }

    await cartRepo.upsertItem(cart.id, variant.productId, variant.id, desiredQty);
    const updated = await cartRepo.findByToken(token);
    return { token, cart: await mapCartToDTO(updated!) };
  },

  async updateItemQuantity(params: {
    token: string;
    itemId: string;
    quantity: number;
  }): Promise<CartDTO> {
    const cart = await cartRepo.findByToken(params.token);
    if (!cart) throw new Error('Shopping bag not found');

    const item = cart.items.find((i) => i.id === params.itemId);
    if (!item) throw new Error('Item not found in shopping bag');

    if (params.quantity <= 0) {
      await cartRepo.removeItem(params.itemId, cart.id);
    } else {
      const available = Math.max(0, item.variant.stock - item.variant.reservedStock);
      if (params.quantity > available) {
        throw new Error(
          `Only ${available} item${available === 1 ? '' : 's'} available for ${item.product.name}.`
        );
      }
      await cartRepo.updateItemQuantity(params.itemId, cart.id, params.quantity);
    }

    const updated = await cartRepo.findByToken(params.token);
    return mapCartToDTO(updated!);
  },

  async removeItem(params: { token: string; itemId: string }): Promise<CartDTO> {
    const cart = await cartRepo.findByToken(params.token);
    if (!cart) throw new Error('Shopping bag not found');
    await cartRepo.removeItem(params.itemId, cart.id);
    const updated = await cartRepo.findByToken(params.token);
    return mapCartToDTO(updated!);
  },

  async setShippingEstimate(params: {
    token: string | null;
    city?: string | null;
    shippingZoneId?: string | null;
  }): Promise<{ token: string; cart: CartDTO }> {
    const token = params.token || generateCartToken();
    const cart = await cartRepo.findOrCreateByToken(token);
    const zone = await shippingService.resolveZoneForCity(
      params.city,
      params.shippingZoneId
    );
    await cartRepo.updateShipping(cart.id, zone?.id ?? null, params.city ?? null);
    const updated = await cartRepo.findByToken(token);
    return { token, cart: await mapCartToDTO(updated!) };
  },
};
