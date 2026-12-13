import type {
  EcosystemGraph,
  EcosystemProjectDetail,
} from "@/types/ecosystem";

const API_PROXY = "/api-proxy";
const REQUEST_TIMEOUT_MS = 8000;

async function clientGet<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_PROXY}/public${path}`, {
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

export function fetchEcosystemGraph(
  apiQuery: string,
): Promise<EcosystemGraph | null> {
  const suffix = apiQuery ? `?${apiQuery}` : "";
  return clientGet<EcosystemGraph>(`/ecosystem/graph${suffix}`);
}

export function fetchEcosystemProject(
  slug: string,
): Promise<EcosystemProjectDetail | null> {
  return clientGet<EcosystemProjectDetail>(
    `/ecosystem/projects/${encodeURIComponent(slug)}`,
  );
}
