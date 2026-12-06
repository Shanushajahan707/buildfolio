import type { Request } from 'express';
import type {
  PublicAppreciationDto,
  PublicDiscussionDetailDto,
  PublicDiscussionListDto,
  PublicFeedbackListDto,
} from '../entities/public.dto.js';
import type { Project } from '../entities/project.entity.js';
import type { DiscussionReply, ProjectDiscussion, ProjectFeedback } from '../entities/community.entity.js';
import { VOTABLE_FEEDBACK_CATEGORIES } from '../entities/community.entity.js';
import type { PublicRepositories } from '../repositories/index.js';
import type {
  DiscussionWrite,
  FeedbackWrite,
  PublicFeedbackQuery,
  ReplyWrite,
} from '../repositories/community.repository.js';
import { AppError } from '../utils/app-error.js';
import { communityIdentityKey, normalizeTitleKey } from '../utils/identity.js';
import { looksLikeSpam } from '../utils/spam.js';
import {
  toPublicDiscussionDto,
  toPublicFeedbackDto,
  toPublicReplyDto,
} from './mappers.js';
import type {
  DiscussionCreateInput,
  FeedbackCreateInput,
  ReplyCreateInput,
  ReportCreateInput,
} from '../validators/community.validator.js';

export interface CommunityActor {
  identityKey: string;
  admin: { sub: string; email: string } | null;
}

export function communityActor(req: Request): CommunityActor {
  return {
    identityKey: communityIdentityKey(req),
    admin: req.admin ? { sub: req.admin.sub, email: req.admin.email } : null,
  };
}

async function requirePublishedProject(
  repos: PublicRepositories,
  slug: string,
): Promise<Project> {
  const project = await repos.projects.findPublishedBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  return project;
}

function buildAuthor(
  actor: CommunityActor,
  name: string | undefined,
  email: string | undefined,
): { name: string; email: string | null; userId: string | null; key: string } {
  return {
    name: name?.trim() || (actor.admin ? 'Project Universe' : 'Anonymous'),
    email: email?.trim() || null,
    userId: actor.admin?.sub ?? null,
    key: actor.identityKey,
  };
}

function assertNotSpam(...parts: Array<string | undefined>): void {
  const text = parts.filter(Boolean).join('\n');
  if (looksLikeSpam(text)) {
    throw new AppError(422, 'Submission rejected by spam filters', 'SPAM_SUSPECTED');
  }
}

function isOwner(
  authorKey: string,
  actor: CommunityActor,
): boolean {
  return authorKey === actor.identityKey || actor.admin !== null;
}

function totalPages(total: number, limit: number): number {
  return Math.max(1, Math.ceil(total / limit));
}

// ---------------- Feedback ----------------

export async function submitFeedback(
  repos: PublicRepositories,
  slug: string,
  input: FeedbackCreateInput,
  actor: CommunityActor,
): Promise<{ id: string; moderation: string }> {
  const project = await requirePublishedProject(repos, slug);
  assertNotSpam(input.title, input.content);

  const titleKey = normalizeTitleKey(input.title);
  const duplicate = await repos.community.findDuplicateFeedback(
    project.slug,
    actor.identityKey,
    titleKey,
  );
  if (duplicate) {
    throw new AppError(409, 'A similar submission already exists', 'DUPLICATE_SUBMISSION');
  }

  const write: FeedbackWrite = {
    projectId: project.id,
    projectSlug: project.slug,
    category: input.category,
    title: input.title.trim(),
    titleKey,
    content: input.content.trim(),
    author: buildAuthor(actor, input.authorName, input.email),
  };
  const created = await repos.community.createFeedback(write);
  await repos.community.recordAudit({
    action: 'feedback.created',
    actor: actor.admin?.email ?? 'visitor',
    contentType: 'feedback',
    contentId: created.id,
    projectSlug: project.slug,
    detail: input.category,
  });
  return { id: created.id, moderation: created.moderation };
}

export async function listProjectFeedback(
  repos: PublicRepositories,
  slug: string,
  query: PublicFeedbackQuery,
  actor: CommunityActor,
): Promise<PublicFeedbackListDto> {
  const project = await requirePublishedProject(repos, slug);
  const result = await repos.community.listApprovedFeedback(project.slug, query);
  const items = await Promise.all(
    result.items.map(async (item) =>
      toPublicFeedbackDto(
        item,
        await repos.community.hasVote('feedback', item.id, actor.identityKey),
        isOwner(item.author.key, actor),
      ),
    ),
  );
  return {
    items,
    total: result.total,
    page: result.page,
    totalPages: totalPages(result.total, query.limit),
  };
}

export async function updateOwnFeedback(
  repos: PublicRepositories,
  id: string,
  patch: { title?: string | undefined; content?: string | undefined; authorName?: string | undefined },
  actor: CommunityActor,
): Promise<ProjectFeedback> {
  const existing = await repos.community.findFeedbackById(id);
  if (!existing || existing.moderation === 'hidden') {
    throw new AppError(404, 'Feedback not found', 'FEEDBACK_NOT_FOUND');
  }
  if (!isOwner(existing.author.key, actor)) {
    throw new AppError(403, 'You can only edit your own submissions', 'FORBIDDEN');
  }
  const updated = await repos.community.updateFeedback(id, {
    ...(patch.title !== undefined
      ? { title: patch.title.trim(), titleKey: normalizeTitleKey(patch.title) }
      : {}),
    ...(patch.content !== undefined ? { content: patch.content.trim() } : {}),
    ...(patch.authorName !== undefined
      ? { authorName: patch.authorName.trim() || undefined }
      : {}),
    // Edits by the owner send the item back through moderation review.
    moderation: 'pending',
  });
  if (!updated) {
    throw new AppError(404, 'Feedback not found', 'FEEDBACK_NOT_FOUND');
  }
  return updated;
}

export async function deleteFeedback(
  repos: PublicRepositories,
  id: string,
  actor: CommunityActor,
): Promise<void> {
  const existing = await repos.community.findFeedbackById(id);
  if (!existing) {
    throw new AppError(404, 'Feedback not found', 'FEEDBACK_NOT_FOUND');
  }
  if (!isOwner(existing.author.key, actor)) {
    throw new AppError(403, 'You can only delete your own submissions', 'FORBIDDEN');
  }
  await repos.community.deleteFeedback(id);
  await repos.community.recordAudit({
    action: 'feedback.deleted',
    actor: actor.admin?.email ?? 'visitor',
    contentType: 'feedback',
    contentId: id,
    projectSlug: existing.projectSlug,
    detail: null,
  });
}

// ---------------- Discussions ----------------

export async function submitDiscussion(
  repos: PublicRepositories,
  slug: string,
  input: DiscussionCreateInput,
  actor: CommunityActor,
): Promise<{ id: string; moderation: string }> {
  const project = await requirePublishedProject(repos, slug);
  assertNotSpam(input.title, input.content);

  const titleKey = normalizeTitleKey(input.title);
  const duplicate = await repos.community.findDuplicateDiscussion(
    project.slug,
    actor.identityKey,
    titleKey,
  );
  if (duplicate) {
    throw new AppError(409, 'A similar discussion already exists', 'DUPLICATE_SUBMISSION');
  }

  const write: DiscussionWrite = {
    projectId: project.id,
    projectSlug: project.slug,
    category: input.category,
    title: input.title.trim(),
    titleKey,
    content: input.content.trim(),
    author: buildAuthor(actor, input.authorName, input.email),
  };
  const created = await repos.community.createDiscussion(write);
  await repos.community.recordAudit({
    action: 'discussion.created',
    actor: actor.admin?.email ?? 'visitor',
    contentType: 'discussion',
    contentId: created.id,
    projectSlug: project.slug,
    detail: input.category,
  });
  return { id: created.id, moderation: created.moderation };
}

export async function listProjectDiscussions(
  repos: PublicRepositories,
  slug: string,
  query: { page: number; limit: number },
  actor: CommunityActor,
): Promise<PublicDiscussionListDto> {
  const project = await requirePublishedProject(repos, slug);
  const result = await repos.community.listApprovedDiscussions(
    project.slug,
    query.page,
    query.limit,
  );
  return {
    items: result.items.map((item) =>
      toPublicDiscussionDto(item, isOwner(item.author.key, actor)),
    ),
    total: result.total,
    page: result.page,
    totalPages: totalPages(result.total, query.limit),
  };
}

export async function getDiscussion(
  repos: PublicRepositories,
  id: string,
  actor: CommunityActor,
): Promise<PublicDiscussionDetailDto> {
  const discussion = await repos.community.findDiscussionById(id);
  if (!discussion || discussion.moderation !== 'approved') {
    throw new AppError(404, 'Discussion not found', 'DISCUSSION_NOT_FOUND');
  }
  const replies = await repos.community.listApprovedReplies(discussion.id);
  return {
    ...toPublicDiscussionDto(discussion, isOwner(discussion.author.key, actor)),
    replies: replies.map((reply) =>
      toPublicReplyDto(reply, isOwner(reply.author.key, actor)),
    ),
  };
}

export async function updateOwnDiscussion(
  repos: PublicRepositories,
  id: string,
  patch: { title?: string | undefined; content?: string | undefined; authorName?: string | undefined },
  actor: CommunityActor,
): Promise<ProjectDiscussion> {
  const existing = await repos.community.findDiscussionById(id);
  if (!existing || existing.moderation === 'hidden') {
    throw new AppError(404, 'Discussion not found', 'DISCUSSION_NOT_FOUND');
  }
  if (!isOwner(existing.author.key, actor)) {
    throw new AppError(403, 'You can only edit your own discussions', 'FORBIDDEN');
  }
  if (existing.locked && !actor.admin) {
    throw new AppError(409, 'This discussion is locked', 'DISCUSSION_LOCKED');
  }
  const updated = await repos.community.updateDiscussion(id, {
    ...(patch.title !== undefined
      ? { title: patch.title.trim(), titleKey: normalizeTitleKey(patch.title) }
      : {}),
    ...(patch.content !== undefined ? { content: patch.content.trim() } : {}),
    ...(patch.authorName !== undefined
      ? { authorName: patch.authorName.trim() || undefined }
      : {}),
    moderation: 'pending',
  });
  if (!updated) {
    throw new AppError(404, 'Discussion not found', 'DISCUSSION_NOT_FOUND');
  }
  return updated;
}

export async function deleteDiscussion(
  repos: PublicRepositories,
  id: string,
  actor: CommunityActor,
): Promise<void> {
  const existing = await repos.community.findDiscussionById(id);
  if (!existing) {
    throw new AppError(404, 'Discussion not found', 'DISCUSSION_NOT_FOUND');
  }
  if (!isOwner(existing.author.key, actor)) {
    throw new AppError(403, 'You can only delete your own discussions', 'FORBIDDEN');
  }
  await repos.community.deleteDiscussion(id);
  await repos.community.recordAudit({
    action: 'discussion.deleted',
    actor: actor.admin?.email ?? 'visitor',
    contentType: 'discussion',
    contentId: id,
    projectSlug: existing.projectSlug,
    detail: null,
  });
}

// ---------------- Replies ----------------

export async function submitReply(
  repos: PublicRepositories,
  discussionId: string,
  input: ReplyCreateInput,
  actor: CommunityActor,
): Promise<{ id: string; moderation: string }> {
  const discussion = await repos.community.findDiscussionById(discussionId);
  if (!discussion || discussion.moderation !== 'approved') {
    throw new AppError(404, 'Discussion not found', 'DISCUSSION_NOT_FOUND');
  }
  if (discussion.locked && !actor.admin) {
    throw new AppError(409, 'This discussion is locked', 'DISCUSSION_LOCKED');
  }
  assertNotSpam(input.content);

  const write: ReplyWrite = {
    discussionId: discussion.id,
    projectSlug: discussion.projectSlug,
    content: input.content.trim(),
    author: buildAuthor(actor, input.authorName, input.email),
    isAdminReply: actor.admin !== null,
  };
  const created = await repos.community.createReply(write);
  await repos.community.recordAudit({
    action: 'reply.created',
    actor: actor.admin?.email ?? 'visitor',
    contentType: 'reply',
    contentId: created.id,
    projectSlug: discussion.projectSlug,
    detail: discussionId,
  });
  return { id: created.id, moderation: created.moderation };
}

export async function updateOwnReply(
  repos: PublicRepositories,
  id: string,
  patch: { content?: string | undefined; authorName?: string | undefined },
  actor: CommunityActor,
): Promise<DiscussionReply> {
  const existing = await repos.community.findReplyById(id);
  if (!existing || existing.moderation === 'hidden') {
    throw new AppError(404, 'Reply not found', 'REPLY_NOT_FOUND');
  }
  if (!isOwner(existing.author.key, actor)) {
    throw new AppError(403, 'You can only edit your own replies', 'FORBIDDEN');
  }
  const updated = await repos.community.updateReply(id, {
    ...(patch.content !== undefined ? { content: patch.content.trim() } : {}),
    ...(patch.authorName !== undefined
      ? { authorName: patch.authorName.trim() || undefined }
      : {}),
    moderation: 'pending',
  });
  if (!updated) {
    throw new AppError(404, 'Reply not found', 'REPLY_NOT_FOUND');
  }
  return updated;
}

export async function deleteReply(
  repos: PublicRepositories,
  id: string,
  actor: CommunityActor,
): Promise<void> {
  const existing = await repos.community.findReplyById(id);
  if (!existing) {
    throw new AppError(404, 'Reply not found', 'REPLY_NOT_FOUND');
  }
  if (!isOwner(existing.author.key, actor)) {
    throw new AppError(403, 'You can only delete your own replies', 'FORBIDDEN');
  }
  await repos.community.deleteReply(id);
  await repos.community.recordAudit({
    action: 'reply.deleted',
    actor: actor.admin?.email ?? 'visitor',
    contentType: 'reply',
    contentId: id,
    projectSlug: existing.projectSlug,
    detail: existing.discussionId,
  });
}

// ---------------- Appreciation ----------------

export async function getAppreciation(
  repos: PublicRepositories,
  slug: string,
  actor: CommunityActor,
): Promise<PublicAppreciationDto> {
  const project = await requirePublishedProject(repos, slug);
  const [count, appreciated] = await Promise.all([
    repos.community.countAppreciations(project.id),
    repos.community.hasAppreciation(project.id, actor.identityKey),
  ]);
  return { count, appreciated };
}

export async function toggleAppreciation(
  repos: PublicRepositories,
  slug: string,
  actor: CommunityActor,
): Promise<PublicAppreciationDto> {
  const project = await requirePublishedProject(repos, slug);
  const existing = await repos.community.hasAppreciation(project.id, actor.identityKey);
  let appreciated: boolean;
  if (existing) {
    await repos.community.removeAppreciation(project.id, actor.identityKey);
    appreciated = false;
  } else {
    const created = await repos.community.addAppreciation(
      project.id,
      project.slug,
      actor.identityKey,
    );
    appreciated = created !== null;
  }
  const count = await repos.community.countAppreciations(project.id);
  if (appreciated) {
    await repos.community.recordAudit({
      action: 'project.appreciated',
      actor: actor.admin?.email ?? 'visitor',
      contentType: null,
      contentId: project.id,
      projectSlug: project.slug,
      detail: 'appreciation',
    });
  }
  return { count, appreciated };
}

// ---------------- Votes ----------------

export async function toggleFeedbackVote(
  repos: PublicRepositories,
  feedbackId: string,
  actor: CommunityActor,
): Promise<{ voteCount: number; viewerVoted: boolean }> {
  const feedback = await repos.community.findFeedbackById(feedbackId);
  if (!feedback || feedback.moderation !== 'approved') {
    throw new AppError(404, 'Feedback not found', 'FEEDBACK_NOT_FOUND');
  }
  if (!VOTABLE_FEEDBACK_CATEGORIES.includes(feedback.category)) {
    throw new AppError(422, 'This submission does not accept votes', 'NOT_VOTABLE');
  }

  const hasVoted = await repos.community.hasVote('feedback', feedback.id, actor.identityKey);
  let viewerVoted: boolean;
  let voteCount = feedback.voteCount;
  if (hasVoted) {
    await repos.community.removeVote('feedback', feedback.id, actor.identityKey);
    voteCount = Math.max(0, voteCount - 1);
    viewerVoted = false;
  } else {
    const added = await repos.community.addVote('feedback', feedback.id, actor.identityKey);
    viewerVoted = added;
    if (added) {
      voteCount += 1;
    }
  }
  await repos.community.updateFeedback(feedback.id, { voteCount });
  return { voteCount, viewerVoted };
}

// ---------------- Reports ----------------

export async function createContentReport(
  repos: PublicRepositories,
  input: ReportCreateInput,
  actor: CommunityActor,
): Promise<{ id: string; duplicate: boolean }> {
  let projectSlug: string | null = null;
  if (input.contentType === 'feedback') {
    const item = await repos.community.findFeedbackById(input.contentId);
    if (!item) throw new AppError(404, 'Content not found', 'CONTENT_NOT_FOUND');
    projectSlug = item.projectSlug;
  } else if (input.contentType === 'discussion') {
    const item = await repos.community.findDiscussionById(input.contentId);
    if (!item) throw new AppError(404, 'Content not found', 'CONTENT_NOT_FOUND');
    projectSlug = item.projectSlug;
  } else {
    const item = await repos.community.findReplyById(input.contentId);
    if (!item) throw new AppError(404, 'Content not found', 'CONTENT_NOT_FOUND');
    projectSlug = item.projectSlug;
  }

  const existing = await repos.community.findOpenReport(
    input.contentType,
    input.contentId,
    actor.identityKey,
  );
  if (existing) {
    return { id: existing.id, duplicate: true };
  }

  const report = await repos.community.createReport({
    contentType: input.contentType,
    contentId: input.contentId,
    projectSlug,
    reason: input.reason,
    description: input.description?.trim() || null,
    reporterKey: actor.identityKey,
  });
  await repos.community.recordAudit({
    action: 'report.created',
    actor: actor.admin?.email ?? 'visitor',
    contentType: input.contentType,
    contentId: input.contentId,
    projectSlug,
    detail: input.reason,
  });
  return { id: report.id, duplicate: false };
}
