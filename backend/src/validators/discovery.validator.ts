import { z } from 'zod';
import {
  DISCOVERY_CONTENT_TYPES,
  DISCOVERY_DIFFICULTY_LEVELS,
  DISCOVERY_LIMITS,
  DISCOVERY_OVERRIDE_RESOURCE_TYPES,
  DISCOVERY_PREFERENCE_VERSION,
} from '../entities/recommendation.entity.js';
import { PROJECT_APPROACHES, PROJECT_CATEGORIES } from '../entities/project.entity.js';
import { projectSlugSchema } from './public.validator.js';

const slugList = (max: number) =>
  z.array(projectSlugSchema).max(max).default([]);

const interestString = z.string().trim().min(1).max(DISCOVERY_LIMITS.technologyMaxLength);

export const discoveryPreferencesSchema = z.object({
  version: z.literal(DISCOVERY_PREFERENCE_VERSION),
  interests: z.object({
    technologies: z.array(interestString).max(DISCOVERY_LIMITS.maxTechnologies).default([]),
    categories: z
      .array(z.enum(PROJECT_CATEGORIES))
      .max(DISCOVERY_LIMITS.maxCategories)
      .default([]),
    developmentApproaches: z
      .array(z.enum(PROJECT_APPROACHES))
      .max(DISCOVERY_LIMITS.maxDevelopmentApproaches)
      .default([]),
    difficultyLevels: z
      .array(z.enum(DISCOVERY_DIFFICULTY_LEVELS))
      .max(DISCOVERY_LIMITS.maxDifficultyLevels)
      .default([]),
    topics: z.array(interestString).max(DISCOVERY_LIMITS.maxTopics).default([]),
  }),
  preferredContentTypes: z
    .array(z.enum(DISCOVERY_CONTENT_TYPES))
    .max(DISCOVERY_LIMITS.maxContentTypes)
    .default([]),
  excludedProjectIds: slugList(DISCOVERY_LIMITS.maxExcludedProjectIds),
  updatedAt: z.string().datetime({ offset: true }).optional(),
});

export type DiscoveryPreferencesInput = z.infer<typeof discoveryPreferencesSchema>;

export const recommendationsContextSchema = z.object({
  recentProjectSlugs: slugList(DISCOVERY_LIMITS.maxRecentSlugs),
});

export const recommendationsRequestSchema = z.object({
  preferences: discoveryPreferencesSchema,
  context: recommendationsContextSchema.optional(),
});

export type RecommendationsRequest = z.infer<typeof recommendationsRequestSchema>;

const csvSlugs = z.preprocess(
  (value) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((entry) => entry.trim())
          .filter((entry) => entry.length > 0)
      : value,
  z.array(projectSlugSchema).max(DISCOVERY_LIMITS.maxRecentSlugs + 1).optional(),
);

export const continueExploringQuerySchema = z.object({
  project: projectSlugSchema.optional(),
  tour: projectSlugSchema.optional(),
  playground: projectSlugSchema.optional(),
  learningPath: projectSlugSchema.optional(),
  recent: csvSlugs,
});

export type ContinueExploringQuery = z.infer<typeof continueExploringQuerySchema>;

export const discoveryRelatedParamsSchema = z.object({
  slug: projectSlugSchema,
});

export const discoveryOverrideParamsSchema = z.object({
  resourceType: z.enum(DISCOVERY_OVERRIDE_RESOURCE_TYPES),
  slug: projectSlugSchema,
});

export const discoveryOverrideSchema = z
  .object({
    excluded: z.boolean().optional(),
    pinned: z.boolean().optional(),
    priority: z.number().int().min(-100).max(100).optional(),
  })
  .refine(
    (value) =>
      value.excluded !== undefined ||
      value.pinned !== undefined ||
      value.priority !== undefined,
    { message: 'At least one override field is required' },
  );

export type DiscoveryOverrideInput = z.infer<typeof discoveryOverrideSchema>;

const weightSchema = z.number().min(0).max(100);

export const discoveryConfigSchema = z.object({
  weights: z
    .object({
      technology: weightSchema,
      category: weightSchema,
      topic: weightSchema,
      approach: weightSchema,
      difficulty: weightSchema,
      contentType: weightSchema,
      featured: weightSchema,
      editorSelected: weightSchema,
      relatedBoost: weightSchema,
    })
    .partial()
    .optional(),
  limits: z
    .object({
      projectsPerSection: z.number().int().min(1).max(24),
      learningPathsPerSection: z.number().int().min(1).max(16),
      resourcesPerSection: z.number().int().min(1).max(16),
      minScore: z.number().int().min(0).max(100),
    })
    .partial()
    .optional(),
});

export type DiscoveryConfigInput = z.infer<typeof discoveryConfigSchema>;
