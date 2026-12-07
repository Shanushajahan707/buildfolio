import type { Request, Response } from 'express';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import {
  getPublicProjectStatus,
  getPublicStatusOverview,
} from '../usecases/public-monitoring.usecase.js';
import { parseOrThrow, slugParamsSchema } from '../validators/index.js';

export function createPublicMonitoringController(
  projects: ProjectRepository,
  monitoring: MonitoringRepository,
) {
  const deps = { projects, monitoring };

  return {
    async overview(_req: Request, res: Response): Promise<void> {
      res.json(await getPublicStatusOverview(deps));
    },

    async projectStatus(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(slugParamsSchema, req.params);
      res.json(await getPublicProjectStatus(deps, slug));
    },
  };
}
