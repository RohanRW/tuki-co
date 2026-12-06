import { describe, expect, it } from 'vitest';
import {
  bdPhoneSchema,
  isValidBdPhone,
  normalizeBdPhone,
  optionalBdPhoneSchema,
} from '@/lib/validation/phone';

describe('Bangladesh phone normalization & validation', () => {
  it('normalizes local 01XXXXXXXXX numbers to +8801XXXXXXXXX', () => {
    expect(normalizeBdPhone('01712345678')).toBe('+8801712345678');
    expect(normalizeBdPhone('01911-223-344')).toBe('+8801911223344');
    expect(normalizeBdPhone('8801812 345 678')).toBe('+8801812345678');
    expect(normalizeBdPhone('+8801612345678')).toBe('+8801612345678');
  });

  it('rejects invalid prefixes, short lengths, and non-BD numbers', () => {
    expect(isValidBdPhone('01212345678')).toBe(false); // 012 is invalid BD mobile prefix
    expect(isValidBdPhone('0171234')).toBe(false);
    expect(isValidBdPhone('+14155551234')).toBe(false);
    expect(isValidBdPhone('not-a-phone')).toBe(false);
  });

  it('validates and transforms via Zod schemas', () => {
    expect(bdPhoneSchema.parse('01712-345678')).toBe('+8801712345678');
    expect(() => bdPhoneSchema.parse('01112345678')).toThrow();
    expect(optionalBdPhoneSchema.parse('')).toBeNull();
    expect(optionalBdPhoneSchema.parse('01819223344')).toBe('+8801819223344');
  });
});
