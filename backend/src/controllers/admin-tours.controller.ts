import type { Request, Response } from 'express';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import {
  archiveProjectTour,
  createProjectTour,
  deleteProjectTour,
  getProjectTour,
  listProjectTours,
  publishProjectTour,
  reorderProjectTours,
  unpublishProjectTour,
  updateProjectTour,
  type TourAdminDeps,
} from '../usecases/tour-admin.usecase.js';
import type { ProjectTourWrite } from '../entities/tour.entity.js';
import {
  parseOrThrow,
  slugParamsSchema,
  tourIdParamsSchema,
  tourPatchSchema,
  tourReorderSchema,
  tourWriteSchema,
} from '../validators/index.js';

export function createAdminToursController(
  projects: ProjectRepository,
  tours: TourRepository,
) {
  const deps: TourAdminDeps = { projects, tours };

  return {
    async list(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await listProjectTours(deps, slug));
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug, tourId } = parseOrThrow(tourIdParamsSchema, req.params);
      res.json(await getProjectTour(deps, slug, tourId));
    },

    async create(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const body = parseOrThrow(tourWriteSchema, req.body);
      const write: ProjectTourWrite = {
        ...body,
        subtitle: body.subtitle ?? undefined,
        description: body.description ?? undefined,
        coverImage: body.coverImage ?? undefined,
        estimatedDurationMinutes: body.estimatedDurationMinutes ?? undefined,
        audienceLabel: body.audienceLabel ?? undefined,
      };
      res.status(201).json(await createProjectTour(deps, slug, write));
    },

    async update(req: Request, res: Response): Promise<void> {
      const { slug, tourId } = parseOrThrow(tourIdParamsSchema, req.params);
      const patch = parseOrThrow(tourPatchSchema, req.body);
      res.json(await updateProjectTour(deps, slug, tourId, patch));
    },

    async reorder(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      const { order } = parseOrThrow(tourReorderSchema, req.body);
      res.json({ tours: await reorderProjectTours(deps, slug, order) });
    },

    async publish(req: Request, res: Response): Promise<void> {
      const { slug, tourId } = parseOrThrow(tourIdParamsSchema, req.params);
      res.json(await publishProjectTour(deps, slug, tourId));
    },

    async unpublish(req: Request, res: Response): Promise<void> {
      const { slug, tourId } = parseOrThrow(tourIdParamsSchema, req.params);
      res.json(await unpublishProjectTour(deps, slug, tourId));
    },

    async archive(req: Request, res: Response): Promise<void> {
      const { slug, tourId } = parseOrThrow(tourIdParamsSchema, req.params);
      res.json(await archiveProjectTour(deps, slug, tourId));
    },

    async remove(req: Request, res: Response): Promise<void> {
      const { slug, tourId } = parseOrThrow(tourIdParamsSchema, req.params);
      await deleteProjectTour(deps, slug, tourId);
      res.status(204).end();
    },
  };
}
