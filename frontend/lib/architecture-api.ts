import { cacheLife } from "next/cache";
import type {
  PublicArchitectureDiagram,
  PublicArchitectureDiagramPage,
  PublicArchitectureIndex,
} from "@/types/architecture";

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

export async function getProjectArchitectureIndex(
  slug: string,
): Promise<PublicArchitectureIndex | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  return apiGet<PublicArchitectureIndex>(
    `/projects/${encodeURIComponent(slug)}/architecture`,
  );
}

export async function getProjectArchitectureDiagram(
  slug: string,
  diagramSlug: string,
): Promise<PublicArchitectureDiagramPage | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  return apiGet<PublicArchitectureDiagramPage>(
    `/projects/${encodeURIComponent(slug)}/architecture/${encodeURIComponent(diagramSlug)}`,
  );
}

/** Resolve a single diagram for embedding — returns null when unavailable. */
export async function getArchitectureDiagramEmbed(
  slug: string,
  diagramSlug: string,
): Promise<PublicArchitectureDiagram | null> {
  "use cache";
  cacheLife(PUBLIC_CACHE_LIFE);

  const page = await getProjectArchitectureDiagram(slug, diagramSlug);
  return page?.diagram ?? null;
}
