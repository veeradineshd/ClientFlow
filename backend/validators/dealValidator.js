import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const dealStages = ['prospecting', 'contact', 'proposal', 'negotiation', 'won', 'lost'];

export const createDealSchema = z.object({
  title: z.string().trim().min(2, 'Deal title is required').max(160),
  customer: z.string().regex(objectIdRegex, 'Valid customer ID is required'),
  lead: z
    .union([z.string().regex(objectIdRegex, 'Invalid lead ID'), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  value: z.coerce.number().min(0, 'Deal value must be non-negative'),
  stage: z.enum(dealStages).optional().default('prospecting'),
  expectedCloseDate: z.coerce.date({ message: 'Valid expected close date is required' }),
  assignedTo: z.string().regex(objectIdRegex, 'Invalid assigned employee ID').optional(),
  description: z.string().trim().max(2000).optional().default(''),
});

export const updateDealSchema = createDealSchema.partial();

export const updateDealStageSchema = z.object({
  stage: z.enum(dealStages),
});
