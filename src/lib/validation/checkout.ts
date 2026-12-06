import { z } from 'zod';
import { bdPhoneSchema, optionalBdPhoneSchema } from './phone';
import { PAYMENT_METHODS } from '@/types/enums';

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  phone: bdPhoneSchema,
  whatsappSameAsPhone: z.boolean().default(true),
  whatsappNumber: optionalBdPhoneSchema,
  address: z.string().trim().min(5, 'Full delivery address is required').max(500),
  city: z.string().trim().min(2, 'City/District is required').max(80),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .optional()
    .or(z.literal(''))
    .transform((v) => (v ? v : null)),
  note: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(''))
    .transform((v) => (v ? v : null)),
  paymentMethod: z.enum(PAYMENT_METHODS).default('CASH_ON_DELIVERY'),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
