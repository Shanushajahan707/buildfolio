import type {
  CommunityAuditEntry,
  ContentReport,
  DiscussionReply,
  ProjectDiscussion,
  ProjectFeedback,
} from '../entities/community.entity.js';
import type { CommunityOverview } from '../repositories/community.repository.js';
import type { PublicRepositories } from '../repositories/index.js';
import type {
  DiscussionPatch,
  FeedbackPatch,
  ReplyPatch,
  ReplyWrite,
  ReportPatch,
} from '../repositories/community.repository.js';
import { AppError } from '../utils/app-error.js';
import { normalizeTitleKey } from '../utils/identity.js';
import type {
  AdminDiscussionQueryInput,
  AdminFeedbackQueryInput,
  AdminReportQueryInput,
  DiscussionAdminPatchInput,
  FeedbackAdminPatchInput,
  ReplyAdminPatchInput,
  ReportAdminPatchInput,
} from '../validators/community.validator.js';

export interface AdminActor {
  sub: string;
  email: string;
}

export type AdminAuthor = {
  name: string;
  email: string | null;
  userId: string | null;
};

export type AdminStripped<T> = Omit<T, 'author'> & { author: AdminAuthor };

function stripAuthorKey<
  T extends { author: { name: string; email: string | null; userId: string | null; key: string } },
>(item: T): AdminStripped<T> {
  const { key: _key, ...author } = item.author;
  return { ...item, author };
}

async function requireFeedback(
  repos: PublicRepositories,
  id: string,
): Promise<ProjectFeedback> {
  const item = await repos.community.findFeedbackById(id);
  if (!item) {
    throw new AppError(404, 'Feedback not found', 'FEEDBACK_NOT_FOUND');
  }
  return item;
}

async function requireDiscussion(
  repos: PublicRepositories,
  id: string,
): Promise<ProjectDiscussion> {
  const item = await repos.community.findDiscussionById(id);
  if (!item) {
    throw new AppError(404, 'Discussion not found', 'DISCUSSION_NOT_FOUND');
  }
  return item;
}

async function requireReply(
  repos: PublicRepositories,
  id: string,
): Promise<DiscussionReply> {
  const item = await repos.community.findReplyById(id);
  if (!item) {
    throw new AppError(404, 'Reply not found', 'REPLY_NOT_FOUND');
  }
  return item;
}

async function requireReport(
  repos: PublicRepositories,
  id: string,
): Promise<ContentReport> {
  const item = await repos.community.findReportById(id);
  if (!item) {
    throw new AppError(404, 'Report not found', 'REPORT_NOT_FOUND');
  }
  return item;
}

// ---------------- Overview ----------------

export async function getCommunityOverview(
  repos: PublicRepositories,
): Promise<CommunityOverview> {
  return repos.community.getOverview();
}

export async function listAudit(
  repos: PublicRepositories,
  limit: number,
): Promise<CommunityAuditEntry[]> {
  return repos.community.listAuditEntries(limit);
}

// ---------------- Feedback ----------------

export async function listAdminFeedback(
  repos: PublicRepositories,
  query: AdminFeedbackQueryInput,
) {
  const result = await repos.community.listFeedbackAdmin(query);
  return {
    items: result.items.map(stripAuthorKey),
    total: result.total,
    page: result.page,
    totalPages: Math.max(1, Math.ceil(result.total / query.limit)),
  };
}

export async function getAdminFeedback(
  repos: PublicRepositories,
  id: string,
) {
  return stripAuthorKey(await requireFeedback(repos, id));
}

export async function updateAdminFeedback(
  repos: PublicRepositories,
  id: string,
  patch: FeedbackAdminPatchInput,
  actor: AdminActor,
) {
  await requireFeedback(repos, id);
  const repoPatch: FeedbackPatch = {};
  if (patch.title !== undefined) {
    repoPatch.title = patch.title;
    repoPatch.titleKey = normalizeTitleKey(patch.title);
  }
  if (patch.content !== undefined) repoPatch.content = patch.content;
  if (patch.status !== undefined) repoPatch.status = patch.status;
  if (patch.moderation !== undefined) repoPatch.moderation = patch.moderation;
  if (patch.pinned !== undefined) repoPatch.pinned = patch.pinned;
  if (patch.adminResponse !== undefined) {
    repoPatch.adminResponse = patch.adminResponse;
    repoPatch.adminResponseAt = patch.adminResponse === null ? null : new Date();
  }
  const updated = await repos.community.updateFeedback(id, repoPatch);
  if (!updated) {
    throw new AppError(404, 'Feedback not found', 'FEEDBACK_NOT_FOUND');
  }
  await repos.community.recordAudit({
    action: 'feedback.updated',
    actor: actor.email,
    contentType: 'feedback',
    contentId: id,
    projectSlug: updated.projectSlug,
    detail: patch.moderation ?? patch.status ?? null,
  });
  return stripAuthorKey(updated);
}

export async function deleteAdminFeedback(
  repos: PublicRepositories,
  id: string,
  actor: AdminActor,
): Promise<void> {
  const existing = await requireFeedback(repos, id);
  await repos.community.deleteFeedback(id);
  await repos.community.recordAudit({
    action: 'feedback.deleted',
    actor: actor.email,
    contentType: 'feedback',
    contentId: id,
    projectSlug: existing.projectSlug,
    detail: 'admin delete',
  });
}

// ---------------- Discussions ----------------

export async function listAdminDiscussions(
  repos: PublicRepositories,
  query: AdminDiscussionQueryInput,
) {
  const result = await repos.community.listDiscussionsAdmin(query);
  return {
    items: result.items.map(stripAuthorKey),
    total: result.total,
    page: result.page,
    totalPages: Math.max(1, Math.ceil(result.total / query.limit)),
  };
}

export async function getAdminDiscussion(
  repos: PublicRepositories,
  id: string,
) {
  const discussion = await requireDiscussion(repos, id);
  const replies = await repos.community.listRepliesForDiscussion(discussion.id);
  return {
    ...stripAuthorKey(discussion),
    replies: replies.map(stripAuthorKey),
  };
}

export async function updateAdminDiscussion(
  repos: PublicRepositories,
  id: string,
  patch: DiscussionAdminPatchInput,
  actor: AdminActor,
) {
  await requireDiscussion(repos, id);
  const repoPatch: DiscussionPatch = {};
  if (patch.title !== undefined) {
    repoPatch.title = patch.title;
    repoPatch.titleKey = normalizeTitleKey(patch.title);
  }
  if (patch.content !== undefined) repoPatch.content = patch.content;
  if (patch.moderation !== undefined) repoPatch.moderation = patch.moderation;
  if (patch.pinned !== undefined) repoPatch.pinned = patch.pinned;
  if (patch.locked !== undefined) repoPatch.locked = patch.locked;
  const updated = await repos.community.updateDiscussion(id, repoPatch);
  if (!updated) {
    throw new AppError(404, 'Discussion not found', 'DISCUSSION_NOT_FOUND');
  }
  await repos.community.recordAudit({
    action: 'discussion.updated',
    actor: actor.email,
    contentType: 'discussion',
    contentId: id,
    projectSlug: updated.projectSlug,
    detail:
      [
        patch.moderation ? `moderation:${patch.moderation}` : null,
        patch.pinned !== undefined ? `pinned:${patch.pinned}` : null,
        patch.locked !== undefined ? `locked:${patch.locked}` : null,
      ]
        .filter(Boolean)
        .join(',') || null,
  });
  return stripAuthorKey(updated);
}

export async function deleteAdminDiscussion(
  repos: PublicRepositories,
  id: string,
  actor: AdminActor,
): Promise<void> {
  const existing = await requireDiscussion(repos, id);
  await repos.community.deleteDiscussion(id);
  await repos.community.recordAudit({
    action: 'discussion.deleted',
    actor: actor.email,
    contentType: 'discussion',
    contentId: id,
    projectSlug: existing.projectSlug,
    detail: 'admin delete',
  });
}

export async function createAdminReply(
  repos: PublicRepositories,
  discussionId: string,
  content: string,
  actor: AdminActor,
): Promise<AdminStripped<DiscussionReply>> {
  const discussion = await requireDiscussion(repos, discussionId);
  const write: ReplyWrite = {
    discussionId: discussion.id,
    projectSlug: discussion.projectSlug,
    content: content.trim(),
    author: {
      name: 'Project Universe',
      email: null,
      userId: actor.sub,
      key: `admin:${actor.sub}`,
    },
    isAdminReply: true,
  };
  const reply = await repos.community.createReply(write);
  await repos.community.recordAudit({
    action: 'reply.created',
    actor: actor.email,
    contentType: 'reply',
    contentId: reply.id,
    projectSlug: discussion.projectSlug,
    detail: `admin reply to ${discussionId}`,
  });
  return stripAuthorKey(reply);
}

export async function updateAdminReply(
  repos: PublicRepositories,
  id: string,
  patch: ReplyAdminPatchInput,
  actor: AdminActor,
) {
  await requireReply(repos, id);
  const repoPatch: ReplyPatch = {};
  if (patch.content !== undefined) repoPatch.content = patch.content;
  if (patch.moderation !== undefined) repoPatch.moderation = patch.moderation;
  const updated = await repos.community.updateReply(id, repoPatch);
  if (!updated) {
    throw new AppError(404, 'Reply not found', 'REPLY_NOT_FOUND');
  }
  await repos.community.recordAudit({
    action: 'reply.updated',
    actor: actor.email,
    contentType: 'reply',
    contentId: id,
    projectSlug: updated.projectSlug,
    detail: patch.moderation ?? null,
  });
  return stripAuthorKey(updated);
}

export async function deleteAdminReply(
  repos: PublicRepositories,
  id: string,
  actor: AdminActor,
): Promise<void> {
  const existing = await requireReply(repos, id);
  await repos.community.deleteReply(id);
  await repos.community.recordAudit({
    action: 'reply.deleted',
    actor: actor.email,
    contentType: 'reply',
    contentId: id,
    projectSlug: existing.projectSlug,
    detail: 'admin delete',
  });
}

// ---------------- Reports ----------------

export async function listAdminReports(
  repos: PublicRepositories,
  query: AdminReportQueryInput,
) {
  const result = await repos.community.listReports(query);
  return {
    items: result.items,
    total: result.total,
    page: result.page,
    totalPages: Math.max(1, Math.ceil(result.total / query.limit)),
  };
}

export async function updateAdminReport(
  repos: PublicRepositories,
  id: string,
  patch: ReportAdminPatchInput,
  actor: AdminActor,
): Promise<ContentReport> {
  await requireReport(repos, id);
  const repoPatch: ReportPatch = {};
  if (patch.status !== undefined) repoPatch.status = patch.status;
  if (patch.reason !== undefined) repoPatch.reason = patch.reason;
  if (patch.description !== undefined) repoPatch.description = patch.description;
  const updated = await repos.community.updateReport(id, repoPatch);
  if (!updated) {
    throw new AppError(404, 'Report not found', 'REPORT_NOT_FOUND');
  }
  await repos.community.recordAudit({
    action: 'report.updated',
    actor: actor.email,
    contentType: updated.contentType,
    contentId: updated.contentId,
    projectSlug: updated.projectSlug,
    detail: patch.status ?? null,
  });
  return updated;
}
