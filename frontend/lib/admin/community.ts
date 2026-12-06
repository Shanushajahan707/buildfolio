import { adminRequest } from "@/lib/admin/client";
import type {
  AdminDiscussion,
  AdminDiscussionDetail,
  AdminFeedback,
  AdminReply,
  AdminReport,
  CommunityOverview,
  ContentType,
  DiscussionCategory,
  FeedbackCategory,
  FeedbackStatus,
  ModerationStatus,
  PagedAdmin,
  ReportReason,
  ReportStatus,
} from "@/types/community";

export interface CommunityFeedbackQuery {
  projectSlug?: string;
  category?: FeedbackCategory;
  status?: FeedbackStatus;
  moderation?: ModerationStatus;
  q?: string;
  page?: number;
  limit?: number;
}

export interface CommunityDiscussionQuery {
  projectSlug?: string;
  category?: DiscussionCategory;
  moderation?: ModerationStatus;
  q?: string;
  page?: number;
  limit?: number;
}

export interface CommunityReportQuery {
  status?: ReportStatus;
  contentType?: ContentType;
  page?: number;
  limit?: number;
}

function queryString(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export function getCommunityOverview(): Promise<CommunityOverview> {
  return adminRequest<CommunityOverview>("/community/overview");
}

export function listAuditEntries(): Promise<{ items: CommunityOverview["recentActivity"] }> {
  return adminRequest("/community/audit");
}

export function listCommunityFeedback(
  query: CommunityFeedbackQuery = {},
): Promise<PagedAdmin<AdminFeedback>> {
  return adminRequest(
    `/community/feedback${queryString({
      projectSlug: query.projectSlug,
      category: query.category,
      status: query.status,
      moderation: query.moderation,
      q: query.q,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    })}`,
  );
}

export function getCommunityFeedback(id: string): Promise<AdminFeedback> {
  return adminRequest(`/community/feedback/${encodeURIComponent(id)}`);
}

export interface FeedbackAdminPatch {
  title?: string;
  content?: string;
  status?: FeedbackStatus;
  moderation?: ModerationStatus;
  adminResponse?: string | null;
  pinned?: boolean;
}

export function updateCommunityFeedback(
  id: string,
  patch: FeedbackAdminPatch,
): Promise<AdminFeedback> {
  return adminRequest(`/community/feedback/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteCommunityFeedback(id: string): Promise<void> {
  return adminRequest(`/community/feedback/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function listCommunityDiscussions(
  query: CommunityDiscussionQuery = {},
): Promise<PagedAdmin<AdminDiscussion>> {
  return adminRequest(
    `/community/discussions${queryString({
      projectSlug: query.projectSlug,
      category: query.category,
      moderation: query.moderation,
      q: query.q,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    })}`,
  );
}

export function getCommunityDiscussion(id: string): Promise<AdminDiscussionDetail> {
  return adminRequest(`/community/discussions/${encodeURIComponent(id)}`);
}

export interface DiscussionAdminPatch {
  title?: string;
  content?: string;
  moderation?: ModerationStatus;
  pinned?: boolean;
  locked?: boolean;
}

export function updateCommunityDiscussion(
  id: string,
  patch: DiscussionAdminPatch,
): Promise<AdminDiscussion> {
  return adminRequest(`/community/discussions/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteCommunityDiscussion(id: string): Promise<void> {
  return adminRequest(`/community/discussions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function createDiscussionReply(
  discussionId: string,
  content: string,
): Promise<AdminReply> {
  return adminRequest(
    `/community/discussions/${encodeURIComponent(discussionId)}/replies`,
    { method: "POST", body: JSON.stringify({ content }) },
  );
}

export interface ReplyAdminPatch {
  content?: string;
  moderation?: ModerationStatus;
}

export function updateCommunityReply(
  id: string,
  patch: ReplyAdminPatch,
): Promise<AdminReply> {
  return adminRequest(`/community/replies/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteCommunityReply(id: string): Promise<void> {
  return adminRequest(`/community/replies/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function listCommunityReports(
  query: CommunityReportQuery = {},
): Promise<PagedAdmin<AdminReport>> {
  return adminRequest(
    `/community/reports${queryString({
      status: query.status,
      contentType: query.contentType,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    })}`,
  );
}

export interface ReportAdminPatch {
  status?: ReportStatus;
  reason?: ReportReason;
  description?: string | null;
}

export function updateCommunityReport(
  id: string,
  patch: ReportAdminPatch,
): Promise<AdminReport> {
  return adminRequest(`/community/reports/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}
