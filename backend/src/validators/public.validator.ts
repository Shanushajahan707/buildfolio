import { z } from 'zod';
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../entities/project.entity.js';

export const projectSlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(120);

export const slugParamsSchema = z.object({ slug: projectSlugSchema });

export const publicLimitQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(24).optional(),
});

export const publicProjectsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(12),
  cursor: z.string().min(1).optional(),
  category: z.enum(PROJECT_CATEGORIES).optional(),
  status: z.enum(PROJECT_STATUSES).optional(),
  technology: z.string().trim().min(1).max(100).optional(),
  q: z.string().trim().min(1).max(120).optional(),
  featured: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
});

export type PublicProjectsQuery = z.infer<typeof publicProjectsQuerySchema>;
