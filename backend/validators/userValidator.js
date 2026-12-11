import { z } from 'zod';

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  phone: z.string().trim().max(30).optional().default(''),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  role: z.enum(['admin', 'manager', 'sales']).default('sales'),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['admin', 'manager', 'sales']),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});
