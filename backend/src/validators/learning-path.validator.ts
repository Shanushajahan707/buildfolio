import { z } from 'zod';
import {
  EXERCISE_CRITERION_KINDS,
  KNOWLEDGE_QUESTION_KINDS,
  LEARNING_ITEM_TYPES,
  LEARNING_PATH_LIMITS,
} from '../entities/learning-path.entity.js';
import { DOC_VISIBILITIES } from '../entities/documentation.entity.js';
import { STORY_SECTION_KEYS } from '../entities/story.entity.js';
import { TOUR_AUDIENCES, TOUR_DIFFICULTIES } from '../entities/tour.entity.js';
import { galleryItemSchema } from './admin.validator.js';
import { projectSlugSchema } from './public.validator.js';
import { tourStepContentSchema } from './tour.validator.js';

const L = LEARNING_PATH_LIMITS;

const idSchema = z.string().trim().min(1).max(80);
const slugSchema = projectSlugSchema;
const safeHttpUrl = z
  .string()
  .trim()
  .url()
  .max(2000)
  .refine((value) => /^https?:\/\//i.test(value), {
    message: 'URL must use http or https',
  });

const durationMinutes = z
  .number()
  .int()
  .min(1)
  .max(L.maxEstimatedDurationMinutes)
  .optional();

const stringList = (maxItems: number, maxLength: number) =>
  z.array(z.string().trim().min(1).max(maxLength)).max(maxItems);

const knowledgeQuestionSchema = z
  .object({
    id: idSchema,
    prompt: z.string().trim().min(1).max(L.questionPromptMaxLength),
    kind: z.enum(KNOWLEDGE_QUESTION_KINDS),
    options: z
      .array(
        z.object({
          id: idSchema,
          label: z.string().trim().min(1).max(L.optionLabelMaxLength),
        }),
      )
      .max(L.maxOptionsPerQuestion)
      .default([]),
    correctOptionIds: z.array(idSchema).max(L.maxOptionsPerQuestion).default([]),
    acceptedAnswers: z
      .array(z.string().trim().min(1).max(L.acceptedAnswerMaxLength))
      .max(L.maxOptionsPerQuestion)
      .default([]),
    explanation: z.string().max(L.explanationMaxLength).optional(),
    hint: z.string().max(L.hintMaxLength).optional(),
    points: z.number().int().min(1).max(L.maxPointsPerQuestion).default(1),
  })
  .superRefine((question, ctx) => {
    const optionIds = question.options.map((option) => option.id);
    if (new Set(optionIds).size !== optionIds.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'Option ids must be unique within a question',
      });
    }
    const correctIds = new Set(question.correctOptionIds);
    if (correctIds.size !== question.correctOptionIds.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['correctOptionIds'],
        message: 'Correct option ids must be unique',
      });
    }
    for (const correctId of question.correctOptionIds) {
      if (!optionIds.includes(correctId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['correctOptionIds'],
          message: `Correct option "${correctId}" is not a declared option`,
        });
      }
    }
    if (question.kind === 'short-text') {
      if (question.acceptedAnswers.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['acceptedAnswers'],
          message: 'Short-text questions require at least one accepted answer',
        });
      }
    } else {
      if (question.options.length < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: 'Choice questions require at least two options',
        });
      }
      if (question.correctOptionIds.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['correctOptionIds'],
          message: 'Choice questions require at least one correct option',
        });
      }
      if (question.kind !== 'multiple-choice' && question.correctOptionIds.length > 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['correctOptionIds'],
          message: 'Single-choice and true-false questions allow one correct option',
        });
      }
    }
  });

const exerciseCriterionSchema = z.object({
  id: idSchema,
  label: z.string().trim().min(1).max(300),
  kind: z.enum(EXERCISE_CRITERION_KINDS),
  required: z.boolean(),
});

const learningResourceSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('project'), projectSlug: slugSchema }),
  z.object({
    type: z.literal('project-story'),
    projectSlug: slugSchema,
    section: z.enum(STORY_SECTION_KEYS).optional(),
  }),
  z.object({
    type: z.literal('documentation'),
    projectSlug: slugSchema,
    pageSlug: slugSchema,
  }),
  z.object({
    type: z.literal('architecture'),
    projectSlug: slugSchema,
    diagramSlug: slugSchema.optional(),
  }),
  z.object({
    type: z.literal('guided-tour'),
    projectSlug: slugSchema,
    tourSlug: slugSchema,
  }),
  z.object({
    type: z.literal('playground'),
    projectSlug: slugSchema,
    playgroundSlug: slugSchema,
  }),
  z.object({
    type: z.literal('external-link'),
    url: safeHttpUrl,
    label: z.string().trim().max(200).optional(),
  }),
  z.object({
    type: z.literal('custom-content'),
    content: z.array(tourStepContentSchema).max(L.maxContentBlocksPerItem),
  }),
  z.object({
    type: z.literal('knowledge-check'),
    questions: z
      .array(knowledgeQuestionSchema)
      .min(1)
      .max(L.maxQuestionsPerCheck),
    passScorePercent: z.number().int().min(0).max(100).optional(),
  }),
  z.object({
    type: z.literal('practical-exercise'),
    projectSlug: slugSchema.optional(),
    instructions: z.string().trim().min(1).max(L.instructionsMaxLength),
    criteria: z.array(exerciseCriterionSchema).max(L.maxCriteriaPerExercise),
    reflectionPrompt: z.string().max(1000).optional(),
  }),
]);

const learningItemSchema = z
  .object({
    id: idSchema,
    title: z.string().trim().min(1).max(L.itemTitleMaxLength),
    description: z.string().max(L.itemDescriptionMaxLength).optional(),
    type: z.enum(LEARNING_ITEM_TYPES),
    order: z.number().int().min(0).max(100000),
    required: z.boolean(),
    estimatedDurationMinutes: durationMinutes,
    resource: learningResourceSchema,
    instructions: z.string().max(L.instructionsMaxLength).optional(),
    completionCriteria: stringList(10, 300).optional(),
  })
  .superRefine((item, ctx) => {
    if (item.resource.type !== item.type) {
      ctx.addIssue({
        code: 'custom',
        path: ['resource', 'type'],
        message: 'Item type must match its resource type',
      });
    }
  });

const learningSectionSchema = z
  .object({
    id: idSchema,
    title: z.string().trim().min(1).max(L.sectionTitleMaxLength),
    description: z.string().max(L.sectionDescriptionMaxLength).optional(),
    order: z.number().int().min(0).max(100000),
    items: z.array(learningItemSchema).max(L.maxItemsPerSection),
  })
  .superRefine((section, ctx) => {
    const itemIds = section.items.map((item) => item.id);
    if (new Set(itemIds).size !== itemIds.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['items'],
        message: 'Item ids must be unique within a section',
      });
    }
    const orders = section.items.map((item) => item.order);
    if (new Set(orders).size !== orders.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['items'],
        message: 'Item order values must be unique within a section',
      });
    }
  });

const learningPathWriteBase = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1).max(L.titleMaxLength),
  subtitle: z.string().trim().max(L.subtitleMaxLength).optional(),
  description: z.string().max(L.descriptionMaxLength).optional(),
  coverImage: galleryItemSchema.optional(),
  category: z.string().trim().max(80).optional(),
  difficulty: z.enum(TOUR_DIFFICULTIES),
  audience: z.enum(TOUR_AUDIENCES),
  audienceLabel: z.string().trim().max(120).optional(),
  estimatedDurationMinutes: durationMinutes,
  visibility: z.enum(DOC_VISIBILITIES),
  featured: z.boolean(),
  order: z.number().int().min(0).max(100000),
  tags: stringList(L.maxTags, L.tagMaxLength),
  prerequisites: stringList(L.maxPrerequisites, L.listItemMaxLength),
  objectives: stringList(L.maxObjectives, L.listItemMaxLength),
  outcomes: stringList(L.maxOutcomes, L.listItemMaxLength),
  sections: z.array(learningSectionSchema).max(L.maxSectionsPerPath),
  seo: z
    .object({
      title: z.string().trim().max(200).optional(),
      description: z.string().max(500).optional(),
    })
    .optional(),
});

function refineLearningPath(path: {
  sections?: { id: string; order: number; items: unknown[] }[] | undefined;
}, ctx: z.RefinementCtx): void {
  if (!path.sections) return;
  const sectionIds = path.sections.map((section) => section.id);
  if (new Set(sectionIds).size !== sectionIds.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['sections'],
      message: 'Section ids must be unique within a path',
    });
  }
  const orders = path.sections.map((section) => section.order);
  if (new Set(orders).size !== orders.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['sections'],
      message: 'Section order values must be unique within a path',
    });
  }
  const itemCount = path.sections.reduce(
    (sum, section) => sum + section.items.length,
    0,
  );
  if (itemCount > L.maxItemsPerPath) {
    ctx.addIssue({
      code: 'custom',
      path: ['sections'],
      message: `A learning path can contain at most ${L.maxItemsPerPath} items`,
    });
  }
}

export const learningPathWriteSchema = learningPathWriteBase.superRefine(
  refineLearningPath,
);

export const learningPathPatchSchema = learningPathWriteBase
  .partial()
  .superRefine(refineLearningPath);

export const learningPathParamsSchema = z.object({
  slug: slugSchema,
});

export const learningPathIdParamsSchema = z.object({
  id: z.string().trim().min(8).max(80),
});

export const learningPathItemParamsSchema = z.object({
  slug: slugSchema,
  itemId: idSchema,
});

export const learningPathAssessmentParamsSchema = z.object({
  slug: slugSchema,
  itemId: idSchema,
});

export const learningPathReorderSchema = z.object({
  order: z.array(z.string().trim().min(1).max(80)).max(L.maxLearningPaths),
});

export const learningPathStatusSchema = z.object({
  status: z.enum(['draft', 'published', 'archived'] as const),
});

const assessmentAnswerSchema = z.object({
  questionId: idSchema,
  selectedOptionIds: z.array(idSchema).max(L.maxOptionsPerQuestion).optional(),
  text: z.string().max(2000).optional(),
});

export const learningPathAssessmentSubmitSchema = z.object({
  answers: z.array(assessmentAnswerSchema).max(L.maxQuestionsPerCheck),
});

export const learningPathListQuerySchema = z.object({
  q: z.string().trim().min(1).max(120).optional(),
  category: z.string().trim().min(1).max(80).optional(),
  difficulty: z.enum(TOUR_DIFFICULTIES).optional(),
  sort: z.enum(['featured', 'latest', 'title']).default('featured'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
});

export type LearningPathListQueryInput = z.infer<
  typeof learningPathListQuerySchema
>;
export type LearningPathAssessmentSubmitInput = z.infer<
  typeof learningPathAssessmentSubmitSchema
>;
