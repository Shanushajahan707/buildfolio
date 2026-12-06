import type {
  ContentType,
  FeedbackCategory,
  FeedbackStatus,
  PublicAppreciation,
  PublicDiscussionDetail,
  PublicDiscussionList,
  PublicFeedbackList,
  PublicReply,
  ReportReason,
} from "@/types/community";
import { trackEvent } from "@/lib/analytics";

const API_PROXY = "/api-proxy/public";
const REQUEST_TIMEOUT_MS = 10000;

export class CommunityApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "CommunityApiError";
    this.status = status;
    this.code = code;
  }
}

async function communityRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API_PROXY}${path}`, {
    credentials: "include",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    ...init,
    headers,
  });
  if (!response.ok) {
    let code = "UNKNOWN_ERROR";
    let message = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
      code = body.error?.code ?? code;
      message = body.error?.message ?? message;
    } catch {
      // Keep defaults.
    }
    throw new CommunityApiError(response.status, code, message);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

function track(eventType: Parameters<typeof trackEvent>[0]["eventType"], projectSlug: string, metadata?: Record<string, string | number | boolean>) {
  trackEvent({ eventType, projectSlug, metadata });
}

export interface FeedbackListQuery {
  category?: FeedbackCategory;
  status?: FeedbackStatus;
  page?: number;
  limit?: number;
}

export function getProjectFeedback(
  slug: string,
  query: FeedbackListQuery = {},
): Promise<PublicFeedbackList> {
  const params = new URLSearchParams();
  if (query.category) params.set("category", query.category);
  if (query.status) params.set("status", query.status);
  params.set("page", String(query.page ?? 1));
  params.set("limit", String(query.limit ?? 10));
  return communityRequest<PublicFeedbackList>(
    `/projects/${encodeURIComponent(slug)}/feedback?${params.toString()}`,
  );
}

export interface FeedbackSubmission {
  category: FeedbackCategory;
  title: string;
  content: string;
  authorName?: string;
  email?: string;
}

export async function submitFeedback(
  slug: string,
  input: FeedbackSubmission,
): Promise<{ id: string; moderation: string }> {
  const result = await communityRequest<{ id: string; moderation: string }>(
    `/projects/${encodeURIComponent(slug)}/feedback`,
    { method: "POST", body: JSON.stringify(input) },
  );
  track("feedback_submitted", slug, { category: input.category });
  return result;
}

export function getProjectDiscussions(
  slug: string,
  page = 1,
  limit = 10,
): Promise<PublicDiscussionList> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  return communityRequest<PublicDiscussionList>(
    `/projects/${encodeURIComponent(slug)}/discussions?${params.toString()}`,
  );
}

export function getDiscussion(id: string): Promise<PublicDiscussionDetail> {
  return communityRequest<PublicDiscussionDetail>(
    `/discussions/${encodeURIComponent(id)}`,
  );
}

export interface DiscussionSubmission {
  category: string;
  title: string;
  content: string;
  authorName?: string;
  email?: string;
}

export async function submitDiscussion(
  slug: string,
  input: DiscussionSubmission,
): Promise<{ id: string; moderation: string }> {
  const result = await communityRequest<{ id: string; moderation: string }>(
    `/projects/${encodeURIComponent(slug)}/discussions`,
    { method: "POST", body: JSON.stringify(input) },
  );
  track("discussion_started", slug, { category: input.category });
  return result;
}

export async function submitReply(
  discussionId: string,
  projectSlug: string,
  input: { content: string; authorName?: string; email?: string },
): Promise<{ id: string; moderation: string }> {
  const result = await communityRequest<{ id: string; moderation: string }>(
    `/discussions/${encodeURIComponent(discussionId)}/replies`,
    { method: "POST", body: JSON.stringify(input) },
  );
  track("discussion_reply_submitted", projectSlug);
  return result;
}

export function updateFeedback(
  id: string,
  patch: { title?: string; content?: string; authorName?: string },
): Promise<{ id: string; moderation: string }> {
  return communityRequest(`/feedback/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteFeedback(id: string): Promise<void> {
  return communityRequest(`/feedback/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function updateDiscussion(
  id: string,
  patch: { title?: string; content?: string; authorName?: string },
): Promise<{ id: string; moderation: string }> {
  return communityRequest(`/discussions/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteDiscussion(id: string): Promise<void> {
  return communityRequest(`/discussions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function updateReply(
  id: string,
  patch: { content?: string; authorName?: string },
): Promise<{ id: string; moderation: string }> {
  return communityRequest(`/replies/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteReply(id: string): Promise<void> {
  return communityRequest(`/replies/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function getAppreciation(slug: string): Promise<PublicAppreciation> {
  return communityRequest<PublicAppreciation>(
    `/projects/${encodeURIComponent(slug)}/appreciation`,
  );
}

export async function toggleAppreciation(
  slug: string,
): Promise<PublicAppreciation> {
  const result = await communityRequest<PublicAppreciation>(
    `/projects/${encodeURIComponent(slug)}/appreciate`,
    { method: "POST", body: JSON.stringify({}) },
  );
  if (result.appreciated) {
    track("project_appreciated", slug);
  }
  return result;
}

export async function toggleFeedbackVote(
  feedbackId: string,
  projectSlug: string,
): Promise<{ voteCount: number; viewerVoted: boolean }> {
  const result = await communityRequest<{ voteCount: number; viewerVoted: boolean }>(
    `/feedback/${encodeURIComponent(feedbackId)}/vote`,
    { method: "POST", body: JSON.stringify({}) },
  );
  if (result.viewerVoted) {
    track("suggestion_voted", projectSlug);
  }
  return result;
}

export async function submitReport(input: {
  contentType: ContentType;
  contentId: string;
  reason: ReportReason;
  description?: string;
  projectSlug?: string;
}): Promise<{ id: string; duplicate: boolean }> {
  const result = await communityRequest<{ id: string; duplicate: boolean }>(
    "/community/reports",
    { method: "POST", body: JSON.stringify(input) },
  );
  if (input.projectSlug) {
    track("content_reported", input.projectSlug, { context: input.contentType });
  }
  return result;
}

export type { PublicReply };
