function normalizeOrigin(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export function getAllowedOrigins(): string[] {
  const origins = new Set<string>();
  const primary = process.env.FRONTEND_URL ?? 'http://localhost:3000';
  if (primary.trim()) {
    origins.add(normalizeOrigin(primary));
  }
  for (const entry of (process.env.ALLOWED_ORIGINS ?? '').split(',')) {
    const origin = normalizeOrigin(entry);
    if (origin) {
      origins.add(origin);
    }
  }
  return [...origins];
}

export function getAllowedOriginHosts(): Set<string> {
  const hosts = new Set<string>();
  for (const origin of getAllowedOrigins()) {
    try {
      hosts.add(new URL(origin).host);
    } catch {
      // Ignore malformed entries; they simply never match.
    }
  }
  return hosts;
}
