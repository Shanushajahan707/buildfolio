import type { Request, Response } from 'express';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import { getProjectComparison } from '../usecases/comparison.usecase.js';
import { comparisonQuerySchema, parseOrThrow } from '../validators/index.js';

export function createPublicComparisonController(
  projects: ProjectRepository,
  tours: TourRepository,
  playgrounds: PlaygroundRepository,
  learningPaths: LearningPathRepository,
) {
  return {
    async projects(req: Request, res: Response): Promise<void> {
      const { slugs } = parseOrThrow(comparisonQuerySchema, req.query);
      res.json(
        await getProjectComparison(
          { projects, tours, playgrounds, learningPaths },
          slugs,
        ),
      );
    },
  };
}
