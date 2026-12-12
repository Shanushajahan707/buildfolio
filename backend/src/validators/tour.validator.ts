import { z } from 'zod';
import {
  TOUR_AUDIENCES,
  TOUR_COMPLETION_MODES,
  TOUR_DIFFICULTIES,
  TOUR_LIMITS,
  TOUR_STATUSES,
} from '../entities/tour.entity.js';
import { DOC_VISIBILITIES } from '../entities/documentation.entity.js';
import { STORY_SECTION_KEYS } from '../entities/story.entity.js';
import { galleryItemSchema } from './admin.validator.js';
import { projectSlugSchema } from './public.validator.js';

const L = TOUR_LIMITS;

const safeHttpUrl = z
  .string()
  .trim()
  .url()
  .max(2000)
  .refine((value) => /^https?:\/\//i.test(value), {
    message: 'URL must use http or https',
  });

const idSchema = z.string().trim().min(1).max(80);
const slugSchema = projectSlugSchema;

export const tourStepContentSchema = z.discriminatedUnion('type', [
  z.object({
    id: idSchema,
    type: z.literal('text'),
    text: z.string().min(1).max(L.textMaxLength),
  }),
  z.object({
    id: idSchema,
    type: z.literal('image'),
    image: galleryItemSchema,
  }),
  z.object({
    id: idSchema,
    type: z.literal('video'),
    url: safeHttpUrl,
    caption: z.string().max(500).optional(),
  }),
  z.object({
    id: idSchema,
    type: z.literal('code'),
    code: z.string().min(1).max(L.codeMaxLength),
    language: z.string().max(60).optional(),
    caption: z.string().max(500).optional(),
  }),
  z.object({
    id: idSchema,
    type: z.literal('callout'),
    text: z.string().min(1).max(L.textMaxLength),
    tone: z.enum(['info', 'success', 'warning', 'danger']).optional(),
  }),
  z.object({
    id: idSchema,
    type: z.literal('checklist'),
    items: z
      .array(z.string().trim().min(1).max(L.checklistItemMaxLength))
      .min(1)
      .max(L.checklistMaxItems),
  }),
  z.object({
    id: idSchema,
    type: z.literal('link'),
    label: z.string().trim().min(1).max(200),
    url: safeHttpUrl,
    description: z.string().max(500).optional(),
  }),
]);

const tourTargetSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('project-overview') }),
  z.object({
    type: z.literal('story-section'),
    section: z.enum(STORY_SECTION_KEYS),
  }),
  z.object({ type: z.literal('story-block'), blockId: idSchema }),
  z.object({ type: z.literal('documentation-page'), pageSlug: slugSchema }),
  z.object({
    type: z.literal('documentation-block'),
    pageSlug: slugSchema,
    blockId: idSchema,
  }),
  z.object({ type: z.literal('architecture-diagram'), diagramSlug: slugSchema }),
  z.object({
    type: z.literal('architecture-node'),
    diagramSlug: slugSchema,
    nodeId: idSchema,
  }),
  z.object({
    type: z.literal('architecture-flow'),
    diagramSlug: slugSchema,
    flowId: idSchema,
  }),
  z.object({ type: z.literal('api-endpoint'), endpointId: idSchema }),
  z.object({ type: z.literal('monitoring-status') }),
  z.object({ type: z.literal('external-link'), url: safeHttpUrl }),
  z.object({ type: z.literal('custom-content') }),
]);

const durationMinutes = z
  .number()
  .int()
  .min(1)
  .max(L.maxEstimatedDurationMinutes)
  .optional();

export const tourStepSchema = z
  .object({
    id: idSchema,
    title: z.string().trim().min(1).max(L.stepTitleMaxLength),
    description: z.string().max(L.stepDescriptionMaxLength).optional(),
    estimatedDurationMinutes: durationMinutes,
    order: z.number().int().min(0).max(100000),
    content: z.array(tourStepContentSchema).max(L.maxContentBlocksPerStep),
    target: tourTargetSchema,
    completionMode: z.enum(TOUR_COMPLETION_MODES),
    optional: z.boolean(),
    visibility: z.enum(DOC_VISIBILITIES),
  })
  .superRefine((step, ctx) => {
    const ids = step.content.map((block) => block.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['content'],
        message: 'Content block ids must be unique within a step',
      });
    }
  });

const tourWriteBase = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1).max(L.titleMaxLength),
  subtitle: z.string().trim().max(L.subtitleMaxLength).optional(),
  description: z.string().max(L.descriptionMaxLength).optional(),
  coverImage: galleryItemSchema.optional(),
  estimatedDurationMinutes: durationMinutes,
  difficulty: z.enum(TOUR_DIFFICULTIES),
  audience: z.enum(TOUR_AUDIENCES),
  audienceLabel: z.string().trim().max(120).optional(),
  visibility: z.enum(DOC_VISIBILITIES),
  featured: z.boolean(),
  order: z.number().int().min(0).max(100000),
  steps: z.array(tourStepSchema).max(L.maxStepsPerTour),
});

function refineTourSteps(
  steps: { id: string; order: number }[] | undefined,
  ctx: z.RefinementCtx,
): void {
  if (!steps) return;
  const stepIds = steps.map((step) => step.id);
  if (new Set(stepIds).size !== stepIds.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['steps'],
      message: 'Step ids must be unique within a tour',
    });
  }
  const orders = steps.map((step) => step.order);
  if (new Set(orders).size !== orders.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['steps'],
      message: 'Step order values must be unique within a tour',
    });
  }
}

export const tourWriteSchema = tourWriteBase.superRefine((tour, ctx) =>
  refineTourSteps(tour.steps, ctx),
);

export const tourPatchSchema = tourWriteBase
  .partial()
  .superRefine((patch, ctx) => refineTourSteps(patch.steps, ctx));

export const tourParamsSchema = z.object({
  slug: slugSchema,
  tourSlug: slugSchema,
});

export const tourIdParamsSchema = z.object({
  slug: slugSchema,
  tourId: z.string().trim().min(8).max(80),
});

export const tourReorderSchema = z.object({
  order: z.array(z.string().trim().min(1).max(80)).max(L.maxToursPerProject),
});

export const tourStatusSchema = z.object({
  status: z.enum(TOUR_STATUSES),
});
