import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import {
  communityActor,
  createContentReport,
  deleteDiscussion,
  deleteFeedback,
  deleteReply,
  getAppreciation,
  getDiscussion,
  listProjectDiscussions,
  listProjectFeedback,
  submitDiscussion,
  submitFeedback,
  submitReply,
  toggleAppreciation,
  toggleFeedbackVote,
  updateOwnDiscussion,
  updateOwnFeedback,
  updateOwnReply,
} from '../usecases/community-public.usecase.js';
import { parseOrThrow } from '../validators/index.js';
import {
  communityIdParamsSchema,
  discussionCreateSchema,
  discussionUpdateSchema,
  feedbackCreateSchema,
  feedbackUpdateSchema,
  publicDiscussionQuerySchema,
  publicFeedbackQuerySchema,
  replyCreateSchema,
  replyUpdateSchema,
  reportCreateSchema,
} from '../validators/index.js';
import { slugParamsSchema } from '../validators/index.js';

export function createPublicCommunityController(repos: PublicRepositories) {
  return {
    async listFeedback(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const query = parseOrThrow(publicFeedbackQuerySchema, req.query);
      res.json(await listProjectFeedback(repos, slug, query, communityActor(req)));
    },

    async submitFeedback(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const body = parseOrThrow(feedbackCreateSchema, req.body);
      const result = await submitFeedback(repos, slug, body, communityActor(req));
      res.status(201).json(result);
    },

    async updateFeedback(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      const body = parseOrThrow(feedbackUpdateSchema, req.body);
      const updated = await updateOwnFeedback(repos, id, body, communityActor(req));
      res.json({ id: updated.id, moderation: updated.moderation });
    },

    async removeFeedback(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      await deleteFeedback(repos, id, communityActor(req));
      res.status(204).end();
    },

    async listDiscussions(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const query = parseOrThrow(publicDiscussionQuerySchema, req.query);
      res.json(await listProjectDiscussions(repos, slug, query, communityActor(req)));
    },

    async submitDiscussion(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const body = parseOrThrow(discussionCreateSchema, req.body);
      const result = await submitDiscussion(repos, slug, body, communityActor(req));
      res.status(201).json(result);
    },

    async getDiscussion(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      res.json(await getDiscussion(repos, id, communityActor(req)));
    },

    async updateDiscussion(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      const body = parseOrThrow(discussionUpdateSchema, req.body);
      const updated = await updateOwnDiscussion(repos, id, body, communityActor(req));
      res.json({ id: updated.id, moderation: updated.moderation });
    },

    async removeDiscussion(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      await deleteDiscussion(repos, id, communityActor(req));
      res.status(204).end();
    },

    async submitReply(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      const body = parseOrThrow(replyCreateSchema, req.body);
      const result = await submitReply(repos, id, body, communityActor(req));
      res.status(201).json(result);
    },

    async updateReply(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      const body = parseOrThrow(replyUpdateSchema, req.body);
      const updated = await updateOwnReply(repos, id, body, communityActor(req));
      res.json({ id: updated.id, moderation: updated.moderation });
    },

    async removeReply(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      await deleteReply(repos, id, communityActor(req));
      res.status(204).end();
    },

    async getAppreciation(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await getAppreciation(repos, slug, communityActor(req)));
    },

    async toggleAppreciation(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await toggleAppreciation(repos, slug, communityActor(req)));
    },

    async toggleVote(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(communityIdParamsSchema, req.params);
      res.json(await toggleFeedbackVote(repos, id, communityActor(req)));
    },

    async createReport(req: Request, res: Response): Promise<void> {
      const body = parseOrThrow(reportCreateSchema, req.body);
      const result = await createContentReport(repos, body, communityActor(req));
      res.status(result.duplicate ? 200 : 201).json(result);
    },
  };
}
