import type { Request, Response } from 'express';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import {
  getPublicProjectPlayground,
  listPublicProjectPlaygrounds,
  type PublicPlaygroundDeps,
} from '../usecases/public-playground.usecase.js';
import {
  executePlaygroundEndpoint,
  type PlaygroundExecuteInput,
} from '../usecases/playground-execute.usecase.js';
import {
  parseOrThrow,
  playgroundExecuteSchema,
  playgroundParamsSchema,
  slugParamsSchema,
} from '../validators/index.js';

export function createPublicPlaygroundsController(
  projects: ProjectRepository,
  playgrounds: PlaygroundRepository,
) {
  const deps: PublicPlaygroundDeps = { projects, playgrounds };

  return {
    async list(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await listPublicProjectPlaygrounds(deps, slug));
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug, playgroundSlug } = parseOrThrow(
        playgroundParamsSchema,
        req.params,
      );
      res.json(await getPublicProjectPlayground(deps, slug, playgroundSlug));
    },

    async execute(req: Request, res: Response): Promise<void> {
      const { slug, playgroundSlug } = parseOrThrow(
        playgroundParamsSchema,
        req.params,
      );
      const body = parseOrThrow(playgroundExecuteSchema, req.body);
      const input: PlaygroundExecuteInput = {
        moduleId: body.moduleId,
        endpointId: body.endpointId,
        params: body.params,
        body: body.body,
      };
      res.set('Cache-Control', 'no-store');
      res.json(await executePlaygroundEndpoint(deps, slug, playgroundSlug, input));
    },
  };
}
