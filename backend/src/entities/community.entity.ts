export const FEEDBACK_CATEGORIES = [
  'general',
  'feature-suggestion',
  'bug-report',
  'ui-ux',
  'performance',
  'technical-question',
  'other',
] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const VOTABLE_FEEDBACK_CATEGORIES: readonly FeedbackCategory[] = [
  'feature-suggestion',
  'ui-ux',
  'performance',
];

export const FEEDBACK_STATUSES = [
  'pending',
  'under-review',
  'planned',
  'in-progress',
  'resolved',
  'declined',
  'closed',
] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export const MODERATION_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'hidden',
] as const;
export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

export const DISCUSSION_CATEGORIES = [
  'general',
  'technical-question',
  'implementation',
  'suggestion',
  'showcase',
  'other',
] as const;
export type DiscussionCategory = (typeof DISCUSSION_CATEGORIES)[number];

export const CONTENT_TYPES = ['feedback', 'discussion', 'reply'] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const REPORT_REASONS = [
  'spam',
  'abuse',
  'off-topic',
  'misinformation',
  'other',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_STATUSES = [
  'open',
  'reviewed',
  'resolved',
  'dismissed',
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const AUDIT_ACTIONS = [
  'feedback.created',
  'feedback.updated',
  'feedback.deleted',
  'discussion.created',
  'discussion.updated',
  'discussion.deleted',
  'reply.created',
  'reply.updated',
  'reply.deleted',
  'report.created',
  'report.updated',
  'content.hidden',
  'project.appreciated',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

interface CommunityAuthor {
  name: string;
  email: string | null;
  userId: string | null;
  /** HMAC-derived pseudonymous identity. Never exposed publicly. */
  key: string;
}

export interface ProjectFeedback {
  id: string;
  projectId: string;
  projectSlug: string;
  category: FeedbackCategory;
  title: string;
  /** Normalized lowercase title used for duplicate detection. */
  titleKey: string;
  content: string;
  author: CommunityAuthor;
  status: FeedbackStatus;
  moderation: ModerationStatus;
  adminResponse: string | null;
  adminResponseAt: Date | null;
  voteCount: number;
  pinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectDiscussion {
  id: string;
  projectId: string;
  projectSlug: string;
  category: DiscussionCategory;
  title: string;
  titleKey: string;
  content: string;
  author: CommunityAuthor;
  moderation: ModerationStatus;
  pinned: boolean;
  locked: boolean;
  replyCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface DiscussionReply {
  id: string;
  discussionId: string;
  projectSlug: string;
  content: string;
  author: CommunityAuthor;
  moderation: ModerationStatus;
  isAdminReply: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectAppreciation {
  id: string;
  projectId: string;
  projectSlug: string;
  identityKey: string;
  createdAt: Date;
}

export type VoteTargetType = 'feedback';

export interface CommunityVote {
  id: string;
  targetType: VoteTargetType;
  targetId: string;
  identityKey: string;
  createdAt: Date;
}

export interface ContentReport {
  id: string;
  contentType: ContentType;
  contentId: string;
  projectSlug: string | null;
  reason: ReportReason;
  description: string | null;
  reporterKey: string;
  status: ReportStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommunityAuditEntry {
  id: string;
  action: AuditAction;
  actor: string;
  contentType: ContentType | null;
  contentId: string | null;
  projectSlug: string | null;
  detail: string | null;
  createdAt: Date;
}
