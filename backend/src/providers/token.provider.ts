import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/app-error.js';
import type { AdminRole, TokenService } from '../entities/admin.entity.js';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: AdminRole;
}

function requireSecret(key: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET'): string {
  const value = process.env[key];
  if (!value || value.length < 32) {
    throw new AppError(503, 'Authentication is not configured', 'AUTH_NOT_CONFIGURED');
  }
  return value;
}

function signAccessToken(admin: {
  id: string;
  email: string;
  role: AdminRole;
}): string {
  return jwt.sign(
    { email: admin.email, role: admin.role },
    requireSecret('JWT_ACCESS_SECRET'),
    { subject: admin.id, expiresIn: ACCESS_TOKEN_TTL_SECONDS },
  );
}

function verifyAccessToken(token: string): AccessTokenPayload {
  let payload: jwt.JwtPayload | string;
  try {
    payload = jwt.verify(token, requireSecret('JWT_ACCESS_SECRET'));
  } catch {
    throw new AppError(401, 'Invalid or expired access token', 'AUTH_TOKEN_INVALID');
  }

  if (
    typeof payload === 'string' ||
    typeof payload.sub !== 'string' ||
    typeof payload.email !== 'string' ||
    payload.role !== 'admin'
  ) {
    throw new AppError(401, 'Invalid access token payload', 'AUTH_TOKEN_INVALID');
  }

  return { sub: payload.sub, email: payload.email, role: 'admin' };
}

function generateRefreshToken(): string {
  return randomBytes(48).toString('base64url');
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function refreshTokenExpiresAt(): Date {
  return new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
}

export const tokenService: TokenService = {
  accessTokenTtlSeconds: ACCESS_TOKEN_TTL_SECONDS,
  signAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashToken,
  refreshTokenExpiresAt,
};
