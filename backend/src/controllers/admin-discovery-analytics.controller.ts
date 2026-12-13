import type { Request, Response } from 'express';
import type { AnalyticsRepository } from '../repositories/analytics.repository.js';
import {
  getDiscoveryAnalyticsBreakdown,
  getDiscoveryAnalyticsOverview,
} from '../usecases/discovery-analytics.usecase.js';
import { analyticsRangeQuerySchema, parseOrThrow } from '../validators/index.js';

export function createAdminDiscoveryAnalyticsController(
  analytics: AnalyticsRepository,
) {
  const deps = { analytics };

  return {
    async overview(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getDiscoveryAnalyticsOverview(deps, query));
    },

    async breakdown(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getDiscoveryAnalyticsBreakdown(deps, query));
    },
  };
}
