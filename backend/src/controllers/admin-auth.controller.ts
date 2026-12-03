import type { Request, Response } from 'express';
import type { AuthDeps } from '../usecases/admin-auth.usecase.js';
import {
  changePassword,
  getAdminProfile,
  login,
  logout,
  refreshSession,
} from '../usecases/admin-auth.usecase.js';
import { clearAuthCookies, setAuthCookies } from '../utils/auth-cookies.js';
import { REFRESH_COOKIE } from '../middlewares/auth.middleware.js';
import { AppError } from '../utils/app-error.js';
import { parseOrThrow } from '../validators/index.js';
import { changePasswordSchema, loginSchema } from '../validators/admin.validator.js';

function requireRefreshToken(req: Request): string {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) {
    throw new AppError(401, 'Session expired', 'AUTH_SESSION_EXPIRED');
  }
  return token;
}

export function createAdminAuthController(deps: AuthDeps) {
  return {
    async login(req: Request, res: Response): Promise<void> {
      const credentials = parseOrThrow(loginSchema, req.body);
      const result = await login(deps, credentials);
      setAuthCookies(res, result.tokens);
      res.json({ admin: result.admin });
    },

    async refresh(req: Request, res: Response): Promise<void> {
      const result = await refreshSession(deps, requireRefreshToken(req));
      setAuthCookies(res, result.tokens);
      res.json({ admin: result.admin });
    },

    async logout(req: Request, res: Response): Promise<void> {
      const token = req.cookies?.[REFRESH_COOKIE];
      if (token) {
        await logout(deps, token);
      }
      clearAuthCookies(res);
      res.json({ ok: true });
    },

    async changePassword(req: Request, res: Response): Promise<void> {
      const adminId = req.admin?.sub;
      if (!adminId) {
        throw new AppError(401, 'Authentication required', 'AUTH_REQUIRED');
      }
      const input = parseOrThrow(changePasswordSchema, req.body);
      await changePassword(deps, adminId, input);
      res.json({ ok: true });
    },

    async me(req: Request, res: Response): Promise<void> {
      const adminId = req.admin?.sub;
      if (!adminId) {
        throw new AppError(401, 'Authentication required', 'AUTH_REQUIRED');
      }
      res.json({ admin: await getAdminProfile(deps, adminId) });
    },
  };
}
