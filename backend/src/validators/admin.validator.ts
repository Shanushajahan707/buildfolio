import { z } from 'zod';
import {
  PROJECT_CATEGORIES,
  PROJECT_LINK_KINDS,
  PROJECT_PUBLICATION_STATES,
  PROJECT_SECTION_TYPES,
  PROJECT_STATUSES,
  PROJECT_VISIBILITIES,
  TECHNOLOGY_CATEGORIES,
} from '../entities/project.entity.js';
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

const galleryItemSchema = z.object({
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
  publishedAt: z.coerce.date().nullish(),
  themeSlug: z.string().max(120).nullish(),
  links: z.array(linkSchema).max(50),
  sections: z.array(sectionSchema).max(100),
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
});

export const themeWriteSchema = z.object({
  slug: projectSlugSchema,
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).nullish(),
  tokens: themeTokensSchema,
});

export const themePatchSchema = themeWriteSchema.omit({ slug: true }).partial();

export const themeSlugParamsSchema = z.object({ slug: projectSlugSchema });
