import { adminRequest } from "./client";
import type { AnalyticsQuery, AnalyticsRangeDto } from "./analytics";

// ----- Phase 24: discovery controls -----

export type DiscoveryOverrideResourceType = "project" | "learning-path";

export interface DiscoveryOverride {
  resourceType: DiscoveryOverrideResourceType;
  slug: string;
  excluded: boolean;
  pinned: boolean;
  priority: number;
  updatedAt: string;
}

export interface DiscoveryWeights {
  technology: number;
  category: number;
  topic: number;
  approach: number;
  difficulty: number;
  contentType: number;
  featured: number;
  editorSelected: number;
  relatedBoost: number;
}

export interface DiscoveryLimitsConfig {
  projectsPerSection: number;
  learningPathsPerSection: number;
  resourcesPerSection: number;
  minScore: number;
}

export interface DiscoveryConfig {
  weights: DiscoveryWeights;
  limits: DiscoveryLimitsConfig;
  updatedAt: string | null;
  isDefault: boolean;
}

export interface DiscoveryOverridePatch {
  excluded?: boolean;
  pinned?: boolean;
  priority?: number;
}

export function listDiscoveryOverrides(): Promise<{ items: DiscoveryOverride[] }> {
  return adminRequest("/discovery/overrides");
}

export function upsertDiscoveryOverride(
  resourceType: DiscoveryOverrideResourceType,
  slug: string,
  patch: DiscoveryOverridePatch,
): Promise<DiscoveryOverride> {
  return adminRequest(
    `/discovery/overrides/${resourceType}/${encodeURIComponent(slug)}`,
    { method: "PUT", body: JSON.stringify(patch) },
  );
}

export function deleteDiscoveryOverride(
  resourceType: DiscoveryOverrideResourceType,
  slug: string,
): Promise<void> {
  return adminRequest(
    `/discovery/overrides/${resourceType}/${encodeURIComponent(slug)}`,
    { method: "DELETE" },
  );
}

export function getDiscoveryConfig(): Promise<DiscoveryConfig> {
  return adminRequest("/discovery/config");
}

export function saveDiscoveryConfig(input: {
  weights?: Partial<DiscoveryWeights>;
  limits?: Partial<DiscoveryLimitsConfig>;
}): Promise<DiscoveryConfig> {
  return adminRequest("/discovery/config", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

// ----- Phase 24: discovery analytics -----

export interface DiscoveryAnalyticsCount {
  key: string;
  impressions: number;
  clicks: number;
  sessions: number;
}

export interface DiscoveryAnalyticsOverview {
  range: AnalyticsRangeDto;
  impressions: number;
  clicks: number;
  dismissals: number;
  sectionViews: number;
  preferenceSaves: number;
  preferenceClears: number;
  relatedResourceClicks: number;
  clickThroughRate: number | null;
  uniqueImpressionSessions: number;
}

export interface DiscoveryAnalyticsBreakdown {
  range: AnalyticsRangeDto;
  topRecommended: DiscoveryAnalyticsCount[];
  topClicked: DiscoveryAnalyticsCount[];
  byContentType: DiscoveryAnalyticsCount[];
  bySection: { key: string; views: number; sessions: number }[];
  byReason: { key: string; impressions: number }[];
}

function buildQuery(query: AnalyticsQuery): string {
  const params = new URLSearchParams();
  if (query.range) params.set("range", query.range);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function getDiscoveryAnalyticsOverview(
  query: AnalyticsQuery,
): Promise<DiscoveryAnalyticsOverview> {
  return adminRequest(`/analytics/discovery/overview${buildQuery(query)}`);
}

export function getDiscoveryAnalyticsBreakdown(
  query: AnalyticsQuery,
): Promise<DiscoveryAnalyticsBreakdown> {
  return adminRequest(`/analytics/discovery/breakdown${buildQuery(query)}`);
}
