import { cacheLife } from "next/cache";
import type {
  DiscoveryMetadata,
  LearningPathRelated,
  ProjectDiscovery,
} from "@/types/discovery";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const PUBLIC_BASE = `${API_URL}/api/public`;
const REQUEST_TIMEOUT_MS = 8000;
const MAX_ATTEMPTS = 2;

const DISCOVERY_CACHE_LIFE: { stale: number; revalidate: number; expire: number } =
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

export async function getDiscoveryMetadata(): Promise<DiscoveryMetadata | null> {
  "use cache";
  cacheLife(DISCOVERY_CACHE_LIFE);
  return apiGet<DiscoveryMetadata>("/discovery/metadata");
}

export async function getProjectDiscovery(
  slug: string,
): Promise<ProjectDiscovery | null> {
  "use cache";
  cacheLife(DISCOVERY_CACHE_LIFE);
  return apiGet<ProjectDiscovery>(
    `/projects/${encodeURIComponent(slug)}/discovery`,
  );
}

export async function getLearningPathRelated(
  slug: string,
): Promise<LearningPathRelated | null> {
  "use cache";
  cacheLife(DISCOVERY_CACHE_LIFE);
  return apiGet<LearningPathRelated>(
    `/learning-paths/${encodeURIComponent(slug)}/related`,
  );
}
