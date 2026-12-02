import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/app-error.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function requireAllowedOrigin(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }

  const allowedOrigin = process.env.FRONTEND_URL ?? 'http://localhost:3000';
  try {
    if (new URL(origin).host === new URL(allowedOrigin).host) {
      next();
      return;
    }
  } catch {
    // fall through to rejection
  }

  next(new AppError(403, 'Origin not allowed', 'FORBIDDEN_ORIGIN'));
}
