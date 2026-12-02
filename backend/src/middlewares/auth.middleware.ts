import type { NextFunction, Request, Response } from 'express';
import type { TokenService } from '../entities/admin.entity.js';
import { AppError } from '../utils/app-error.js';

export const ACCESS_COOKIE = 'pu_at';
export const REFRESH_COOKIE = 'pu_rt';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      admin?: { sub: string; email: string; role: 'admin' };
    }
  }
}

export function createRequireAdmin(tokens: TokenService) {
  return function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
    const header = req.headers.authorization;
    const cookieToken = req.cookies?.[ACCESS_COOKIE];
    const bearerToken = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    const token = cookieToken ?? bearerToken;

    if (!token) {
      next(new AppError(401, 'Authentication required', 'AUTH_REQUIRED'));
      return;
    }

    try {
      req.admin = tokens.verifyAccessToken(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}
