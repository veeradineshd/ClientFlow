import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const leadStatuses = ['new', 'contacted', 'qualified', 'converted', 'lost', 'disqualified'];
export const leadSources = ['website', 'referral', 'social media', 'advertisement', 'other'];
export const leadPriorities = ['low', 'medium', 'high'];

export const createLeadSchema = z.object({
  name: z.string().trim().min(2, 'Lead name is required').max(120),
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  phone: z.string().trim().max(30).optional().default(''),
  company: z.string().trim().max(120).optional().default(''),
  source: z.enum(leadSources).optional().default('website'),
  status: z.enum(['new', 'contacted', 'qualified', 'lost', 'disqualified']).optional().default('new'),
  priority: z.enum(leadPriorities).optional().default('medium'),
  assignedTo: z.string().regex(objectIdRegex, 'Invalid assigned employee ID').optional(),
  notes: z.string().trim().max(2000).optional().default(''),
});

export const updateLeadSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  phone: z.string().trim().max(30).optional(),
  company: z.string().trim().max(120).optional(),
  source: z.enum(leadSources).optional(),
  status: z.enum(['new', 'contacted', 'qualified', 'lost', 'disqualified']).optional(),
  priority: z.enum(leadPriorities).optional(),
  assignedTo: z.string().regex(objectIdRegex, 'Invalid assigned employee ID').optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const updateLeadStatusSchema = z.object({
  status: z.enum(['new', 'contacted', 'qualified', 'lost', 'disqualified']),
});
