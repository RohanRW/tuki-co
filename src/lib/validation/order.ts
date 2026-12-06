import { z } from 'zod';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/types/enums';

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(500).default(''),
});

export const updateOrderDetailsSchema = z.object({
  adminNote: z.string().trim().max(1000).optional().nullable(),
  trackingNumber: z.string().trim().max(120).optional().nullable(),
});

export const updateOrderPaymentSchema = z.object({
  status: z.enum(PAYMENT_STATUSES),
  reference: z.string().trim().max(120).optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
});
