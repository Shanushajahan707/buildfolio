import { z } from 'zod';
import {
  API_METHODS,
  API_PARAMETER_TYPES,
  DOC_PAGE_STATUSES,
  DOC_VISIBILITIES,
} from '../entities/documentation.entity.js';
import type { JsonValue } from '../entities/documentation.entity.js';
import { CALLOUT_TONES } from '../entities/story.entity.js';
import { galleryItemSchema } from './admin.validator.js';

const docIdSchema = z.string().trim().min(1).max(80);

export const docPageSlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(120);

export const docPageParamsSchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(120),
  pageSlug: docPageSlugSchema,
});

export const docsSearchQuerySchema = z.object({
  q: z.string().trim().min(1).max(120),
});

const MAX_JSON_LENGTH = 50000;

const jsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.string().max(20000),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(jsonValueSchema).max(200),
    z.record(z.string().max(200), jsonValueSchema),
  ]),
);

const boundedJsonSchema = jsonValueSchema.superRefine((value, ctx) => {
  try {
    const serialized = JSON.stringify(value);
    if (serialized && serialized.length > MAX_JSON_LENGTH) {
      ctx.addIssue({
        code: 'custom',
        message: `JSON value exceeds ${MAX_JSON_LENGTH} characters`,
      });
    }
  } catch {
    ctx.addIssue({ code: 'custom', message: 'Value must be JSON-serializable' });
  }
});

const docBlockBase = {
  id: docIdSchema,
  title: z.string().max(200).optional(),
};

const docTableSchema = z.object({
  headers: z.array(z.string().trim().min(1).max(200)).min(1).max(20),
  rows: z
    .array(z.array(z.string().max(2000)).max(20))
    .min(1)
    .max(200),
});

export const docBlockSchema = z.discriminatedUnion('type', [
  z.object({
    ...docBlockBase,
    type: z.literal('heading'),
    text: z.string().min(1).max(300),
    level: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
  }),
  z.object({
    ...docBlockBase,
    type: z.literal('paragraph'),
    text: z.string().min(1).max(50000),
  }),
  z.object({
    ...docBlockBase,
    type: z.literal('code'),
    code: z.string().min(1).max(50000),
    language: z.string().max(60).optional(),
    caption: z.string().max(500).optional(),
  }),
  z.object({ ...docBlockBase, type: z.literal('image'), image: galleryItemSchema }),
  z.object({
    ...docBlockBase,
    type: z.literal('gallery'),
    images: z.array(galleryItemSchema).min(1).max(30),
  }),
  z.object({
    ...docBlockBase,
    type: z.literal('callout'),
    text: z.string().min(1).max(10000),
    tone: z.enum(CALLOUT_TONES).optional(),
  }),
  z.object({
    ...docBlockBase,
    type: z.literal('list'),
    ordered: z.boolean().optional(),
    items: z.array(z.string().trim().min(1).max(2000)).min(1).max(200),
  }),
  z.object({ ...docBlockBase, type: z.literal('table'), table: docTableSchema }),
  z.object({
    ...docBlockBase,
    type: z.literal('quote'),
    text: z.string().min(1).max(10000),
    author: z.string().max(200).optional(),
    source: z.string().max(300).optional(),
  }),
  z.object({
    ...docBlockBase,
    type: z.literal('link'),
    label: z.string().trim().min(1).max(200),
    url: z.string().url().max(2000),
    description: z.string().max(2000).optional(),
  }),
  z.object({ ...docBlockBase, type: z.literal('divider') }),
  z.object({
    ...docBlockBase,
    type: z.literal('endpoint-reference'),
    endpointId: docIdSchema,
  }),
  z.object({
    ...docBlockBase,
    type: z.literal('architecture-diagram'),
    diagramSlug: docPageSlugSchema,
  }),
]);

export const documentationPageSchema = z.object({
  id: docIdSchema,
  slug: docPageSlugSchema,
  title: z.string().trim().min(1).max(200),
  description: z.string().max(1000).optional(),
  order: z.number().int().min(0).max(100000).optional(),
  status: z.enum(DOC_PAGE_STATUSES),
  visibility: z.enum(DOC_VISIBILITIES),
  content: z.array(docBlockSchema).max(300),
});

export const documentationGroupSchema = z.object({
  id: docIdSchema,
  title: z.string().trim().min(1).max(200),
  description: z.string().max(1000).optional(),
  order: z.number().int().min(0).max(100000).optional(),
  pages: z.array(documentationPageSchema).max(200),
});

const httpUrlSchema = z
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

const apiEnvironmentSchema = z.object({
  id: docIdSchema,
  name: z.string().trim().min(1).max(120),
  baseUrl: httpUrlSchema,
  description: z.string().max(500).optional(),
  isDefault: z.boolean().optional(),
});

const apiParameterSchema = z.object({
  id: docIdSchema,
  name: z.string().trim().min(1).max(120),
  location: z.enum(['path', 'query', 'header']),
  description: z.string().max(500).optional(),
  required: z.boolean().optional(),
  type: z.enum(API_PARAMETER_TYPES).optional(),
  example: z.string().max(500).optional(),
});

const apiResponseSchema = z.object({
  status: z.number().int().min(100).max(599),
  description: z.string().max(500).optional(),
  body: boundedJsonSchema.optional(),
});

const apiEndpointSchema = z.object({
  id: docIdSchema,
  group: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  method: z.enum(API_METHODS),
  path: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .regex(/^\//, 'Path must start with /'),
  authenticationRequired: z.boolean(),
  deprecated: z.boolean(),
  tags: z.array(z.string().trim().min(1).max(60)).max(20),
  parameters: z.array(apiParameterSchema).max(100),
  requestBodyDescription: z.string().max(2000).optional(),
  exampleRequest: boundedJsonSchema.optional(),
  exampleResponse: boundedJsonSchema.optional(),
  responses: z.array(apiResponseSchema).max(30),
  executable: z.boolean(),
});

export const apiDocumentationSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(200).optional(),
  description: z.string().max(1000).optional(),
  baseUrl: httpUrlSchema.optional(),
  authentication: z.string().max(2000).optional(),
  securityNotes: z.string().max(2000).optional(),
  globalHeaders: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        value: z.string().max(500),
      }),
    )
    .max(30),
  environments: z.array(apiEnvironmentSchema).max(20),
  endpoints: z.array(apiEndpointSchema).max(200),
});

export const documentationSchema = z
  .object({
    enabled: z.boolean(),
    title: z.string().max(200).optional(),
    description: z.string().max(1000).optional(),
    introduction: z.string().max(20000).optional(),
    version: z.string().max(60).optional(),
    lastUpdated: z
      .string()
      .trim()
      .regex(
        /^\d{4}-\d{2}-\d{2}([T ].*)?$/,
        'Expected an ISO date or datetime',
      )
      .max(40)
      .nullish(),
    estimatedReadingTime: z.number().int().min(0).max(100000).optional(),
    visibility: z.enum(DOC_VISIBILITIES),
    groups: z.array(documentationGroupSchema).max(50),
    api: apiDocumentationSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.enabled) return;
    const slugs = new Set<string>();
    const pageIds = new Set<string>();
    const endpointIds = new Set<string>();
    if (value.api) {
      for (const endpoint of value.api.endpoints) {
        if (endpointIds.has(endpoint.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['api', 'endpoints'],
            message: `Duplicate API endpoint id "${endpoint.id}"`,
          });
        }
        endpointIds.add(endpoint.id);
      }
    }
    for (const [groupIndex, group] of value.groups.entries()) {
      for (const [pageIndex, page] of group.pages.entries()) {
        if (slugs.has(page.slug)) {
          ctx.addIssue({
            code: 'custom',
            path: ['groups', groupIndex, 'pages', pageIndex, 'slug'],
            message: `Duplicate documentation page slug "${page.slug}"`,
          });
        }
        slugs.add(page.slug);
        if (pageIds.has(page.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['groups', groupIndex, 'pages', pageIndex, 'id'],
            message: `Duplicate documentation page id "${page.id}"`,
          });
        }
        pageIds.add(page.id);
      }
    }
    if (value.api) {
      for (const [groupIndex, group] of value.groups.entries()) {
        for (const [pageIndex, page] of group.pages.entries()) {
          for (const [blockIndex, block] of page.content.entries()) {
            if (block.type !== 'endpoint-reference') continue;
            if (!endpointIds.has(block.endpointId)) {
              ctx.addIssue({
                code: 'custom',
                path: [
                  'groups',
                  groupIndex,
                  'pages',
                  pageIndex,
                  'content',
                  blockIndex,
                  'endpointId',
                ],
                message: `Unknown API endpoint "${block.endpointId}"`,
              });
            }
          }
        }
      }
    }
  });
