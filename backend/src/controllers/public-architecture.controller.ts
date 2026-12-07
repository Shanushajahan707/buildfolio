import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import {
  getPublicArchitectureDiagram,
  getPublicArchitectureIndex,
} from '../usecases/public-architecture.usecase.js';
import {
  architectureDiagramParamsSchema,
  parseOrThrow,
  slugParamsSchema,
} from '../validators/index.js';

export function createPublicArchitectureController(repos: PublicRepositories) {
  return {
    async index(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await getPublicArchitectureIndex(repos, slug));
    },

    async diagram(req: Request, res: Response): Promise<void> {
      const { slug, diagramSlug } = parseOrThrow(
        architectureDiagramParamsSchema,
        req.params,
      );
      res.json(await getPublicArchitectureDiagram(repos, slug, diagramSlug));
    },
  };
}
