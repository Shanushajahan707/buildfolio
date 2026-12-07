import { cacheLife } from "next/cache";
import type { PublicProjectStatus, PublicStatusOverview } from "@/types/monitoring";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const PUBLIC_BASE = `${API_URL}/api/public`;
const REQUEST_TIMEOUT_MS = 8000;
const MAX_ATTEMPTS = 2;

const STATUS_CACHE_LIFE: { stale: number; revalidate: number; expire: number } =
  process.env.NODE_ENV === "production"
    ? { stale: 60, revalidate: 30, expire: 300 }
    : { stale: 15, revalidate: 15, expire: 60 };

async function apiGet<T>(path: string): Promise<T | null> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(`${PUBLIC_BASE}${path}`, {
        next: { revalidate: 30 },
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

export async function getStatusOverview(): Promise<PublicStatusOverview | null> {
  "use cache";
  cacheLife(STATUS_CACHE_LIFE);
  return apiGet<PublicStatusOverview>("/status");
}

export async function getProjectStatus(
  slug: string,
): Promise<PublicProjectStatus | null> {
  "use cache";
  cacheLife(STATUS_CACHE_LIFE);
  return apiGet<PublicProjectStatus>(
    `/projects/${encodeURIComponent(slug)}/status`,
  );
}
