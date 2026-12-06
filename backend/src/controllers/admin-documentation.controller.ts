import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import {
  getProjectDocumentation,
  updateProjectDocumentation,
} from '../usecases/documentation-admin.usecase.js';
import { documentationSchema, parseOrThrow, slugParamsSchema } from '../validators/index.js';
import type { ProjectDocumentation } from '../entities/documentation.entity.js';

export function createAdminDocumentationController(repos: PublicRepositories) {
  return {
    async detail(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const documentation = await getProjectDocumentation(repos, slug);
      res.json({ documentation });
    },

    async update(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const documentation = parseOrThrow(
        documentationSchema,
        req.body,
      ) as ProjectDocumentation;
      const updated = await updateProjectDocumentation(repos, slug, documentation);
      res.json({ documentation: updated });
    },
  };
}
