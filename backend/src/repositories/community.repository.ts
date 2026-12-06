import type {
  AuditAction,
  CommunityAuditEntry,
  ContentReport,
  ContentType,
  DiscussionCategory,
  DiscussionReply,
  FeedbackCategory,
  FeedbackStatus,
  ModerationStatus,
  ProjectAppreciation,
  ProjectDiscussion,
  ProjectFeedback,
  ReportReason,
  ReportStatus,
  VoteTargetType,
} from '../entities/community.entity.js';

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
}

export interface PublicFeedbackQuery {
  category?: FeedbackCategory | undefined;
  status?: FeedbackStatus | undefined;
  page: number;
  limit: number;
}

export interface AdminFeedbackQuery {
  projectSlug?: string | undefined;
  category?: FeedbackCategory | undefined;
  status?: FeedbackStatus | undefined;
  moderation?: ModerationStatus | undefined;
  q?: string | undefined;
  page: number;
  limit: number;
}

export interface AdminDiscussionQuery {
  projectSlug?: string | undefined;
  category?: DiscussionCategory | undefined;
  moderation?: ModerationStatus | undefined;
  q?: string | undefined;
  page: number;
  limit: number;
}

export interface AdminReportQuery {
  status?: ReportStatus | undefined;
  contentType?: ContentType | undefined;
  page: number;
  limit: number;
}

export interface FeedbackWrite {
  projectId: string;
  projectSlug: string;
  category: FeedbackCategory;
  title: string;
  titleKey: string;
  content: string;
  author: ProjectFeedback['author'];
}

export type FeedbackPatch = Partial<
  Pick<
    ProjectFeedback,
    | 'title'
    | 'titleKey'
    | 'content'
    | 'status'
    | 'moderation'
    | 'adminResponse'
    | 'adminResponseAt'
    | 'voteCount'
    | 'pinned'
  >
> & {
  authorName?: string | undefined;
  authorEmail?: string | null | undefined;
};

export interface DiscussionWrite {
  projectId: string;
  projectSlug: string;
  category: DiscussionCategory;
  title: string;
  titleKey: string;
  content: string;
  author: ProjectDiscussion['author'];
}

export type DiscussionPatch = Partial<
  Pick<
    ProjectDiscussion,
    'title' | 'titleKey' | 'content' | 'moderation' | 'pinned' | 'locked' | 'replyCount'
  >
> & {
  authorName?: string | undefined;
  authorEmail?: string | null | undefined;
};

export interface ReplyWrite {
  discussionId: string;
  projectSlug: string;
  content: string;
  author: DiscussionReply['author'];
  isAdminReply?: boolean;
}

export type ReplyPatch = Partial<
  Pick<DiscussionReply, 'content' | 'moderation'>
> & {
  authorName?: string | undefined;
};

export interface ReportWrite {
  contentType: ContentType;
  contentId: string;
  projectSlug: string | null;
  reason: ReportReason;
  description: string | null;
  reporterKey: string;
}

export type ReportPatch = Partial<Pick<ContentReport, 'status' | 'reason' | 'description'>>;

export interface AuditWrite {
  action: AuditAction;
  actor: string;
  contentType: ContentType | null;
  contentId: string | null;
  projectSlug: string | null;
  detail: string | null;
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
  recentActivity: CommunityAuditEntry[];
}

export interface CommunityRepository {
  // Feedback
  createFeedback(write: FeedbackWrite): Promise<ProjectFeedback>;
  findFeedbackById(id: string): Promise<ProjectFeedback | null>;
  listApprovedFeedback(
    projectSlug: string,
    query: PublicFeedbackQuery,
  ): Promise<PagedResult<ProjectFeedback>>;
  listFeedbackAdmin(query: AdminFeedbackQuery): Promise<PagedResult<ProjectFeedback>>;
  findDuplicateFeedback(
    projectSlug: string,
    authorKey: string,
    titleKey: string,
  ): Promise<ProjectFeedback | null>;
  updateFeedback(id: string, patch: FeedbackPatch): Promise<ProjectFeedback | null>;
  deleteFeedback(id: string): Promise<boolean>;
  countFeedbackByProject(projectSlug: string): Promise<number>;

  // Discussions
  createDiscussion(write: DiscussionWrite): Promise<ProjectDiscussion>;
  findDiscussionById(id: string): Promise<ProjectDiscussion | null>;
  listApprovedDiscussions(
    projectSlug: string,
    page: number,
    limit: number,
  ): Promise<PagedResult<ProjectDiscussion>>;
  listDiscussionsAdmin(query: AdminDiscussionQuery): Promise<PagedResult<ProjectDiscussion>>;
  findDuplicateDiscussion(
    projectSlug: string,
    authorKey: string,
    titleKey: string,
  ): Promise<ProjectDiscussion | null>;
  updateDiscussion(id: string, patch: DiscussionPatch): Promise<ProjectDiscussion | null>;
  deleteDiscussion(id: string): Promise<boolean>;

  // Replies
  createReply(write: ReplyWrite): Promise<DiscussionReply>;
  findReplyById(id: string): Promise<DiscussionReply | null>;
  listApprovedReplies(discussionId: string): Promise<DiscussionReply[]>;
  listRepliesForDiscussion(discussionId: string): Promise<DiscussionReply[]>;
  updateReply(id: string, patch: ReplyPatch): Promise<DiscussionReply | null>;
  deleteReply(id: string): Promise<boolean>;

  // Appreciation
  addAppreciation(
    projectId: string,
    projectSlug: string,
    identityKey: string,
  ): Promise<ProjectAppreciation | null>;
  removeAppreciation(projectId: string, identityKey: string): Promise<boolean>;
  hasAppreciation(projectId: string, identityKey: string): Promise<boolean>;
  countAppreciations(projectId: string): Promise<number>;

  // Votes
  addVote(
    targetType: VoteTargetType,
    targetId: string,
    identityKey: string,
  ): Promise<boolean>;
  removeVote(targetType: VoteTargetType, targetId: string, identityKey: string): Promise<boolean>;
  hasVote(targetType: VoteTargetType, targetId: string, identityKey: string): Promise<boolean>;

  // Reports
  createReport(write: ReportWrite): Promise<ContentReport>;
  findOpenReport(
    contentType: ContentType,
    contentId: string,
    reporterKey: string,
  ): Promise<ContentReport | null>;
  findReportById(id: string): Promise<ContentReport | null>;
  listReports(query: AdminReportQuery): Promise<PagedResult<ContentReport>>;
  updateReport(id: string, patch: ReportPatch): Promise<ContentReport | null>;

  // Audit + overview
  recordAudit(entry: AuditWrite): Promise<void>;
  listAuditEntries(limit: number): Promise<CommunityAuditEntry[]>;
  getOverview(): Promise<CommunityOverview>;
}
