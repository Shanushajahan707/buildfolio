import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { AppError } from '../utils/app-error.js';

interface RateLimitOptions {
  windowMs: number;
  max: number;
  keyFn?: (req: Request) => string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export function createRateLimit(options: RateLimitOptions): RequestHandler {
  const buckets = new Map<string, Bucket>();

  return function rateLimit(req: Request, _res: Response, next: NextFunction): void {
    const key = options.keyFn?.(req) ?? req.ip ?? 'unknown';
    const now = Date.now();
    const bucket = buckets.get(key);

    if (buckets.size > 10000) {
      for (const [bucketKey, entry] of buckets) {
        if (entry.resetAt <= now) {
          buckets.delete(bucketKey);
        }
      }
    }

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (bucket.count >= options.max) {
      next(new AppError(429, 'Too many requests', 'RATE_LIMITED'));
      return;
    }

    bucket.count += 1;
    next();
  };
}
