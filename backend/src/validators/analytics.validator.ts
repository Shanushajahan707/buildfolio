import { z } from 'zod';
import { ANALYTICS_EVENT_TYPES } from '../entities/analytics.entity.js';
import { projectSlugSchema } from './public.validator.js';

export const analyticsEventTypeSchema = z.enum(ANALYTICS_EVENT_TYPES);

const metadataValueSchema = z.union([z.string().max(200), z.number(), z.boolean()]);

export const analyticsMetadataSchema = z
  .record(z.string().max(40), metadataValueSchema)
  .refine((value) => Object.keys(value).length <= 12, {
    message: 'Too many metadata keys',
  })
  .optional();

export const analyticsIngestEventSchema = z.object({
  eventType: analyticsEventTypeSchema,
  projectSlug: projectSlugSchema.optional(),
  pagePath: z
    .string()
    .min(1)
    .max(300)
    .regex(/^\//, 'pagePath must be a site-relative path')
    .refine((value) => !value.includes('://'), 'pagePath must not be a URL'),
  metadata: analyticsMetadataSchema,
});

export const analyticsIngestSchema = z.object({
  sessionId: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{8,80}$/)
    .optional(),
  referrerDomain: z
    .string()
    .regex(/^[a-zA-Z0-9.-]{1,120}$/)
    .optional(),
  events: z.array(analyticsIngestEventSchema).min(1).max(20),
});

export type AnalyticsIngestEvent = z.infer<typeof analyticsIngestEventSchema>;
export type AnalyticsIngestPayload = z.infer<typeof analyticsIngestSchema>;

const isoDateSchema = z
  .string()
  .min(8)
  .max(40)
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid date');

export const analyticsRangeQuerySchema = z
  .object({
    range: z.enum(['today', '7d', '30d', '90d', 'all', 'custom']).optional(),
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
    project: projectSlugSchema.optional(),
    eventType: analyticsEventTypeSchema.optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
  })
  .superRefine((value, ctx) => {
    if (value.range === 'custom' || (!value.range && (value.from || value.to))) {
      if (!value.from || !value.to) {
        ctx.addIssue({
          code: 'custom',
          path: ['from'],
          message: 'from and to are required for custom ranges',
        });
      }
    }
  });

export type AnalyticsRangeQueryInput = z.infer<typeof analyticsRangeQuerySchema>;
