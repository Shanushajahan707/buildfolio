import type { Response } from 'express';
import type { AuthTokenPair } from '../entities/admin.entity.js';
import { ACCESS_TOKEN_TTL_SECONDS, REFRESH_TOKEN_TTL_MS } from '../providers/token.provider.js';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '../middlewares/auth.middleware.js';

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

function refreshCookiePath(): string {
  return process.env.AUTH_REFRESH_COOKIE_PATH ?? '/api/admin/auth';
}

function baseCookieOptions() {
  return {
    httpOnly: true,
    // Admin traffic is same-origin via the frontend's /api-proxy rewrite, so Lax
    // suffices in production and gives defense-in-depth against cross-site sends.
    sameSite: 'lax' as const,
    secure: isProduction(),
  };
}

export function setAuthCookies(res: Response, tokens: AuthTokenPair): void {
  res.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...baseCookieOptions(),
    path: '/',
    maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
  });
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseCookieOptions(),
    path: refreshCookiePath(),
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE, { ...baseCookieOptions(), path: '/' });
  res.clearCookie(REFRESH_COOKIE, {
    ...baseCookieOptions(),
    path: refreshCookiePath(),
  });
}
