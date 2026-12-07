import { cacheLife } from "next/cache";
import type {
  PublicDocsIndex,
  PublicDocsPage,
} from "@/types/documentation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const PUBLIC_BASE = `${API_URL}/api/public`;
const REQUEST_TIMEOUT_MS = 8000;
const MAX_ATTEMPTS = 2;

const PUBLIC_CACHE_LIFE: { stale: number; revalidate: number; expire: number } =
  process.env.NODE_ENV === "production"
    ? { stale: 300, revalidate: 60, expire: 3600 }
    : { stale: 15, revalidate: 15, expire: 60 };

async function apiGet<T>(path: string): Promise<T | null> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(`${PUBLIC_BASE}${path}`, {
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (response.ok) {
        return (await response.json()) as T;
      }
      if (response.status < 500) {
        return null;
      }
    } catch {
      // Network error or timeout — retry once below.
    }
    if (attempt < MAX_ATTEMPTS - 1) {
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
  return null;
}

export async function getProjectDocsIndex(
  slug: string,
): Promise<PublicDocsIndex | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  return apiGet<PublicDocsIndex>(
    `/projects/${encodeURIComponent(slug)}/docs`,
  );
}

export async function getProjectDocsPage(
  slug: string,
  pageSlug: string,
): Promise<PublicDocsPage | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  return apiGet<PublicDocsPage>(
    `/projects/${encodeURIComponent(slug)}/docs/${encodeURIComponent(pageSlug)}`,
  );
}

