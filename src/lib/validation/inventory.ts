import { z } from 'zod';
import { INVENTORY_MOVEMENT_TYPES } from '@/types/enums';

export const adjustInventorySchema = z.object({
  variantId: z.string().trim().min(1, 'Variant is required'),
  delta: z.coerce
    .number()
    .int()
    .refine((v) => v !== 0, 'Adjustment delta cannot be zero'),
  type: z.enum(INVENTORY_MOVEMENT_TYPES).default('ADJUSTMENT'),
  reason: z.string().trim().min(2, 'Reason is required').max(300),
});

export type AdjustInventoryInput = z.infer<typeof adjustInventorySchema>;
