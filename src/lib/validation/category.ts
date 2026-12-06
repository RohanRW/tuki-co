import { z } from 'zod';
import { optionalUrlOrPathSchema, slugSchema } from './common';

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(80),
  slug: slugSchema,
  parentId: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v === '' || v === undefined ? null : v)),
  description: z.string().trim().max(1000).default(''),
  imageUrl: optionalUrlOrPathSchema,
  displayPosition: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  showInNav: z.boolean().default(true),
});

export const updateCategorySchema = createCategorySchema;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
