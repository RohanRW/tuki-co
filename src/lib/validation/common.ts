import { z } from 'zod';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const slugSchema = z
  .string()
  .trim()
  .min(1, 'Slug is required')
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must contain lowercase letters, numbers, and hyphens only');

export const optionalUrlOrPathSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v === '' || v === undefined ? null : v))
  .refine(
    (v) =>
      v === null ||
      v.startsWith('/') ||
      v.startsWith('http://') ||
      v.startsWith('https://'),
    'Must be a valid relative path (/...) or http(s) URL'
  );

export const urlOrPathSchema = z
  .string()
  .trim()
  .min(1, 'Image or link path is required')
  .refine(
    (v) => v.startsWith('/') || v.startsWith('http://') || v.startsWith('https://'),
    'Must be a valid relative path (/...) or http(s) URL'
  );

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Color hex must be #RRGGBB');

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
