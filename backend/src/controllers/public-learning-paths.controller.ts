import type { Request, Response } from 'express';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import {
  getPublicLearningPath,
  getPublicLearningPathItem,
  listPublicLearningPaths,
  submitLearningAssessment,
  type PublicLearningPathDeps,
} from '../usecases/public-learning-path.usecase.js';
import {
  parseOrThrow,
  learningPathAssessmentParamsSchema,
  learningPathAssessmentSubmitSchema,
  learningPathItemParamsSchema,
  learningPathListQuerySchema,
  learningPathParamsSchema,
} from '../validators/index.js';

export function createPublicLearningPathsController(
  learningPaths: LearningPathRepository,
  projects: ProjectRepository,
  tours: TourRepository,
  playgrounds: PlaygroundRepository,
) {
  const deps: PublicLearningPathDeps = {
    learningPaths,
    projects,
    tours,
    playgrounds,
  };

  return {
    async list(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(learningPathListQuerySchema, req.query);
      res.json(await listPublicLearningPaths(deps, query));
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(learningPathParamsSchema, req.params);
      res.json(await getPublicLearningPath(deps, slug));
    },

    async item(req: Request, res: Response): Promise<void> {
      const { slug, itemId } = parseOrThrow(
        learningPathItemParamsSchema,
        req.params,
      );
      res.json(await getPublicLearningPathItem(deps, slug, itemId));
    },

    async submitAssessment(req: Request, res: Response): Promise<void> {
      const { slug, itemId } = parseOrThrow(
        learningPathAssessmentParamsSchema,
        req.params,
      );
      const body = parseOrThrow(learningPathAssessmentSubmitSchema, req.body);
      res.set('Cache-Control', 'no-store');
      res.json(
        await submitLearningAssessment(deps, slug, itemId, body.answers),
      );
    },
  };
}
