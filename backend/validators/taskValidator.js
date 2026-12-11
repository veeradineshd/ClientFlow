import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const taskPriorities = ['low', 'medium', 'high'];
export const taskStatuses = ['pending', 'in-progress', 'completed'];

export const createTaskSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required').max(160),
  description: z.string().trim().max(2000).optional().default(''),
  relatedCustomer: z
    .union([z.string().regex(objectIdRegex, 'Invalid customer ID'), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  relatedLead: z
    .union([z.string().regex(objectIdRegex, 'Invalid lead ID'), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  assignedTo: z.string().regex(objectIdRegex, 'Invalid assigned employee ID').optional(),
  dueDate: z.coerce.date({ message: 'Valid due date is required' }),
  priority: z.enum(taskPriorities).optional().default('medium'),
  status: z.enum(taskStatuses).optional().default('pending'),
});

export const updateTaskSchema = createTaskSchema.partial();

export const updateTaskStatusSchema = z.object({
  status: z.enum(taskStatuses),
});
