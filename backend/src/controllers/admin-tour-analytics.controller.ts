import type { Request, Response } from 'express';
import type { TourAnalyticsDeps } from '../usecases/tour-analytics.usecase.js';
import {
  getTourAnalyticsCompare,
  getTourAnalyticsDetail,
  getTourAnalyticsOverview,
  getTourAnalyticsPerformance,
  getTourAnalyticsTimeline,
  getTourResourceEngagement,
} from '../usecases/tour-analytics.usecase.js';
import {
  parseOrThrow,
  analyticsRangeQuerySchema,
  tourCompareQuerySchema,
  tourParamsSchema,
  tourPerformanceQuerySchema,
} from '../validators/index.js';

export function createAdminTourAnalyticsController(deps: TourAnalyticsDeps) {
  return {
    async overview(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getTourAnalyticsOverview(deps, query));
    },

    async timeline(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getTourAnalyticsTimeline(deps, query));
    },

    async performance(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(tourPerformanceQuerySchema, req.query);
      res.json(await getTourAnalyticsPerformance(deps, query));
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { slug, tourSlug } = parseOrThrow(tourParamsSchema, req.params);
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getTourAnalyticsDetail(deps, slug, tourSlug, query));
    },

    async compare(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(tourCompareQuerySchema, req.query);
      res.json(await getTourAnalyticsCompare(deps, query));
    },

    async resources(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getTourResourceEngagement(deps, query));
    },
  };
}
