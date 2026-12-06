import { ObjectId, type Collection, type Db, type Document, type Filter, type Sort } from 'mongodb';
import type {
  CommunityOverview,
  CommunityRepository,
  DiscussionPatch,
  DiscussionWrite,
  FeedbackPatch,
  FeedbackWrite,
  ReplyPatch,
  ReplyWrite,
  ReportPatch,
  ReportWrite,
} from '../repositories/community.repository.js';
import {
  toCommunityAuditEntry,
  toContentReport,
  toDiscussionReply,
  toProjectAppreciation,
  toProjectDiscussion,
  toProjectFeedback,
} from './community.mapper.js';

const VOTABLE_CATEGORIES = ['feature-suggestion', 'ui-ux', 'performance'];

function asId(id: string): ObjectId {
  return /^[a-f0-9]{24}$/i.test(id) ? new ObjectId(id) : (id as unknown as ObjectId);
}

export function createCommunityRepository(db: Db): CommunityRepository {
  const feedback = () => db.collection('project_feedback');
  const discussions = () => db.collection('project_discussions');
  const replies = () => db.collection('discussion_replies');
  const appreciations = () => db.collection('project_appreciations');
  const votes = () => db.collection('community_votes');
  const reports = () => db.collection('content_reports');
  const audit = () => db.collection('community_audit');

  async function paged<T>(
    collection: Collection<Document>,
    filter: Filter<Document>,
    sort: Sort,
    page: number,
    limit: number,
    map: (doc: Document) => T,
  ) {
    const [total, docs] = await Promise.all([
      collection.countDocuments(filter),
      collection.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).toArray(),
    ]);
    return { items: docs.map(map), total, page };
  }

  return {
    // ---------- Feedback ----------
    async createFeedback(write: FeedbackWrite) {
      const now = new Date();
      const doc = {
        ...write,
        status: 'pending',
        moderation: 'pending',
        adminResponse: null,
        adminResponseAt: null,
        voteCount: 0,
        pinned: false,
        createdAt: now,
        updatedAt: now,
      };
      const result = await feedback().insertOne(doc);
      return toProjectFeedback({ _id: result.insertedId, ...doc });
    },

    async findFeedbackById(id: string) {
      const doc = await feedback().findOne({ _id: asId(id) });
      return doc ? toProjectFeedback(doc) : null;
    },

    async listApprovedFeedback(projectSlug, query) {
      const filter: Record<string, unknown> = {
        projectSlug,
        moderation: 'approved',
      };
      if (query.category) filter.category = query.category;
      if (query.status) filter.status = query.status;
      return paged(
        feedback(),
        filter,
        { pinned: -1, voteCount: -1, createdAt: -1 },
        query.page,
        query.limit,
        toProjectFeedback,
      );
    },

    async listFeedbackAdmin(query) {
      const filter: Record<string, unknown> = {};
      if (query.projectSlug) filter.projectSlug = query.projectSlug;
      if (query.category) filter.category = query.category;
      if (query.status) filter.status = query.status;
      if (query.moderation) filter.moderation = query.moderation;
      if (query.q) {
        filter.$or = [
          { title: { $regex: query.q, $options: 'i' } },
          { 'author.name': { $regex: query.q, $options: 'i' } },
          { 'author.email': { $regex: query.q, $options: 'i' } },
        ];
      }
      return paged(
        feedback(),
        filter,
        { createdAt: -1 },
        query.page,
        query.limit,
        toProjectFeedback,
      );
    },

    async findDuplicateFeedback(projectSlug, authorKey, titleKey) {
      const doc = await feedback().findOne({
        projectSlug,
        'author.key': authorKey,
        titleKey,
        moderation: { $in: ['pending', 'approved'] },
      });
      return doc ? toProjectFeedback(doc) : null;
    },

    async updateFeedback(id, patch: FeedbackPatch) {
      const $set: Record<string, unknown> = { updatedAt: new Date() };
      for (const [key, value] of Object.entries(patch)) {
        if (value !== undefined) {
          $set[key] = value;
        }
      }
      const result = await feedback().findOneAndUpdate(
        { _id: asId(id) },
        { $set },
        { returnDocument: 'after' },
      );
      return result ? toProjectFeedback(result) : null;
    },

    async deleteFeedback(id) {
      const result = await feedback().deleteOne({ _id: asId(id) });
      await votes().deleteMany({ targetType: 'feedback', targetId: id });
      return result.deletedCount > 0;
    },

    async countFeedbackByProject(projectSlug) {
      return feedback().countDocuments({ projectSlug });
    },

    // ---------- Discussions ----------
    async createDiscussion(write: DiscussionWrite) {
      const now = new Date();
      const doc = {
        ...write,
        moderation: 'pending',
        pinned: false,
        locked: false,
        replyCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      const result = await discussions().insertOne(doc);
      return toProjectDiscussion({ _id: result.insertedId, ...doc });
    },

    async findDiscussionById(id) {
      const doc = await discussions().findOne({ _id: asId(id) });
      return doc ? toProjectDiscussion(doc) : null;
    },

    async listApprovedDiscussions(projectSlug, page, limit) {
      return paged(
        discussions(),
        { projectSlug, moderation: 'approved' },
        { pinned: -1, createdAt: -1 },
        page,
        limit,
        toProjectDiscussion,
      );
    },

    async listDiscussionsAdmin(query) {
      const filter: Record<string, unknown> = {};
      if (query.projectSlug) filter.projectSlug = query.projectSlug;
      if (query.category) filter.category = query.category;
      if (query.moderation) filter.moderation = query.moderation;
      if (query.q) {
        filter.$or = [
          { title: { $regex: query.q, $options: 'i' } },
          { 'author.name': { $regex: query.q, $options: 'i' } },
        ];
      }
      return paged(
        discussions(),
        filter,
        { createdAt: -1 },
        query.page,
        query.limit,
        toProjectDiscussion,
      );
    },

    async findDuplicateDiscussion(projectSlug, authorKey, titleKey) {
      const doc = await discussions().findOne({
        projectSlug,
        'author.key': authorKey,
        titleKey,
        moderation: { $in: ['pending', 'approved'] },
      });
      return doc ? toProjectDiscussion(doc) : null;
    },

    async updateDiscussion(id, patch: DiscussionPatch) {
      const $set: Record<string, unknown> = { updatedAt: new Date() };
      for (const [key, value] of Object.entries(patch)) {
        if (value !== undefined) {
          $set[key] = value;
        }
      }
      const result = await discussions().findOneAndUpdate(
        { _id: asId(id) },
        { $set },
        { returnDocument: 'after' },
      );
      return result ? toProjectDiscussion(result) : null;
    },

    async deleteDiscussion(id) {
      const result = await discussions().deleteOne({ _id: asId(id) });
      await replies().deleteMany({ discussionId: id });
      return result.deletedCount > 0;
    },

    // ---------- Replies ----------
    async createReply(write: ReplyWrite) {
      const now = new Date();
      const doc = {
        discussionId: write.discussionId,
        projectSlug: write.projectSlug,
        content: write.content,
        author: write.author,
        moderation: write.isAdminReply ? 'approved' : 'pending',
        isAdminReply: write.isAdminReply === true,
        createdAt: now,
        updatedAt: now,
      };
      const result = await replies().insertOne(doc);
      if (doc.moderation === 'approved') {
        await discussions().updateOne(
          { _id: asId(write.discussionId) },
          { $inc: { replyCount: 1 } },
        );
      }
      return toDiscussionReply({ _id: result.insertedId, ...doc });
    },

    async findReplyById(id) {
      const doc = await replies().findOne({ _id: asId(id) });
      return doc ? toDiscussionReply(doc) : null;
    },

    async listApprovedReplies(discussionId) {
      const docs = await replies()
        .find({ discussionId, moderation: 'approved' })
        .sort({ createdAt: 1 })
        .limit(200)
        .toArray();
      return docs.map(toDiscussionReply);
    },

    async listRepliesForDiscussion(discussionId) {
      const docs = await replies()
        .find({ discussionId })
        .sort({ createdAt: 1 })
        .limit(500)
        .toArray();
      return docs.map(toDiscussionReply);
    },

    async updateReply(id, patch: ReplyPatch) {
      const $set: Record<string, unknown> = { updatedAt: new Date() };
      for (const [key, value] of Object.entries(patch)) {
        if (value !== undefined) {
          $set[key] = value;
        }
      }
      const before = await replies().findOne({ _id: asId(id) });
      const result = await replies().findOneAndUpdate(
        { _id: asId(id) },
        { $set },
        { returnDocument: 'after' },
      );
      if (result && before) {
        const wasApproved = before.moderation === 'approved';
        const isApproved = result.moderation === 'approved';
        if (wasApproved !== isApproved) {
          await discussions().updateOne(
            { _id: asId(before.discussionId) },
            { $inc: { replyCount: isApproved ? 1 : -1 } },
          );
        }
      }
      return result ? toDiscussionReply(result) : null;
    },

    async deleteReply(id) {
      const before = await replies().findOne({ _id: asId(id) });
      const result = await replies().deleteOne({ _id: asId(id) });
      if (result.deletedCount > 0 && before?.moderation === 'approved') {
        await discussions().updateOne(
          { _id: asId(before.discussionId) },
          { $inc: { replyCount: -1 } },
        );
      }
      return result.deletedCount > 0;
    },

    // ---------- Appreciation ----------
    async addAppreciation(projectId, projectSlug, identityKey) {
      const now = new Date();
      try {
        const result = await appreciations().insertOne({
          projectId,
          projectSlug,
          identityKey,
          createdAt: now,
        });
        return toProjectAppreciation({ _id: result.insertedId, projectId, projectSlug, identityKey, createdAt: now });
      } catch {
        return null;
      }
    },

    async removeAppreciation(projectId, identityKey) {
      const result = await appreciations().deleteOne({ projectId, identityKey });
      return result.deletedCount > 0;
    },

    async hasAppreciation(projectId, identityKey) {
      const doc = await appreciations().findOne({ projectId, identityKey });
      return doc !== null;
    },

    async countAppreciations(projectId) {
      return appreciations().countDocuments({ projectId });
    },

    // ---------- Votes ----------
    async addVote(targetType, targetId, identityKey) {
      try {
        await votes().insertOne({ targetType, targetId, identityKey, createdAt: new Date() });
        return true;
      } catch {
        return false;
      }
    },

    async removeVote(targetType, targetId, identityKey) {
      const result = await votes().deleteOne({ targetType, targetId, identityKey });
      return result.deletedCount > 0;
    },

    async hasVote(targetType, targetId, identityKey) {
      const doc = await votes().findOne({ targetType, targetId, identityKey });
      return doc !== null;
    },

    // ---------- Reports ----------
    async createReport(write: ReportWrite) {
      const now = new Date();
      const doc = {
        contentType: write.contentType,
        contentId: write.contentId,
        projectSlug: write.projectSlug,
        reason: write.reason,
        description: write.description,
        reporterKey: write.reporterKey,
        status: 'open',
        createdAt: now,
        updatedAt: now,
      };
      const result = await reports().insertOne(doc);
      return toContentReport({ _id: result.insertedId, ...doc });
    },

    async findOpenReport(contentType, contentId, reporterKey) {
      const doc = await reports().findOne({
        contentType,
        contentId,
        reporterKey,
        status: 'open',
      });
      return doc ? toContentReport(doc) : null;
    },

    async findReportById(id) {
      const doc = await reports().findOne({ _id: asId(id) });
      return doc ? toContentReport(doc) : null;
    },

    async listReports(query) {
      const filter: Record<string, unknown> = {};
      if (query.status) filter.status = query.status;
      if (query.contentType) filter.contentType = query.contentType;
      return paged(
        reports(),
        filter,
        { createdAt: -1 },
        query.page,
        query.limit,
        toContentReport,
      );
    },

    async updateReport(id, patch: ReportPatch) {
      const $set: Record<string, unknown> = { updatedAt: new Date() };
      for (const [key, value] of Object.entries(patch)) {
        if (value !== undefined) {
          $set[key] = value;
        }
      }
      const result = await reports().findOneAndUpdate(
        { _id: asId(id) },
        { $set },
        { returnDocument: 'after' },
      );
      return result ? toContentReport(result) : null;
    },

    // ---------- Audit + overview ----------
    async recordAudit(entry) {
      await audit().insertOne({ ...entry, createdAt: new Date() });
    },

    async listAuditEntries(limit) {
      const docs = await audit().find({}).sort({ createdAt: -1 }).limit(limit).toArray();
      return docs.map(toCommunityAuditEntry);
    },

    async getOverview(): Promise<CommunityOverview> {
      const [
        feedbackTotal,
        feedbackPending,
        discussionsTotal,
        discussionsPending,
        suggestionsApproved,
        resolvedFeedback,
        openReports,
        appreciationsTotal,
        recentDocs,
      ] = await Promise.all([
        feedback().countDocuments({}),
        feedback().countDocuments({ moderation: 'pending' }),
        discussions().countDocuments({ moderation: 'approved' }),
        discussions().countDocuments({ moderation: 'pending' }),
        feedback().countDocuments({
          moderation: 'approved',
          category: { $in: VOTABLE_CATEGORIES },
        }),
        feedback().countDocuments({ status: 'resolved' }),
        reports().countDocuments({ status: 'open' }),
        appreciations().countDocuments({}),
        audit().find({}).sort({ createdAt: -1 }).limit(10).toArray(),
      ]);
      return {
        feedbackTotal,
        feedbackPending,
        discussionsTotal,
        discussionsPending,
        suggestionsApproved,
        resolvedFeedback,
        openReports,
        appreciationsTotal,
        recentActivity: recentDocs.map(toCommunityAuditEntry),
      };
    },
  };
}
