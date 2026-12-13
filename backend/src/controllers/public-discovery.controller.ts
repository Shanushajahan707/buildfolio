import type { Request, Response } from 'express';
import type { DiscoveryRepository } from '../repositories/discovery.repository.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import {
  getContinueExploring,
  getDiscoveryMetadata,
  getLearningPathRelated,
  getProjectDiscovery,
  getRecommendations,
  type RecommendationDeps,
} from '../usecases/recommendation.usecase.js';
import {
  continueExploringQuerySchema,
  discoveryRelatedParamsSchema,
  parseOrThrow,
  recommendationsRequestSchema,
} from '../validators/index.js';

export function createPublicDiscoveryController(
  projects: ProjectRepository,
  learningPaths: LearningPathRepository,
  tours: TourRepository,
  playgrounds: PlaygroundRepository,
  discovery?: DiscoveryRepository,
) {
  const deps: RecommendationDeps = {
    projects,
    learningPaths,
    tours,
    playgrounds,
    ...(discovery ? { discovery } : {}),
  };

  return {
    async metadata(_req: Request, res: Response): Promise<void> {
      res.json(await getDiscoveryMetadata(deps));
    },

    async recommendations(req: Request, res: Response): Promise<void> {
      const body = parseOrThrow(recommendationsRequestSchema, req.body ?? {});
      res.set('Cache-Control', 'no-store');
      res.json(await getRecommendations(deps, body));
    },

    async continueExploring(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(continueExploringQuerySchema, req.query);
      res.set('Cache-Control', 'no-store');
      res.json(await getContinueExploring(deps, query));
    },

    async projectDiscovery(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(discoveryRelatedParamsSchema, req.params);
      res.json(await getProjectDiscovery(deps, slug));
    },

    async learningPathRelated(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(discoveryRelatedParamsSchema, req.params);
      res.json(await getLearningPathRelated(deps, slug));
    },
  };
}
