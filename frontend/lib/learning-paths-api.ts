import { cacheLife } from "next/cache";
import type {
  PublicLearningPathDetail,
  PublicLearningPathItemResult,
  PublicLearningPathsListResponse,
} from "@/types/learning-path";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const PUBLIC_BASE = `${API_URL}/api/public`;
const REQUEST_TIMEOUT_MS = 8000;
const MAX_ATTEMPTS = 2;

const PATH_CACHE_LIFE: { stale: number; revalidate: number; expire: number } =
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

export interface LearningPathsQuery {
  q?: string;
  category?: string;
  difficulty?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export async function getLearningPaths(
  query: LearningPathsQuery = {},
): Promise<PublicLearningPathsListResponse | null> {
  "use cache";
  cacheLife(PATH_CACHE_LIFE);
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.difficulty) params.set("difficulty", query.difficulty);
  if (query.sort) params.set("sort", query.sort);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const suffix = params.size > 0 ? `?${params.toString()}` : "";
  return apiGet<PublicLearningPathsListResponse>(`/learning-paths${suffix}`);
}

export async function getLearningPath(
  slug: string,
): Promise<PublicLearningPathDetail | null> {
  "use cache";
  cacheLife(PATH_CACHE_LIFE);
  return apiGet<PublicLearningPathDetail>(
    `/learning-paths/${encodeURIComponent(slug)}`,
  );
}

export async function getLearningPathItem(
  slug: string,
  itemId: string,
): Promise<PublicLearningPathItemResult | null> {
  "use cache";
  cacheLife(PATH_CACHE_LIFE);
  return apiGet<PublicLearningPathItemResult>(
    `/learning-paths/${encodeURIComponent(slug)}/items/${encodeURIComponent(itemId)}`,
  );
}

