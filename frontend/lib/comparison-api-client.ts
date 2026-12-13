const API_PROXY = "/api-proxy";
const REQUEST_TIMEOUT_MS = 8000;

import type { ProjectComparison } from "@/types/comparison";

export async function fetchProjectComparison(
  slugs: string[],
): Promise<ProjectComparison | null> {
  if (slugs.length < 2) {
    return null;
  }
  try {
    const params = new URLSearchParams({ slugs: slugs.join(",") });
    const response = await fetch(
      `${API_PROXY}/public/comparisons/projects?${params.toString()}`,
      { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    );
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as ProjectComparison;
  } catch {
    return null;
  }
}
