import { createHmac } from 'node:crypto';
import type { Request } from 'express';

/**
 * Derives a pseudonymous identity for community interactions (appreciation,
 * voting, duplicate detection, ownership checks). Raw IP addresses and user
 * agents are never persisted — only this HMAC digest is stored.
 */
export function communityIdentityKey(req: Request): string {
  const secret =
    process.env.COMMUNITY_IDENTITY_SECRET ??
    process.env.JWT_ACCESS_SECRET ??
    'community-identity-dev-secret';
  const ip = req.ip ?? 'unknown';
  const userAgent = req.headers['user-agent'] ?? '';
  return createHmac('sha256', secret).update(`${ip}|${userAgent}`).digest('hex');
}

export function normalizeTitleKey(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 200);
}
