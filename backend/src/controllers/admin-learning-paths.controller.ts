import type { Request, Response } from 'express';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import {
  archiveLearningPath,
  createLearningPath,
  deleteLearningPath,
  duplicateLearningPath,
  getLearningPath,
  getLearningPathBySlug,
  listLearningPaths,
  publishLearningPath,
  reorderLearningPaths,
  unpublishLearningPath,
  updateLearningPath,
  type LearningPathAdminDeps,
} from '../usecases/learning-path-admin.usecase.js';
import type { LearningPathWrite } from '../entities/learning-path.entity.js';
import {
  parseOrThrow,
  learningPathIdParamsSchema,
  learningPathParamsSchema,
  learningPathPatchSchema,
  learningPathReorderSchema,
  learningPathWriteSchema,
} from '../validators/index.js';

export function createAdminLearningPathsController(
  projects: ProjectRepository,
  tours: TourRepository,
  playgrounds: PlaygroundRepository,
  learningPaths: LearningPathRepository,
) {
  const deps: LearningPathAdminDeps = {
    projects,
    tours,
    playgrounds,
    learningPaths,
  };

  return {
    async list(_req: Request, res: Response): Promise<void> {
      res.json(await listLearningPaths(deps));
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(learningPathIdParamsSchema, req.params);
      res.json(await getLearningPath(deps, id));
    },

    async detailBySlug(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(learningPathParamsSchema, req.params);
      res.json(await getLearningPathBySlug(deps, slug));
    },

    async create(req: Request, res: Response): Promise<void> {
      const body = parseOrThrow(learningPathWriteSchema, req.body);
      const write: LearningPathWrite = {
        ...body,
        subtitle: body.subtitle ?? undefined,
        description: body.description ?? undefined,
        coverImage: body.coverImage ?? undefined,
        category: body.category ?? undefined,
        audienceLabel: body.audienceLabel ?? undefined,
        estimatedDurationMinutes:
          body.estimatedDurationMinutes ?? undefined,
        seo: body.seo ?? undefined,
      };
      res.status(201).json(await createLearningPath(deps, write));
    },

    async update(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(learningPathIdParamsSchema, req.params);
      const patch = parseOrThrow(learningPathPatchSchema, req.body);
      res.json(await updateLearningPath(deps, id, patch));
    },

    async reorder(req: Request, res: Response): Promise<void> {
      const { order } = parseOrThrow(learningPathReorderSchema, req.body);
      res.json({
        learningPaths: await reorderLearningPaths(deps, order),
      });
    },

    async publish(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(learningPathIdParamsSchema, req.params);
      res.json(await publishLearningPath(deps, id));
    },

    async unpublish(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(learningPathIdParamsSchema, req.params);
      res.json(await unpublishLearningPath(deps, id));
    },

    async archive(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(learningPathIdParamsSchema, req.params);
      res.json(await archiveLearningPath(deps, id));
    },

    async duplicate(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(learningPathIdParamsSchema, req.params);
      res
        .status(201)
        .json(await duplicateLearningPath(deps, id));
    },

    async remove(req: Request, res: Response): Promise<void> {
      const { id } = parseOrThrow(learningPathIdParamsSchema, req.params);
      await deleteLearningPath(deps, id);
      res.status(204).end();
    },
  };
}
