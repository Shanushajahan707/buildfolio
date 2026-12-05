import type { Request, Response } from 'express';
import type { AnalyticsIngestDeps } from '../usecases/analytics-ingest.usecase.js';
import { ingestAnalyticsEvents } from '../usecases/analytics-ingest.usecase.js';
import { parseOrThrow, analyticsIngestSchema } from '../validators/index.js';

export function createAnalyticsController(deps: AnalyticsIngestDeps) {
  return {
    async ingest(req: Request, res: Response): Promise<void> {
      const payload = parseOrThrow(analyticsIngestSchema, req.body ?? {});
      const userAgent = req.headers['user-agent'];
      const result = await ingestAnalyticsEvents(deps, payload, {
        userAgent: typeof userAgent === 'string' ? userAgent : undefined,
      });
      res.status(202).json({ accepted: result.accepted, dropped: result.dropped });
    },
  };
}
