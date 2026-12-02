import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import { listPublicQuestionTemplates } from '../usecases/public-questions.usecase.js';

export function createPublicQuestionsController(repos: PublicRepositories) {
  return {
    async listTemplates(_req: Request, res: Response): Promise<void> {
      res.json({ items: await listPublicQuestionTemplates(repos) });
    },
  };
}
