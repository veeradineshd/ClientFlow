import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createActivitySchema = z.object({
  type: z.enum(['call', 'email', 'meeting', 'note']),
  subject: z.string().trim().min(2, 'Subject is required').max(160),
  description: z.string().trim().max(2000).optional().default(''),
  customer: z
    .union([z.string().regex(objectIdRegex, 'Invalid customer ID'), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  lead: z
    .union([z.string().regex(objectIdRegex, 'Invalid lead ID'), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  activityDate: z.coerce.date().optional(),
});
