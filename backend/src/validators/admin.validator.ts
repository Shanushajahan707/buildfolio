import { z } from 'zod';
import {
  PROJECT_APPROACHES,
  PROJECT_CATEGORIES,
  PROJECT_COMPLEXITIES,
  PROJECT_LINK_KINDS,
  PROJECT_PUBLICATION_STATES,
  PROJECT_SECTION_TYPES,
  PROJECT_STATUSES,
  PROJECT_VISIBILITIES,
  TECHNOLOGY_CATEGORIES,
} from '../entities/project.entity.js';
import {
  CALLOUT_TONES,
  MILESTONE_CATEGORIES,
  MILESTONE_STATUSES,
  STORY_SECTION_KEYS,
} from '../entities/story.entity.js';
import { SEO_LIMITS } from '../entities/seo.entity.js';
import {
  QUESTION_INPUT_TYPES,
  QUESTION_TEMPLATE_STATUSES,
} from '../entities/question.entity.js';
import { projectSlugSchema } from './public.validator.js';

export const loginSchema = z.object({
  email: z.email().max(320),
  password: z.string().min(1).max(200),
});

const technologySchema = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.enum(TECHNOLOGY_CATEGORIES),
});

const linkSchema = z.object({
  label: z.string().trim().min(1).max(120),
  url: z.string().url().max(2000),
  kind: z.enum(PROJECT_LINK_KINDS),
});

export const galleryItemSchema = z.object({
  url: z.string().url().max(2000),
  alt: z.string().max(300),
  caption: z.string().max(500).optional(),
  publicId: z
    .string()
    .regex(/^pu\/[A-Za-z0-9/_-]{1,190}$/, 'Expected a Project Universe media public ID')
    .max(200)
    .optional(),
});

const sectionSchema = z.object({
  id: z.string().min(1).max(80),
  type: z.enum(PROJECT_SECTION_TYPES),
  title: z.string().max(200).optional(),
  body: z.string().max(50000).optional(),
  links: z.array(linkSchema).max(50).optional(),
  images: z.array(galleryItemSchema).max(50).optional(),
});

const storyDateSchema = z
  .string()
  .trim()
  .regex(
    /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:?\d{2})?)?$/,
    'Expected an ISO date or datetime',
  )
  .max(40)
  .nullish();

const storyIdSchema = z.string().trim().min(1).max(80);

const milestoneSchema = z.object({
  id: storyIdSchema,
  title: z.string().trim().min(1).max(200),
  description: z.string().max(10000).optional(),
  date: storyDateSchema,
  category: z.enum(MILESTONE_CATEGORIES),
  status: z.enum(MILESTONE_STATUSES),
  technologies: z.array(technologySchema).max(50).optional(),
  images: z.array(galleryItemSchema).max(20).optional(),
  links: z.array(linkSchema).max(20).optional(),
});

const architectureSchema = z.object({
  overview: z.string().max(20000).optional(),
  frontend: z.string().max(20000).optional(),
  backend: z.string().max(20000).optional(),
  database: z.string().max(20000).optional(),
  authentication: z.string().max(20000).optional(),
  apiCommunication: z.string().max(20000).optional(),
  integrations: z.string().max(20000).optional(),
  deployment: z.string().max(20000).optional(),
  diagrams: z.array(galleryItemSchema).max(20).optional(),
});

const journeySchema = z.object({
  inspiration: z.string().max(20000).optional(),
  problem: z.string().max(20000).optional(),
  technologyChoice: z.string().max(20000).optional(),
  approach: z.string().max(20000).optional(),
  challenges: z.string().max(20000).optional(),
  solutions: z.string().max(20000).optional(),
  learnings: z.string().max(20000).optional(),
  improvements: z.string().max(20000).optional(),
});

const metricSchema = z.object({
  id: storyIdSchema,
  label: z.string().trim().min(1).max(120),
  value: z.string().trim().min(1).max(120),
  description: z.string().max(1000).optional(),
});

const versionSchema = z.object({
  id: storyIdSchema,
  version: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(20000).optional(),
  releaseDate: storyDateSchema,
  features: z.array(z.string().trim().min(1).max(500)).max(50).optional(),
  improvements: z.array(z.string().trim().min(1).max(500)).max(50).optional(),
  bugFixes: z.array(z.string().trim().min(1).max(500)).max(50).optional(),
  media: z.array(galleryItemSchema).max(20).optional(),
});

const blockBase = {
  id: storyIdSchema,
  title: z.string().max(200).optional(),
};

const timelineItemSchema = z.object({
  id: storyIdSchema.optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  date: storyDateSchema,
});

const architectureItemSchema = z.object({
  id: storyIdSchema.optional(),
  label: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
});

const storyBlockSchema = z.discriminatedUnion('type', [
  z.object({ ...blockBase, type: z.literal('text'), text: z.string().min(1).max(50000) }),
  z.object({
    ...blockBase,
    type: z.literal('heading'),
    text: z.string().min(1).max(300),
    level: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
  }),
  z.object({ ...blockBase, type: z.literal('image'), image: galleryItemSchema }),
  z.object({
    ...blockBase,
    type: z.literal('gallery'),
    images: z.array(galleryItemSchema).min(1).max(30),
  }),
  z.object({
    ...blockBase,
    type: z.literal('video'),
    url: z.string().url().max(2000),
    caption: z.string().max(500).optional(),
  }),
  z.object({
    ...blockBase,
    type: z.literal('code'),
    code: z.string().min(1).max(50000),
    language: z.string().max(60).optional(),
    caption: z.string().max(500).optional(),
  }),
  z.object({
    ...blockBase,
    type: z.literal('quote'),
    text: z.string().min(1).max(10000),
    author: z.string().max(200).optional(),
    source: z.string().max(300).optional(),
  }),
  z.object({
    ...blockBase,
    type: z.literal('callout'),
    text: z.string().min(1).max(10000),
    tone: z.enum(CALLOUT_TONES).optional(),
  }),
  z.object({
    ...blockBase,
    type: z.literal('timeline'),
    items: z.array(timelineItemSchema).min(1).max(100),
  }),
  z.object({
    ...blockBase,
    type: z.literal('architecture'),
    overview: z.string().max(20000).optional(),
    items: z.array(architectureItemSchema).max(100).optional(),
    diagrams: z.array(galleryItemSchema).max(20).optional(),
  }),
  z.object({
    ...blockBase,
    type: z.literal('feature'),
    heading: z.string().trim().min(1).max(200),
    description: z.string().max(10000).optional(),
    media: galleryItemSchema.optional(),
  }),
  z.object({
    ...blockBase,
    type: z.literal('comparison'),
    columns: z
      .array(
        z.object({
          title: z.string().trim().min(1).max(120),
          items: z.array(z.string().trim().min(1).max(500)).min(1).max(50),
        }),
      )
      .min(2)
      .max(4),
  }),
  z.object({
    ...blockBase,
    type: z.literal('link'),
    label: z.string().trim().min(1).max(200),
    url: z.string().url().max(2000),
    description: z.string().max(2000).optional(),
  }),
]);

export const storySchema = z.object({
  sectionOrder: z.array(z.enum(STORY_SECTION_KEYS)).max(6).optional(),
  hiddenSections: z.array(z.enum(STORY_SECTION_KEYS)).max(6).optional(),
  timeline: z.array(milestoneSchema).max(200).optional(),
  architecture: architectureSchema.optional(),
  journey: journeySchema.optional(),
  metrics: z.array(metricSchema).max(100).optional(),
  versions: z.array(versionSchema).max(200).optional(),
  blocks: z.array(storyBlockSchema).max(200).optional(),
});

const seoPathSchema = z
  .string()
  .trim()
  .regex(/^\/(?!\/)[^\s]*$/, 'Expected a site-relative path starting with /')
  .max(500);

const seoHttpUrlSchema = z
  .string()
  .trim()
  .url()
  .max(2000)
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Expected an http(s) URL');

const seoCanonicalSchema = z.union([seoPathSchema, seoHttpUrlSchema]);

const seoImageSchema = z.union([seoPathSchema, seoHttpUrlSchema]);

const seoKeywordSchema = z.string().trim().min(1).max(SEO_LIMITS.keywordMaxLength);

// Empty strings are allowed so admins can clear a previously set field;
// consumers treat blank values as unset.
const seoText = (max: number) => z.string().trim().max(max).optional();
const seoClearable = <T extends z.ZodTypeAny>(schema: T) =>
  z.union([z.literal(''), schema]).optional();

export const seoSchema = z.object({
  metaTitle: seoText(SEO_LIMITS.metaTitle),
  metaDescription: seoText(SEO_LIMITS.metaDescription),
  canonicalUrl: seoClearable(seoCanonicalSchema),
  robotsIndex: z.boolean().optional(),
  robotsFollow: z.boolean().optional(),
  ogTitle: seoText(SEO_LIMITS.metaTitle),
  ogDescription: seoText(SEO_LIMITS.metaDescription),
  ogImage: seoClearable(seoImageSchema),
  twitterTitle: seoText(SEO_LIMITS.metaTitle),
  twitterDescription: seoText(SEO_LIMITS.metaDescription),
  twitterImage: seoClearable(seoImageSchema),
  focusKeywords: z
    .array(seoKeywordSchema)
    .max(SEO_LIMITS.focusKeywordsMax)
    .optional(),
  secondaryKeywords: z
    .array(seoKeywordSchema)
    .max(SEO_LIMITS.secondaryKeywordsMax)
    .optional(),
  imageAltText: seoText(300),
  structuredDataEnabled: z.boolean().optional(),
});

export const projectWriteSchema = z.object({
  slug: projectSlugSchema,
  title: z.string().trim().min(1).max(200),
  tagline: z.string().trim().min(1).max(300),
  shortDescription: z.string().trim().min(1).max(1000),
  fullDescription: z.string().trim().min(1).max(50000),
  category: z.enum(PROJECT_CATEGORIES),
  status: z.enum(PROJECT_STATUSES),
  visibility: z.enum(PROJECT_VISIBILITIES),
  publication: z.enum(PROJECT_PUBLICATION_STATES),
  technologies: z.array(technologySchema).max(50),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  isFeatured: z.boolean(),
  displayOrder: z.number().int().min(0).max(100000),
  approach: z.enum(PROJECT_APPROACHES).nullish(),
  complexity: z.enum(PROJECT_COMPLEXITIES).nullish(),
  publishedAt: z.coerce.date().nullish(),
  themeSlug: z.string().max(120).nullish(),
  links: z.array(linkSchema).max(50),
  sections: z.array(sectionSchema).max(100),
  story: storySchema.nullish(),
  seo: seoSchema.nullish(),
  internalNotes: z.string().max(5000).nullish(),
});

export const projectPatchSchema = projectWriteSchema.omit({ slug: true }).partial();

export const projectVisibilitySchema = z.object({
  visibility: z.enum(PROJECT_VISIBILITIES),
});

export const uploadSignatureSchema = z.object({
  projectSlug: projectSlugSchema.optional(),
});

export const mediaDeleteSchema = z.object({
  publicId: z
    .string()
    .regex(/^pu\/[A-Za-z0-9/_-]{1,190}$/, 'Expected a Project Universe media public ID')
    .max(200),
  projectSlug: projectSlugSchema.optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12).max(200),
});

export const adminProjectsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(100),
  q: z.string().trim().min(1).max(120).optional(),
  publication: z.enum(PROJECT_PUBLICATION_STATES).optional(),
  visibility: z.enum(PROJECT_VISIBILITIES).optional(),
});

export const questionKeySchema = projectSlugSchema;

export const questionKeyParamsSchema = z.object({ key: questionKeySchema });

export const answerParamsSchema = z.object({
  slug: projectSlugSchema,
  templateKey: questionKeySchema,
});

const questionTemplateFieldsSchema = z.object({
  key: questionKeySchema,
  label: z.string().trim().min(1).max(120),
  prompt: z.string().trim().min(1).max(2000),
  inputType: z.enum(QUESTION_INPUT_TYPES),
  options: z.array(z.string().trim().min(1).max(120)).max(50),
  required: z.boolean(),
  status: z.enum(QUESTION_TEMPLATE_STATUSES),
});

export const questionTemplateWriteSchema = questionTemplateFieldsSchema.superRefine(
  (value, ctx) => {
    if (value.inputType === 'select' && value.options.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'Select questions require at least one option',
      });
    }
  },
);

export const questionTemplatePatchSchema = questionTemplateFieldsSchema
  .omit({ key: true })
  .partial();

export const questionTemplatesQuerySchema = z.object({
  status: z.enum(QUESTION_TEMPLATE_STATUSES).optional(),
});

export const projectAnswerSchema = z.object({
  value: z.string().max(5000),
});

const hexColorSchema = z
  .string()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, 'Expected a hex color');

const themeColorsSchema = z.object({
  background: hexColorSchema,
  surface: hexColorSchema,
  raised: hexColorSchema,
  primary: hexColorSchema,
  accent: hexColorSchema,
  foreground: hexColorSchema,
  muted: hexColorSchema,
  border: hexColorSchema,
});

const themeWorldSkySchema = z.object({
  top: hexColorSchema.optional(),
  bottom: hexColorSchema.optional(),
});

const themeWorldFogSchema = z.object({
  color: hexColorSchema.optional(),
  density: z.number().min(0).max(1).optional(),
});

const themeWorldLightingSchema = z.object({
  ambient: hexColorSchema.optional(),
  key: hexColorSchema.optional(),
  intensity: z.number().min(0).max(5).optional(),
});

const themeWorldTerrainSchema = z.object({
  base: hexColorSchema.optional(),
  accent: hexColorSchema.optional(),
  emissive: hexColorSchema.optional(),
});

const themeWorldStructuresSchema = z.object({
  primary: hexColorSchema.optional(),
  emissive: hexColorSchema.optional(),
  accent: hexColorSchema.optional(),
});

const themeWorldEffectsSchema = z.object({
  particles: z.boolean().optional(),
  energyStreams: z.boolean().optional(),
  stars: z.boolean().optional(),
  intensity: z.number().min(0).max(2).optional(),
});

const themeWorldInterfaceSchema = z.object({
  panel: hexColorSchema.optional(),
  accent: hexColorSchema.optional(),
});

const themeWorldGuideSchema = z.object({
  core: hexColorSchema.optional(),
  hologram: hexColorSchema.optional(),
  enabled: z.boolean().optional(),
});

const themeWorldSchema = z.object({
  environment: z.string().trim().min(1).max(60).optional(),
  sky: themeWorldSkySchema.optional(),
  fog: themeWorldFogSchema.optional(),
  lighting: themeWorldLightingSchema.optional(),
  terrain: themeWorldTerrainSchema.optional(),
  structures: themeWorldStructuresSchema.optional(),
  effects: themeWorldEffectsSchema.optional(),
  interface: themeWorldInterfaceSchema.optional(),
  guide: themeWorldGuideSchema.optional(),
});

const themeTokensSchema = z.object({
  colors: themeColorsSchema,
  typography: z
    .object({
      displayFont: z.string().trim().min(1).max(120).optional(),
      bodyFont: z.string().trim().min(1).max(120).optional(),
      monoFont: z.string().trim().min(1).max(120).optional(),
    })
    .optional(),
  motion: z
    .object({
      smoothScroll: z.boolean().optional(),
    })
    .optional(),
  world: themeWorldSchema.optional(),
});

export const themeWriteSchema = z.object({
  slug: projectSlugSchema,
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).nullish(),
  tokens: themeTokensSchema,
});

export const themePatchSchema = themeWriteSchema.omit({ slug: true }).partial();

export const themeSlugParamsSchema = z.object({ slug: projectSlugSchema });
