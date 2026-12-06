import type { Document, ObjectId } from 'mongodb';
import type {
  CommunityAuditEntry,
  ContentReport,
  DiscussionReply,
  ProjectAppreciation,
  ProjectDiscussion,
  ProjectFeedback,
} from '../entities/community.entity.js';

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function asDate(value: unknown): Date {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }
  return new Date(0);
}

function asBoolean(value: unknown): boolean {
  return value === true;
}

function toId(doc: Document): string {
  const id = doc._id as ObjectId;
  return typeof id?.toHexString === 'function' ? id.toHexString() : String(id);
}

function toAuthor(doc: Document): ProjectFeedback['author'] {
  const author = (doc.author ?? {}) as Document;
  return {
    name: asString(author.name, 'Anonymous'),
    email: asNullableString(author.email),
    userId: asNullableString(author.userId),
    key: asString(author.key),
  };
}

export function toProjectFeedback(doc: Document): ProjectFeedback {
  return {
    id: toId(doc),
    projectId: asString(doc.projectId),
    projectSlug: asString(doc.projectSlug),
    category: asString(doc.category, 'general') as ProjectFeedback['category'],
    title: asString(doc.title),
    titleKey: asString(doc.titleKey),
    content: asString(doc.content),
    author: toAuthor(doc),
    status: asString(doc.status, 'pending') as ProjectFeedback['status'],
    moderation: asString(doc.moderation, 'pending') as ProjectFeedback['moderation'],
    adminResponse: asNullableString(doc.adminResponse),
    adminResponseAt: doc.adminResponseAt ? asDate(doc.adminResponseAt) : null,
    voteCount: typeof doc.voteCount === 'number' ? doc.voteCount : 0,
    pinned: asBoolean(doc.pinned),
    createdAt: asDate(doc.createdAt),
    updatedAt: asDate(doc.updatedAt),
  };
}

export function toProjectDiscussion(doc: Document): ProjectDiscussion {
  return {
    id: toId(doc),
    projectId: asString(doc.projectId),
    projectSlug: asString(doc.projectSlug),
    category: asString(doc.category, 'general') as ProjectDiscussion['category'],
    title: asString(doc.title),
    titleKey: asString(doc.titleKey),
    content: asString(doc.content),
    author: toAuthor(doc),
    moderation: asString(doc.moderation, 'pending') as ProjectDiscussion['moderation'],
    pinned: asBoolean(doc.pinned),
    locked: asBoolean(doc.locked),
    replyCount: typeof doc.replyCount === 'number' ? doc.replyCount : 0,
    createdAt: asDate(doc.createdAt),
    updatedAt: asDate(doc.updatedAt),
  };
}

export function toDiscussionReply(doc: Document): DiscussionReply {
  return {
    id: toId(doc),
    discussionId: asString(doc.discussionId),
    projectSlug: asString(doc.projectSlug),
    content: asString(doc.content),
    author: toAuthor(doc),
    moderation: asString(doc.moderation, 'pending') as DiscussionReply['moderation'],
    isAdminReply: asBoolean(doc.isAdminReply),
    createdAt: asDate(doc.createdAt),
    updatedAt: asDate(doc.updatedAt),
  };
}

export function toProjectAppreciation(doc: Document): ProjectAppreciation {
  return {
    id: toId(doc),
    projectId: asString(doc.projectId),
    projectSlug: asString(doc.projectSlug),
    identityKey: asString(doc.identityKey),
    createdAt: asDate(doc.createdAt),
  };
}

export function toContentReport(doc: Document): ContentReport {
  return {
    id: toId(doc),
    contentType: asString(doc.contentType) as ContentReport['contentType'],
    contentId: asString(doc.contentId),
    projectSlug: asNullableString(doc.projectSlug),
    reason: asString(doc.reason, 'other') as ContentReport['reason'],
    description: asNullableString(doc.description),
    reporterKey: asString(doc.reporterKey),
    status: asString(doc.status, 'open') as ContentReport['status'],
    createdAt: asDate(doc.createdAt),
    updatedAt: asDate(doc.updatedAt),
  };
}

export function toCommunityAuditEntry(doc: Document): CommunityAuditEntry {
  return {
    id: toId(doc),
    action: asString(doc.action) as CommunityAuditEntry['action'],
    actor: asString(doc.actor, 'system'),
    contentType: asNullableString(doc.contentType) as CommunityAuditEntry['contentType'],
    contentId: asNullableString(doc.contentId),
    projectSlug: asNullableString(doc.projectSlug),
    detail: asNullableString(doc.detail),
    createdAt: asDate(doc.createdAt),
  };
}
