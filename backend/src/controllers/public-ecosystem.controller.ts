import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import {
  getEcosystemGraph,
  getEcosystemProject,
} from '../usecases/ecosystem.usecase.js';
import {
  ecosystemGraphQuerySchema,
  parseOrThrow,
  slugParamsSchema,
} from '../validators/index.js';

export function createPublicEcosystemController(repos: PublicRepositories) {
  return {
    async graph(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(ecosystemGraphQuerySchema, req.query);
      res.json(await getEcosystemGraph(repos.projects, query));
    },

    async project(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await getEcosystemProject(repos.projects, slug));
    },
  };
}
