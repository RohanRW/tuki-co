import { z } from 'zod';

export const createAdminUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Valid email required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  roleId: z.string().trim().min(1, 'Role is required'),
  isActive: z.boolean().default(true),
});

export const updateAdminUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(100).optional().or(z.literal('')).transform((v) => (v ? v : undefined)),
  roleId: z.string().trim().min(1),
  isActive: z.boolean().default(true),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});
