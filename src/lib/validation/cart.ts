import { z } from 'zod';

export const addCartItemSchema = z.object({
  productId: z.string().trim().min(1, 'Product is required'),
  variantId: z.string().trim().min(1, 'Variant is required'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(50),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(50),
});

export const updateCartShippingSchema = z.object({
  city: z.string().trim().min(1).max(80).optional().nullable(),
  shippingZoneId: z.string().trim().min(1).optional().nullable(),
});
