import type { Request, Response } from 'express';
import type { AnalyticsReportDeps } from '../usecases/analytics-report.usecase.js';
import {
  exportAnalyticsEventsCsv,
  getAnalyticsDiscovery,
  getAnalyticsEngagement,
  getAnalyticsOverview,
  getAnalyticsProjects,
  getAnalyticsTraffic,
  listAnalyticsDailyAggregates,
  listAnalyticsEvents,
  runAnalyticsMaintenance,
} from '../usecases/analytics-report.usecase.js';
import { parseOrThrow, analyticsRangeQuerySchema } from '../validators/index.js';

export function createAdminAnalyticsController(deps: AnalyticsReportDeps) {
  return {
    async overview(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getAnalyticsOverview(deps, query));
    },

    async traffic(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getAnalyticsTraffic(deps, query));
    },

    async projects(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getAnalyticsProjects(deps, query));
    },

    async discovery(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getAnalyticsDiscovery(deps, query));
    },

    async engagement(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await getAnalyticsEngagement(deps, query));
    },

    async events(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await listAnalyticsEvents(deps, query));
    },

    async daily(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      res.json(await listAnalyticsDailyAggregates(deps, query));
    },

    async exportCsv(req: Request, res: Response): Promise<void> {
      const query = parseOrThrow(analyticsRangeQuerySchema, req.query);
      const { csv, filename, count } = await exportAnalyticsEventsCsv(deps, query);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Analytics-Row-Count', String(count));
      res.send(csv);
    },

    async maintenance(_req: Request, res: Response): Promise<void> {
      res.json(await runAnalyticsMaintenance(deps));
    },
  };
}
