import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import {
  createAdminReply,
  deleteAdminDiscussion,
  deleteAdminFeedback,
  deleteAdminReply,
  getAdminDiscussion,
  getAdminFeedback,
  getCommunityOverview,
  listAdminDiscussions,
  listAdminFeedback,
  listAdminReports,
  listAudit,
  updateAdminDiscussion,
  updateAdminFeedback,
  updateAdminReply,
  updateAdminReport,
} from '../usecases/community-admin.usecase.js';
import { parseOrThrow } from '../validators/index.js';
import {
  adminDiscussionQuerySchema,
  adminFeedbackQuerySchema,
  adminReplySchema,
  adminReportQuerySchema,
  communityIdParamsSchema,
  discussionAdminPatchSchema,
  feedbackAdminPatchSchema,
  replyAdminPatchSchema,
  reportAdminPatchSchema,
} from '../validators/index.js';

function actor(req: Request) {
  return { sub: req.admin?.sub ?? '', email: req.admin?.email ?? 'admin' };
}

export function createAdminCommunityController(repos: PublicRepositories) {
  return {
    async overview(_req: Request, res: Response): Promise<void> {
      res.json(await getCommunityOverview(repos));
    },

    async audit(_req: Request, res: Response): Promise<void> {
      res.json({ items: await listAudit(repos, 50) });
    },

    async listFeedback(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(adminFeedbackQuerySchema, req.query);
      res.json(await listAdminFeedback(repos, query));
    },

    async getFeedback(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      res.json(await getAdminFeedback(repos, id));
    },

    async updateFeedback(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      const patch = parseOrThrow(feedbackAdminPatchSchema, req.body);
      res.json(await updateAdminFeedback(repos, id, patch, actor(req)));
    },

    async removeFeedback(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      await deleteAdminFeedback(repos, id, actor(req));
      res.status(204).end();
    },

    async listDiscussions(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(adminDiscussionQuerySchema, req.query);
      res.json(await listAdminDiscussions(repos, query));
    },

    async getDiscussion(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      res.json(await getAdminDiscussion(repos, id));
    },

    async updateDiscussion(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      const patch = parseOrThrow(discussionAdminPatchSchema, req.body);
      res.json(await updateAdminDiscussion(repos, id, patch, actor(req)));
    },

    async removeDiscussion(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      await deleteAdminDiscussion(repos, id, actor(req));
      res.status(204).end();
    },

    async createReply(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      const { content } = parseOrThrow(adminReplySchema, req.body);
      res.status(201).json(await createAdminReply(repos, id, content, actor(req)));
    },

    async updateReply(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      const patch = parseOrThrow(replyAdminPatchSchema, req.body);
      res.json(await updateAdminReply(repos, id, patch, actor(req)));
    },

    async removeReply(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      await deleteAdminReply(repos, id, actor(req));
      res.status(204).end();
    },

    async listReports(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(adminReportQuerySchema, req.query);
      res.json(await listAdminReports(repos, query));
    },

    async updateReport(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      const patch = parseOrThrow(reportAdminPatchSchema, req.body);
      res.json(await updateAdminReport(repos, id, patch, actor(req)));
    },
  };
}
