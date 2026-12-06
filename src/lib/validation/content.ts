import { z } from 'zod';
import { BANNER_PLACEMENTS } from '@/types/enums';
import { hexColorSchema, optionalUrlOrPathSchema, urlOrPathSchema } from './common';

export const heroSlideSchema = z.object({
  title: z.string().trim().min(2, 'Headline is required').max(140),
  subtitle: z.string().trim().max(300).default(''),
  ctaLabel: z.string().trim().min(1, 'Button label is required').max(50),
  ctaHref: z.string().trim().min(1, 'Button destination is required').max(200),
  imageUrl: urlOrPathSchema,
  mobileImageUrl: optionalUrlOrPathSchema,
  alignment: z.enum(['left', 'center']).default('left'),
  displayPosition: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  startsAt: z.string().datetime().optional().nullable().or(z.literal('')).transform((v) => (v ? new Date(v) : null)),
  endsAt: z.string().datetime().optional().nullable().or(z.literal('')).transform((v) => (v ? new Date(v) : null)),
});

export const updateHomepageSectionSchema = z.object({
  title: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().max(400).default(''),
  ctaLabel: z.string().trim().max(60).optional().nullable().transform((v) => (v === '' ? null : v ?? null)),
  ctaHref: z.string().trim().max(200).optional().nullable().transform((v) => (v === '' ? null : v ?? null)),
  imageUrl: optionalUrlOrPathSchema,
  configJson: z.string().default('{}'),
  displayPosition: z.coerce.number().int().min(0).default(0),
  isEnabled: z.boolean().default(true),
});

export const reorderHomepageSectionsSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export const promotionalBannerSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(160),
  subtitle: z.string().trim().max(400).default(''),
  badgeText: z.string().trim().max(60).optional().nullable().transform((v) => (v === '' ? null : v ?? null)),
  ctaLabel: z.string().trim().min(1).max(60),
  ctaHref: z.string().trim().min(1).max(200),
  imageUrl: urlOrPathSchema,
  placement: z.enum(BANNER_PLACEMENTS).default('HOMEPAGE_MID'),
  backgroundColor: hexColorSchema.default('#F5EFE8'),
  displayPosition: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  startsAt: z.string().datetime().optional().nullable().or(z.literal('')).transform((v) => (v ? new Date(v) : null)),
  endsAt: z.string().datetime().optional().nullable().or(z.literal('')).transform((v) => (v ? new Date(v) : null)),
});
