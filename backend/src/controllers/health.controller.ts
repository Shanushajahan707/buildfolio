import type { Request, Response } from 'express';

export interface DatabasePingResult {
  ok: boolean;
  latencyMs: number;
}

export function getHealth(_req: Request, res: Response): void {
  res.status(200).json({
    status: 'ok',
    service: 'project-universe-api',
    timestamp: new Date().toISOString(),
  });
}

/**
 * Readiness probe: verifies the process can reach MongoDB. Kept separate
 * from liveness so orchestrators can distinguish "app up" from "app can
 * serve data".
 */
export function createReadinessHandler(
  ping: () => Promise<DatabasePingResult>,
) {
  return async function getReadiness(_req: Request, res: Response): Promise<void> {
    try {
      const result = await ping();
      res.status(result.ok ? 200 : 503).json({
        status: result.ok ? 'ready' : 'not_ready',
        service: 'project-universe-api',
        database: { status: result.ok ? 'up' : 'down', latencyMs: result.latencyMs },
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({
        status: 'not_ready',
        service: 'project-universe-api',
        database: { status: 'down' },
        timestamp: new Date().toISOString(),
      });
    }
  };
}
