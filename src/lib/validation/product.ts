import { z } from 'zod';
import { slugSchema, optionalUrlOrPathSchema, hexColorSchema } from './common';

export const productVariantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(2, 'SKU is required').max(64),
  size: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .transform((v) => (v === '' || v === undefined ? null : v)),
  colorName: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .transform((v) => (v === '' || v === undefined ? null : v)),
  colorHex: hexColorSchema
    .optional()
    .nullable()
    .or(z.literal(''))
    .transform((v) => (v === '' || v === undefined ? null : v)),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  reservedStock: z.coerce.number().int().min(0).default(0),
  priceOverride: z.coerce
    .number()
    .int()
    .min(0)
    .optional()
    .nullable(),
  isDefault: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const productImageInputSchema = z.object({
  id: z.string().optional(),
  url: z.string().trim().min(1),
  altText: z.string().trim().max(200).default(''),
  colorName: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .transform((v) => (v === '' || v === undefined ? null : v)),
  displayPosition: z.coerce.number().int().min(0).default(0),
  isPrimary: z.boolean().default(false),
});

export const createProductSchema = z
  .object({
    productCode: z.string().trim().min(2, 'Product code is required').max(40),
    name: z.string().trim().min(2, 'Product name is required').max(160),
    slug: slugSchema,
    description: z.string().trim().max(5000).default(''),
    categoryId: z.string().trim().min(1, 'Category is required'),
    regularPrice: z.coerce.number().int().positive('Regular price must be greater than 0'),
    salePrice: z.coerce.number().int().positive().optional().nullable(),
    isNewArrival: z.boolean().default(false),
    isBestSeller: z.boolean().default(false),
    isPublished: z.boolean().default(true),
    gender: z.enum(['BOY', 'GIRL', 'UNISEX']).default('UNISEX'),
    sizeGuide: z
      .string()
      .trim()
      .max(5000)
      .optional()
      .nullable()
      .transform((v) => (v === '' || v === undefined ? null : v)),
    seoTitle: z
      .string()
      .trim()
      .max(160)
      .optional()
      .nullable()
      .transform((v) => (v === '' || v === undefined ? null : v)),
    seoDescription: z
      .string()
      .trim()
      .max(320)
      .optional()
      .nullable()
      .transform((v) => (v === '' || v === undefined ? null : v)),
    variants: z.array(productVariantInputSchema).min(1, 'At least one variant is required'),
    images: z.array(productImageInputSchema).default([]),
  })
  .refine(
    (data) => data.salePrice == null || data.salePrice < data.regularPrice,
    {
      message: 'Sale price must be lower than regular price',
      path: ['salePrice'],
    }
  );

export const updateProductSchema = createProductSchema;

export const storefrontProductQuerySchema = z.object({
  q: z.string().trim().optional(),
  category: z.string().trim().optional(),
  subcategory: z.string().trim().optional(),
  gender: z
    .enum(['boy', 'girl', 'unisex', 'BOY', 'GIRL', 'UNISEX'])
    .optional()
    .transform((v) => (v ? (v.toUpperCase() as 'BOY' | 'GIRL' | 'UNISEX') : undefined)),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  size: z.string().trim().optional(),
  color: z.string().trim().optional(),
  inStock: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  newArrival: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  sort: z
    .enum(['newest', 'price_asc', 'price_desc', 'best_selling', 'name_asc'])
    .default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type StorefrontProductQuery = z.infer<typeof storefrontProductQuerySchema>;
export type ProductVariantInput = z.infer<typeof productVariantInputSchema>;
export type ProductImageInput = z.infer<typeof productImageInputSchema>;
export { optionalUrlOrPathSchema };
