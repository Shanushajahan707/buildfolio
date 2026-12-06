export const FEEDBACK_CATEGORIES = [
  "general",
  "feature-suggestion",
  "bug-report",
  "ui-ux",
  "performance",
  "technical-question",
  "other",
] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_STATUSES = [
  "pending",
  "under-review",
  "planned",
  "in-progress",
  "resolved",
  "declined",
  "closed",
] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export const MODERATION_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "hidden",
] as const;
export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

export const DISCUSSION_CATEGORIES = [
  "general",
  "technical-question",
  "implementation",
  "suggestion",
  "showcase",
  "other",
] as const;
export type DiscussionCategory = (typeof DISCUSSION_CATEGORIES)[number];

export const REPORT_REASONS = [
  "spam",
  "abuse",
  "off-topic",
  "misinformation",
  "other",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const CONTENT_TYPES = ["feedback", "discussion", "reply"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const REPORT_STATUSES = [
  "open",
  "reviewed",
  "resolved",
  "dismissed",
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export interface PublicFeedback {
  id: string;
  projectSlug: string;
  category: FeedbackCategory;
  title: string;
  content: string;
  authorName: string;
  status: FeedbackStatus;
  adminResponse: string | null;
  adminResponseAt: string | null;
  voteCount: number;
  viewerVoted: boolean;
  canVote: boolean;
  pinned: boolean;
  viewerIsAuthor: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicFeedbackList {
  items: PublicFeedback[];
  total: number;
  page: number;
  totalPages: number;
}

export interface PublicDiscussion {
  id: string;
  projectSlug: string;
  category: DiscussionCategory;
  title: string;
  content: string;
  authorName: string;
  pinned: boolean;
  locked: boolean;
  replyCount: number;
  viewerIsAuthor: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicDiscussionList {
  items: PublicDiscussion[];
  total: number;
  page: number;
  totalPages: number;
}

export interface PublicReply {
  id: string;
  discussionId: string;
  content: string;
  authorName: string;
  isAdminReply: boolean;
  viewerIsAuthor: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicDiscussionDetail extends PublicDiscussion {
  replies: PublicReply[];
}

export interface PublicAppreciation {
  count: number;
  appreciated: boolean;
}

// ---------- Admin DTOs ----------

export interface AdminAuthor {
  name: string;
  email: string | null;
  userId: string | null;
}

export interface AdminFeedback {
  id: string;
  projectId: string;
  projectSlug: string;
  category: FeedbackCategory;
  title: string;
  titleKey: string;
  content: string;
  author: AdminAuthor;
  status: FeedbackStatus;
  moderation: ModerationStatus;
  adminResponse: string | null;
  adminResponseAt: string | null;
  voteCount: number;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDiscussion {
  id: string;
  projectId: string;
  projectSlug: string;
  category: DiscussionCategory;
  title: string;
  titleKey: string;
  content: string;
  author: AdminAuthor;
  moderation: ModerationStatus;
  pinned: boolean;
  locked: boolean;
  replyCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminReply {
  id: string;
  discussionId: string;
  projectSlug: string;
  content: string;
  author: AdminAuthor;
  moderation: ModerationStatus;
  isAdminReply: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminReport {
  id: string;
  contentType: ContentType;
  contentId: string;
  projectSlug: string | null;
  reason: ReportReason;
  description: string | null;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDiscussionDetail extends AdminDiscussion {
  replies: AdminReply[];
}

export interface CommunityOverview {
  feedbackTotal: number;
  feedbackPending: number;
  discussionsTotal: number;
  discussionsPending: number;
  suggestionsApproved: number;
  resolvedFeedback: number;
  openReports: number;
  appreciationsTotal: number;
  recentActivity: {
    id: string;
    action: string;
    actor: string;
    contentType: ContentType | null;
    contentId: string | null;
    projectSlug: string | null;
    detail: string | null;
    createdAt: string;
  }[];
}

export interface PagedAdmin<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}
