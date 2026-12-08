import type { Request, Response } from 'express';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import {
  getPublicProjectTour,
  listPublicProjectTours,
  type PublicTourDeps,
} from '../usecases/public-tour.usecase.js';
import { parseOrThrow, slugParamsSchema, tourParamsSchema } from '../validators/index.js';

export function createPublicToursController(
  projects: ProjectRepository,
  tours: TourRepository,
  monitoring?: MonitoringRepository,
) {
  const deps: PublicTourDeps = { projects, tours, monitoring };

  return {
    async list(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await listPublicProjectTours(deps, slug));
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug, tourSlug } = parseOrThrow(tourParamsSchema, req.params);
      res.json(await getPublicProjectTour(deps, slug, tourSlug));
    },
  };
}
