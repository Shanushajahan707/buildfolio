const DEFAULT_SITE_URL = 'http://localhost:3000';
export const SITE_NAME = 'Project Universe';

/**
 * Public-facing site origin used for canonical URLs, sitemap entries, and
 * absolute social image URLs. `PUBLIC_SITE_URL` wins when set (it should match
 * the deployed frontend domain); `FRONTEND_URL` is the fallback because it
 * already holds the frontend origin for CORS/origin checks.
 */
export function getPublicSiteUrl(): string {
  const raw = process.env.PUBLIC_SITE_URL ?? process.env.FRONTEND_URL ?? DEFAULT_SITE_URL;
  try {
    const url = new URL(raw);
    return `${url.protocol}//${url.host}`;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/**
 * Origins that absolute canonical/social URLs are allowed to point at.
 * Includes FRONTEND_URL, PUBLIC_SITE_URL, and any comma-separated origins in
 * SEO_ALLOWED_ORIGINS for edge cases (e.g. a www variant or preview domain).
 */
export function getAllowedSiteOrigins(): Set<string> {
  const origins = new Set<string>();
  for (const raw of [
    process.env.FRONTEND_URL,
    process.env.PUBLIC_SITE_URL,
    ...(process.env.SEO_ALLOWED_ORIGINS?.split(',') ?? []),
  ]) {
    if (!raw) continue;
    try {
      origins.add(new URL(raw.trim()).origin);
    } catch {
      // Ignore malformed entries.
    }
  }
  origins.add(new URL(getPublicSiteUrl()).origin);
  return origins;
}

export function isAllowedAbsoluteUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Canonical URLs must either be site-relative paths or absolute http(s) URLs
 * on an approved site origin. Prevents canonical hijacking to arbitrary hosts.
 */
export function isAllowedCanonicalUrl(value: string): boolean {
  if (value.startsWith('/')) {
    return !value.startsWith('//');
  }
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return false;
    }
    return getAllowedSiteOrigins().has(url.origin);
  } catch {
    return false;
  }
}

export function absolutizeSitePath(value: string, siteUrl = getPublicSiteUrl()): string {
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value;
  }
  return `${siteUrl}${value.startsWith('/') ? value : `/${value}`}`;
}
