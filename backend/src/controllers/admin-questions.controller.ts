import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import {
  createQuestionTemplate,
  deleteProjectAnswer,
  deleteQuestionTemplate,
  listProjectAnswers,
  listQuestionTemplates,
  updateQuestionTemplate,
  upsertProjectAnswer,
} from '../usecases/admin-questions.usecase.js';
import { parseOrThrow } from '../validators/index.js';
import {
  answerParamsSchema,
  projectAnswerSchema,
  questionKeyParamsSchema,
  questionTemplatePatchSchema,
  questionTemplateWriteSchema,
  questionTemplatesQuerySchema,
  slugParamsSchema,
} from '../validators/index.js';
import type { QuestionTemplateStatus } from '../entities/question.entity.js';

export function createAdminQuestionsController(publicRepos: PublicRepositories) {
  return {
    async listTemplates(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(questionTemplatesQuerySchema, req.query);
      res.json({
        items: await listQuestionTemplates(
          publicRepos,
          query.status as QuestionTemplateStatus | undefined,
        ),
      });
    },

    async createTemplate(req: Request, res: Response): Promise<void> {
      const body = parseOrThrow(questionTemplateWriteSchema, req.body);
      res.status(201).json(await createQuestionTemplate(publicRepos, body));
    },

    async updateTemplate(req: Request, res: Response): Promise<void> {
      const { key } = parseOrThrow(questionKeyParamsSchema, req.params);
      const patch = parseOrThrow(questionTemplatePatchSchema, req.body);
      res.json(await updateQuestionTemplate(publicRepos, key, patch));
    },

    async removeTemplate(req: Request, res: Response): Promise<void> {
      const { key } = parseOrThrow(questionKeyParamsSchema, req.params);
      await deleteQuestionTemplate(publicRepos, key);
      res.status(204).end();
    },

    async listAnswers(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json({ items: await listProjectAnswers(publicRepos, slug) });
    },

    async upsertAnswer(req: Request, res: Response): Promise<void> {
      const { slug, templateKey } = parseOrThrow(answerParamsSchema, req.params);
      const { value } = parseOrThrow(projectAnswerSchema, req.body);
      res.json(await upsertProjectAnswer(publicRepos, slug, templateKey, value));
    },

    async removeAnswer(req: Request, res: Response): Promise<void> {
      const { slug, templateKey } = parseOrThrow(answerParamsSchema, req.params);
      await deleteProjectAnswer(publicRepos, slug, templateKey);
      res.status(204).end();
    },
  };
}
