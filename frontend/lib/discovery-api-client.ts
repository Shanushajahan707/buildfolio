import type {
  DiscoveryRecommendations,
  VisitorDiscoveryPreferences,
} from "@/types/discovery";

const API_PROXY = "/api-proxy";
const REQUEST_TIMEOUT_MS = 8000;

async function clientPost<T>(path: string, body: unknown): Promise<T | null> {
  try {
    const response = await fetch(`${API_PROXY}/public${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export interface RecommendationsRequestBody {
  preferences: VisitorDiscoveryPreferences;
  context?: { recentProjectSlugs?: string[] };
}

export function fetchRecommendations(
  body: RecommendationsRequestBody,
): Promise<DiscoveryRecommendations | null> {
  return clientPost<DiscoveryRecommendations>(
    "/discovery/recommendations",
    body,
  );
}

export function fetchContinueExploring(query: {
  project?: string;
  learningPath?: string;
  tour?: string;
  playground?: string;
  recent?: string[];
}): Promise<DiscoveryRecommendations | null> {
  const params = new URLSearchParams();
  if (query.project) params.set("project", query.project);
  if (query.learningPath) params.set("learningPath", query.learningPath);
  if (query.tour) params.set("tour", query.tour);
  if (query.playground) params.set("playground", query.playground);
  if (query.recent && query.recent.length > 0) {
    params.set("recent", query.recent.join(","));
  }
  const suffix = params.size > 0 ? `?${params.toString()}` : "";
  return (async () => {
    try {
      const response = await fetch(
        `${API_PROXY}/public/discovery/continue-exploring${suffix}`,
        { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
      );
      if (!response.ok) return null;
      return (await response.json()) as DiscoveryRecommendations;
    } catch {
      return null;
    }
  })();
}
