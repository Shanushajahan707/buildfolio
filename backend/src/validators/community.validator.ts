import { z } from 'zod';
import {
  CONTENT_TYPES,
  DISCUSSION_CATEGORIES,
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  MODERATION_STATUSES,
  REPORT_REASONS,
  REPORT_STATUSES,
} from '../entities/community.entity.js';
import { projectSlugSchema } from './public.validator.js';

const communityIdSchema = z.string().min(1).max(64);

export const communityIdParamsSchema = z.object({ id: communityIdSchema });

const authorNameSchema = z.string().trim().min(1).max(60).optional();
const authorEmailSchema = z.email().max(200).optional();

export const communityPageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const publicFeedbackQuerySchema = communityPageQuerySchema.extend({
  category: z.enum(FEEDBACK_CATEGORIES).optional(),
  status: z.enum(FEEDBACK_STATUSES).optional(),
});

export const publicDiscussionQuerySchema = communityPageQuerySchema;

export const feedbackCreateSchema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES),
  title: z.string().trim().min(3).max(140),
  content: z.string().trim().min(10).max(5000),
  authorName: authorNameSchema,
  email: authorEmailSchema,
});

export const feedbackUpdateSchema = z
  .object({
    title: z.string().trim().min(3).max(140),
    content: z.string().trim().min(10).max(5000),
    authorName: authorNameSchema,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const discussionCreateSchema = z.object({
  category: z.enum(DISCUSSION_CATEGORIES),
  title: z.string().trim().min(3).max(140),
  content: z.string().trim().min(10).max(5000),
  authorName: authorNameSchema,
  email: authorEmailSchema,
});

export const discussionUpdateSchema = z
  .object({
    title: z.string().trim().min(3).max(140),
    content: z.string().trim().min(10).max(5000),
    authorName: authorNameSchema,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const replyCreateSchema = z.object({
  content: z.string().trim().min(2).max(3000),
  authorName: authorNameSchema,
  email: authorEmailSchema,
});

export const replyUpdateSchema = z
  .object({
    content: z.string().trim().min(2).max(3000),
    authorName: authorNameSchema,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const reportCreateSchema = z.object({
  contentType: z.enum(CONTENT_TYPES),
  contentId: communityIdSchema,
  reason: z.enum(REPORT_REASONS),
  description: z.string().trim().min(3).max(1000).optional(),
});

export const adminFeedbackQuerySchema = communityPageQuerySchema.extend({
  projectSlug: projectSlugSchema.optional(),
  category: z.enum(FEEDBACK_CATEGORIES).optional(),
  status: z.enum(FEEDBACK_STATUSES).optional(),
  moderation: z.enum(MODERATION_STATUSES).optional(),
  q: z.string().trim().min(1).max(120).optional(),
});

export const adminDiscussionQuerySchema = communityPageQuerySchema.extend({
  projectSlug: projectSlugSchema.optional(),
  category: z.enum(DISCUSSION_CATEGORIES).optional(),
  moderation: z.enum(MODERATION_STATUSES).optional(),
  q: z.string().trim().min(1).max(120).optional(),
});

export const adminReportQuerySchema = communityPageQuerySchema.extend({
  status: z.enum(REPORT_STATUSES).optional(),
  contentType: z.enum(CONTENT_TYPES).optional(),
});

export const feedbackAdminPatchSchema = z
  .object({
    title: z.string().trim().min(3).max(140).optional(),
    content: z.string().trim().min(10).max(5000).optional(),
    status: z.enum(FEEDBACK_STATUSES).optional(),
    moderation: z.enum(MODERATION_STATUSES).optional(),
    adminResponse: z.string().trim().min(1).max(5000).nullable().optional(),
    pinned: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const discussionAdminPatchSchema = z
  .object({
    title: z.string().trim().min(3).max(140).optional(),
    content: z.string().trim().min(10).max(5000).optional(),
    moderation: z.enum(MODERATION_STATUSES).optional(),
    pinned: z.boolean().optional(),
    locked: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const replyAdminPatchSchema = z
  .object({
    content: z.string().trim().min(2).max(3000).optional(),
    moderation: z.enum(MODERATION_STATUSES).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const reportAdminPatchSchema = z
  .object({
    status: z.enum(REPORT_STATUSES).optional(),
    reason: z.enum(REPORT_REASONS).optional(),
    description: z.string().trim().min(3).max(1000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const adminReplySchema = z.object({
  content: z.string().trim().min(2).max(3000),
});

export type FeedbackCreateInput = z.infer<typeof feedbackCreateSchema>;
export type FeedbackUpdateInput = z.infer<typeof feedbackUpdateSchema>;
export type DiscussionCreateInput = z.infer<typeof discussionCreateSchema>;
export type DiscussionUpdateInput = z.infer<typeof discussionUpdateSchema>;
export type ReplyCreateInput = z.infer<typeof replyCreateSchema>;
export type ReplyUpdateInput = z.infer<typeof replyUpdateSchema>;
export type ReportCreateInput = z.infer<typeof reportCreateSchema>;
export type AdminFeedbackQueryInput = z.infer<typeof adminFeedbackQuerySchema>;
export type AdminDiscussionQueryInput = z.infer<typeof adminDiscussionQuerySchema>;
export type AdminReportQueryInput = z.infer<typeof adminReportQuerySchema>;
export type FeedbackAdminPatchInput = z.infer<typeof feedbackAdminPatchSchema>;
export type DiscussionAdminPatchInput = z.infer<typeof discussionAdminPatchSchema>;
export type ReplyAdminPatchInput = z.infer<typeof replyAdminPatchSchema>;
export type ReportAdminPatchInput = z.infer<typeof reportAdminPatchSchema>;
