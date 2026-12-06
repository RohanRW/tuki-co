import { z } from 'zod';
import { optionalUrlOrPathSchema, urlOrPathSchema } from './common';

export const siteSettingsSchema = z.object({
  brandName: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(200).default(''),
  logoUrl: urlOrPathSchema,
  logoStackedUrl: urlOrPathSchema,
  logoMarkUrl: urlOrPathSchema,
  announcementText: z.string().trim().max(240).default(''),
  announcementHref: optionalUrlOrPathSchema,
  announcementActive: z.boolean().default(true),
  contactPhone: z.string().trim().min(5).max(30),
  contactWhatsapp: z.string().trim().min(5).max(30),
  contactEmail: z.string().trim().email(),
  storeAddress: z.string().trim().min(5).max(300),
  openingHours: z.string().trim().max(160).default(''),
  facebookUrl: z.string().trim().max(240).default(''),
  instagramUrl: z.string().trim().max(240).default(''),
  youtubeUrl: z.string().trim().max(240).default(''),
  footerDescription: z.string().trim().max(400).default(''),
  brandStoryTitle: z.string().trim().min(2).max(160),
  brandStoryBody: z.string().trim().max(600).default(''),
  brandStoryFullContent: z.string().trim().max(10000).default(''),
  brandStoryImageUrl: optionalUrlOrPathSchema,
  orderPrefix: z.string().trim().min(1).max(10).regex(/^[A-Z0-9]+$/, 'Order prefix must be uppercase alphanumeric'),
  currencyCode: z.string().trim().min(3).max(5).default('BDT'),
  currencySymbol: z.string().trim().min(1).max(5).default('৳'),
  privacyPolicyContent: z.string().trim().max(15000).default(''),
  termsPolicyContent: z.string().trim().max(15000).default(''),
  shippingPolicyContent: z.string().trim().max(15000).default(''),
  defaultSizeGuideContent: z.string().trim().max(10000).default(''),
  seoDefaultTitle: z.string().trim().max(160).default(''),
  seoDefaultDescription: z.string().trim().max(320).default(''),
});

export const contactSettingsPatchSchema = siteSettingsSchema.partial();
export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;
