import type { Request, Response } from 'express';
import type { PublicRepositories } from '../repositories/index.js';
import {
  getProjectArchitecture,
  updateProjectArchitecture,
} from '../usecases/architecture-admin.usecase.js';
import {
  architectureSchema,
  parseOrThrow,
  slugParamsSchema,
} from '../validators/index.js';
import type { ArchitectureProfile } from '../entities/architecture.entity.js';

export function createAdminArchitectureController(repos: PublicRepositories) {
  return {
    async detail(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const architecture = await getProjectArchitecture(repos, slug);
      res.json({ architecture });
    },

    async update(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const architecture = parseOrThrow(
        architectureSchema,
        req.body,
      ) as ArchitectureProfile;
      const updated = await updateProjectArchitecture(repos, slug, architecture);
      res.json({ architecture: updated });
    },
  };
}
