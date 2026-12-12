import type { Request, Response } from 'express';
import type { LearningPathAnalyticsDeps } from '../usecases/learning-path-analytics.usecase.js';
import {
  getLearningPathAnalyticsDetail,
  getLearningPathAnalyticsOverview,
  getLearningPathAnalyticsPerformance,
} from '../usecases/learning-path-analytics.usecase.js';
import {
  parseOrThrow,
  analyticsRangeQuerySchema,
  learningPathParamsSchema,
  tourPerformanceQuerySchema,
} from '../validators/index.js';

export function createAdminLearningPathAnalyticsController(
  deps: LearningPathAnalyticsDeps,
) {
  return {
    async overview(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getLearningPathAnalyticsOverview(deps, query));
    },

    async performance(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(tourPerformanceQuerySchema, req.query);
      res.json(await getLearningPathAnalyticsPerformance(deps, query));
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug } = parseOrThrow(learningPathParamsSchema, req.params);
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getLearningPathAnalyticsDetail(deps, slug, query));
    },
  };
}
