import { z } from 'zod';
import { ECOSYSTEM_RELATIONSHIP_TYPES } from '../entities/ecosystem.entity.js';
import {
  PROJECT_APPROACHES,
  PROJECT_CATEGORIES,
  PROJECT_COMPLEXITIES,
  PROJECT_STATUSES,
} from '../entities/project.entity.js';
import { EXPLORE_SORTS } from '../repositories/project.repository.js';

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

function csvOf<T extends z.ZodType>(item: T, max = 20) {
  return z.preprocess(
    (value) =>
      typeof value === 'string'
        ? value
            .split(',')
            .map((entry) => entry.trim())
            .filter((entry) => entry.length > 0)
        : value,
    z.array(item).max(max).optional(),
  );
}

export const exploreQuerySchema = z.object({
  q: z.string().trim().min(1).max(120).optional(),
  technology: csvOf(z.string().trim().min(1).max(100), 20),
  technologyMatch: z.enum(['any', 'all']).default('any'),
  category: csvOf(z.enum(PROJECT_CATEGORIES), 10),
  status: csvOf(z.enum(PROJECT_STATUSES), 10),
  featured: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  approach: z.enum(PROJECT_APPROACHES).optional(),
  complexity: z.enum(PROJECT_COMPLEXITIES).optional(),
  year: z.coerce.number().int().min(1990).max(2100).optional(),
  sort: z.enum(EXPLORE_SORTS).default('latest'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
  cursor: z.string().min(1).max(1024).optional(),
});

export type ExploreQuery = z.infer<typeof exploreQuerySchema>;

export const projectSuggestQuerySchema = z.object({
  q: z.string().trim().min(1).max(120),
  limit: z.coerce.number().int().min(1).max(12).default(8),
});

export type ProjectSuggestQuery = z.infer<typeof projectSuggestQuerySchema>;

export const technologyParamsSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const technologyQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

export const relatedQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(12).default(6),
});

export const compareQuerySchema = z.object({
  slugs: z.preprocess(
    (value) =>
      typeof value === 'string'
        ? value
            .split(',')
            .map((entry) => entry.trim())
            .filter((entry) => entry.length > 0)
        : value,
    z.array(projectSlugSchema).min(2).max(3),
  ),
});

export const ecosystemGraphQuerySchema = z.object({
  category: z.enum(PROJECT_CATEGORIES).optional(),
  technology: z.string().trim().min(1).max(100).optional(),
  approach: z.enum(PROJECT_APPROACHES).optional(),
  complexity: z.enum(PROJECT_COMPLEXITIES).optional(),
  relationship: z.enum(ECOSYSTEM_RELATIONSHIP_TYPES).optional(),
});

export type EcosystemGraphQuery = z.infer<typeof ecosystemGraphQuerySchema>;

const COMPARISON_MAX_PROJECTS = 4;

export const comparisonQuerySchema = z.object({
  slugs: z.preprocess(
    (value) => {
      const list = Array.isArray(value)
        ? value
        : typeof value === 'string'
          ? value.split(',')
          : [];
      const seen = new Set<string>();
      const slugs: string[] = [];
      for (const entry of list) {
        if (typeof entry !== 'string') continue;
        const slug = entry.trim();
        if (slug.length === 0 || seen.has(slug)) continue;
        seen.add(slug);
        slugs.push(slug);
      }
      return slugs;
    },
    z.array(projectSlugSchema).min(2).max(COMPARISON_MAX_PROJECTS),
  ),
});
