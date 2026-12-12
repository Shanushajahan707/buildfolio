import type { Request, Response } from 'express';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import {
  archiveProjectPlayground,
  createProjectPlayground,
  deleteProjectPlayground,
  duplicateProjectPlayground,
  getProjectPlayground,
  listProjectPlaygrounds,
  publishProjectPlayground,
  reorderProjectPlaygrounds,
  unpublishProjectPlayground,
  updateProjectPlayground,
  type PlaygroundAdminDeps,
} from '../usecases/playground-admin.usecase.js';
import type { ProjectPlaygroundWrite } from '../entities/playground.entity.js';
import {
  parseOrThrow,
  playgroundIdParamsSchema,
  playgroundPatchSchema,
  playgroundReorderSchema,
  playgroundWriteSchema,
  slugParamsSchema,
} from '../validators/index.js';

export function createAdminPlaygroundsController(
  projects: ProjectRepository,
  playgrounds: PlaygroundRepository,
) {
  const deps: PlaygroundAdminDeps = { projects, playgrounds };

  return {
    async list(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await listProjectPlaygrounds(deps, slug));
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug, playgroundId } = parseOrThrow(
        playgroundIdParamsSchema,
        req.params,
      );
      res.json(await getProjectPlayground(deps, slug, playgroundId));
    },

    async create(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const body = parseOrThrow(playgroundWriteSchema, req.body);
      const write: ProjectPlaygroundWrite = {
        ...body,
        subtitle: body.subtitle ?? undefined,
        description: body.description ?? undefined,
        coverImage: body.coverImage ?? undefined,
        estimatedDurationMinutes: body.estimatedDurationMinutes ?? undefined,
        audienceLabel: body.audienceLabel ?? undefined,
        demoNotice: body.demoNotice ?? undefined,
      };
      res.status(201).json(await createProjectPlayground(deps, slug, write));
    },

    async update(req: Request, res: Response): Promise<void> {
      const { slug, playgroundId } = parseOrThrow(
        playgroundIdParamsSchema,
        req.params,
      );
      const patch = parseOrThrow(playgroundPatchSchema, req.body);
      res.json(await updateProjectPlayground(deps, slug, playgroundId, patch));
    },

    async reorder(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const { order } = parseOrThrow(playgroundReorderSchema, req.body);
      res.json({
        playgrounds: await reorderProjectPlaygrounds(deps, slug, order),
      });
    },

    async publish(req: Request, res: Response): Promise<void> {
      const { slug, playgroundId } = parseOrThrow(
        playgroundIdParamsSchema,
        req.params,
      );
      res.json(await publishProjectPlayground(deps, slug, playgroundId));
    },

    async unpublish(req: Request, res: Response): Promise<void> {
      const { slug, playgroundId } = parseOrThrow(
        playgroundIdParamsSchema,
        req.params,
      );
      res.json(await unpublishProjectPlayground(deps, slug, playgroundId));
    },

    async archive(req: Request, res: Response): Promise<void> {
      const { slug, playgroundId } = parseOrThrow(
        playgroundIdParamsSchema,
        req.params,
      );
      res.json(await archiveProjectPlayground(deps, slug, playgroundId));
    },

    async duplicate(req: Request, res: Response): Promise<void> {
      const { slug, playgroundId } = parseOrThrow(
        playgroundIdParamsSchema,
        req.params,
      );
      res
        .status(201)
        .json(await duplicateProjectPlayground(deps, slug, playgroundId));
    },

    async remove(req: Request, res: Response): Promise<void> {
      const { slug, playgroundId } = parseOrThrow(
        playgroundIdParamsSchema,
        req.params,
      );
      await deleteProjectPlayground(deps, slug, playgroundId);
      res.status(204).end();
    },
  };
}
