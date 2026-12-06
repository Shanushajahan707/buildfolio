import { adminRequest } from "./client";
import type {
  InternalLinkReport,
  ProjectSeo,
  SeoInsights,
  SeoOverview,
  SeoProjectDetail,
  SeoProjectRow,
} from "@/types/admin";

export interface SeoListOptions {
  q?: string;
  severity?: "critical" | "warning" | "suggestion" | "none";
  sort?: "score-asc" | "score-desc" | "issues" | "title";
  eligibleOnly?: boolean;
}

export function getSeoOverview(): Promise<{ overview: SeoOverview; generatedAt: string }> {
  return adminRequest("/seo/overview");
}

export async function listSeoProjects(
  options: SeoListOptions = {},
): Promise<SeoProjectRow[]> {
  const params = new URLSearchParams();
  if (options.q) params.set("q", options.q);
  if (options.severity) params.set("severity", options.severity);
  if (options.sort) params.set("sort", options.sort);
  if (options.eligibleOnly !== undefined) {
    params.set("eligibleOnly", options.eligibleOnly ? "true" : "false");
  }
  const query = params.toString();
  const body = await adminRequest<{ items: SeoProjectRow[] }>(
    `/seo/projects${query ? `?${query}` : ""}`,
  );
  return body.items;
}

export function getSeoProject(slug: string): Promise<SeoProjectDetail> {
  return adminRequest<SeoProjectDetail>(
    `/seo/projects/${encodeURIComponent(slug)}`,
  );
}

export function updateProjectSeo(
  slug: string,
  patch: ProjectSeo,
): Promise<SeoProjectDetail> {
  return adminRequest<SeoProjectDetail>(
    `/seo/projects/${encodeURIComponent(slug)}`,
    { method: "PATCH", body: JSON.stringify(patch) },
  );
}

export function runSeoAudit(): Promise<{ audited: number; eligible: number; generatedAt: string }> {
  return adminRequest("/seo/audit/run", { method: "POST" });
}

export async function getSeoInternalLinks(): Promise<{
  items: InternalLinkReport[];
  generatedAt: string;
}> {
  return adminRequest("/seo/internal-links");
}

export function getSeoInsights(): Promise<SeoInsights> {
  return adminRequest("/seo/insights");
}
