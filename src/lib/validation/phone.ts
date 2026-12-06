import { z } from 'zod';

/**
 * Normalizes Bangladeshi mobile numbers into canonical E.164 format (+8801XXXXXXXXX).
 * Accepts:
 *  - 01XXXXXXXXX (11 digits, operator 3-9)
 *  - 8801XXXXXXXXX
 *  - +8801XXXXXXXXX
 *  With optional spaces, dashes, or parentheses.
 */
export function normalizeBdPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  if (/^\+8801[3-9]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^8801[3-9]\d{8}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^01[3-9]\d{8}$/.test(cleaned)) {
    return `+88${cleaned}`;
  }
  return null;
}

export function isValidBdPhone(raw: string): boolean {
  return normalizeBdPhone(raw) !== null;
}

export const bdPhoneSchema = z
  .string()
  .trim()
  .min(1, 'Phone number is required')
  .transform((val, ctx) => {
    const normalized = normalizeBdPhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter a valid Bangladesh mobile number (e.g., 01712345678 or +8801712345678)',
      });
      return z.NEVER;
    }
    return normalized;
  });

export const optionalBdPhoneSchema = z
  .string()
  .trim()
  .optional()
  .or(z.literal(''))
  .transform((val, ctx) => {
    if (!val) return null;
    const normalized = normalizeBdPhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter a valid Bangladesh WhatsApp number (e.g., 01712345678)',
      });
      return z.NEVER;
    }
    return normalized;
  });
