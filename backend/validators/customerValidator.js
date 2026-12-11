import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Customer name is required').max(120),
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  phone: z.string().trim().max(30).optional().default(''),
  company: z.string().trim().max(120).optional().default(''),
  industry: z.string().trim().max(100).optional().default(''),
  address: z.string().trim().max(250).optional().default(''),
  status: z.enum(['active', 'inactive']).optional().default('active'),
  assignedTo: z.string().regex(objectIdRegex, 'Invalid assigned employee ID').optional(),
  notes: z.string().trim().max(2000).optional().default(''),
});

export const updateCustomerSchema = createCustomerSchema.partial();
