import { z } from 'zod';

export const shippingZoneSchema = z.object({
  name: z.string().trim().min(2, 'Zone name is required').max(80),
  description: z.string().trim().max(300).default(''),
  cities: z.array(z.string().trim().min(1)).default([]),
  chargeMinor: z.coerce.number().int().min(0, 'Charge cannot be negative'),
  freeShippingThreshold: z.coerce
    .number()
    .int()
    .min(0)
    .optional()
    .nullable(),
  estimatedDays: z.string().trim().min(1).max(80).default('2–3 business days'),
  displayPosition: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export type ShippingZoneInput = z.infer<typeof shippingZoneSchema>;
