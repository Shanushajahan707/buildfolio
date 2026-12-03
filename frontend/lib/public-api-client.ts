import type { PublicProjectSummary } from "@/types/project";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const PAGE_SIZE = 24;
const REQUEST_TIMEOUT_MS = 8000;

interface ApiSummary {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  shortDescription: string;
  category: PublicProjectSummary["category"];
  status: PublicProjectSummary["status"];
  technologies: PublicProjectSummary["technologies"];
  accentColor: string;
  isFeatured: boolean;
  displayOrder: number;
  publishedAt: string | null;
}

interface ProjectsPageResponse {
  items: ApiSummary[];
  nextCursor: string | null;
}

export interface ClientProjectsPage {
  items: PublicProjectSummary[];
  nextCursor: string | null;
}

export async function fetchPublicProjectsPage(
  cursor: string,
): Promise<ClientProjectsPage | null> {
  try {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), cursor });
    const response = await fetch(`${API_URL}/api/public/projects?${params}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as ProjectsPageResponse;
    return {
      items: data.items.map((item) => ({
        ...item,
        publishedAt: item.publishedAt ?? "",
      })),
      nextCursor: data.nextCursor,
    };
  } catch {
    return null;
  }
}
