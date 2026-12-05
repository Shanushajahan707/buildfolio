import { adminRequest } from "./client";

export type AnalyticsRange = "today" | "7d" | "30d" | "90d" | "all" | "custom";

export interface AnalyticsQuery {
  range?: AnalyticsRange;
  from?: string;
  to?: string;
  project?: string;
  eventType?: string;
  page?: number;
  limit?: number;
}

export interface AnalyticsMetricDelta {
  current: number;
  previous: number | null;
  changePercent: number | null;
}

export interface AnalyticsRangeDto {
  from: string;
  to: string;
  timezone: "UTC";
}

export interface AnalyticsOverview {
  range: AnalyticsRangeDto;
  totals: {
    pageViews: AnalyticsMetricDelta;
    uniqueSessions: AnalyticsMetricDelta;
    projectViews: AnalyticsMetricDelta;
    externalLinkClicks: AnalyticsMetricDelta;
    compareInteractions: AnalyticsMetricDelta;
    searchSubmissions: AnalyticsMetricDelta;
  };
  byEventType: Array<{
    eventType: string;
    totalEvents: number;
    uniqueSessions: number;
  }>;
  daily: Array<{
    date: string;
    pageViews: number;
    uniqueSessions: number;
    projectViews: number;
  }>;
  aggregatesThrough: string | null;
}

export interface AnalyticsTraffic {
  range: AnalyticsRangeDto;
  daily: Array<{ date: string; pageViews: number; uniqueSessions: number }>;
  sources: Array<{ domain: string; sessions: number; pageViews: number }>;
  devices: Array<{ category: string; sessions: number }>;
  browsers: Array<{ category: string; sessions: number }>;
  landingPages: Array<{ path: string; sessions: number }>;
  sessions: {
    total: number;
    newSessions: number;
    returningSessions: number;
    avgDurationSeconds: number | null;
    avgPageViews: number | null;
  };
}

export interface AnalyticsProjectStat {
  projectSlug: string;
  projectTitle: string | null;
  views: number;
  uniqueSessions: number;
  interactions: number;
  githubClicks: number;
  demoClicks: number;
  externalClicks: number;
  compareAdds: number;
  compareRemoves: number;
  relatedClicks: number;
  storyViews: number;
  cardClicks: number;
  searchSelections: number;
  topReferrers: Array<{ domain: string; count: number }>;
}

export interface AnalyticsProjects {
  range: AnalyticsRangeDto;
  items: AnalyticsProjectStat[];
}

export interface AnalyticsDiscovery {
  range: AnalyticsRangeDto;
  searches: {
    terms: Array<{
      query: string;
      submissions: number;
      zeroResultSubmissions: number;
      uniqueSessions: number;
      selections: number;
    }>;
    zeroResultTerms: Array<{ query: string; count: number }>;
  };
  technologies: {
    filters: Array<{ value: string; count: number; uniqueSessions: number }>;
    pages: Array<{ value: string; visits: number }>;
  };
  categories: Array<{ value: string; count: number; uniqueSessions: number }>;
  comparedProjects: Array<{ projectSlug: string; adds: number; removes: number }>;
  technologyPageViews: number;
}

export interface AnalyticsEngagement {
  range: AnalyticsRangeDto;
  relatedProjectClicks: Array<{
    targetSlug: string;
    sourceSlug: string | null;
    count: number;
  }>;
  storySectionViews: number;
  projectDetailsOpened: number;
  externalLinks: {
    github: number;
    demo: number;
    external: number;
    contact: number;
    cv: number;
  };
  compareActivity: {
    adds: number;
    removes: number;
    pageViews: number;
    uniqueSessions: number;
  };
  cardClicksByContext: Array<{ context: string; count: number }>;
}

export interface AnalyticsEventItem {
  id: string;
  eventType: string;
  projectSlug: string | null;
  pagePath: string;
  referrerDomain: string | null;
  deviceCategory: string;
  browserCategory: string | null;
  sessionIsNew: boolean;
  metadata: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface AnalyticsEventList {
  range: AnalyticsRangeDto;
  items: AnalyticsEventItem[];
  total: number;
  page: number;
  limit: number;
}

export interface AnalyticsDailyAggregate {
  date: string;
  eventType: string;
  projectSlug: string | null;
  pagePath: string | null;
  totalEvents: number;
  uniqueSessions: number;
}

export interface AnalyticsDailyList {
  range: AnalyticsRangeDto;
  items: AnalyticsDailyAggregate[];
}

export interface AnalyticsMaintenanceResult {
  ranAt: string;
  daysAggregated: string[];
  documentsUpserted: number;
  rawEventsPurged: number;
  retentionDays: number;
}

function buildQuery(query: AnalyticsQuery): string {
  const params = new URLSearchParams();
  if (query.range) params.set("range", query.range);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.project) params.set("project", query.project);
  if (query.eventType) params.set("eventType", query.eventType);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function getAnalyticsOverview(query: AnalyticsQuery): Promise<AnalyticsOverview> {
  return adminRequest<AnalyticsOverview>(`/analytics/overview${buildQuery(query)}`);
}

export function getAnalyticsTraffic(query: AnalyticsQuery): Promise<AnalyticsTraffic> {
  return adminRequest<AnalyticsTraffic>(`/analytics/traffic${buildQuery(query)}`);
}

export function getAnalyticsProjects(query: AnalyticsQuery): Promise<AnalyticsProjects> {
  return adminRequest<AnalyticsProjects>(`/analytics/projects${buildQuery(query)}`);
}

export function getAnalyticsDiscovery(query: AnalyticsQuery): Promise<AnalyticsDiscovery> {
  return adminRequest<AnalyticsDiscovery>(`/analytics/discovery${buildQuery(query)}`);
}

export function getAnalyticsEngagement(query: AnalyticsQuery): Promise<AnalyticsEngagement> {
  return adminRequest<AnalyticsEngagement>(`/analytics/engagement${buildQuery(query)}`);
}

export function getAnalyticsEvents(query: AnalyticsQuery): Promise<AnalyticsEventList> {
  return adminRequest<AnalyticsEventList>(`/analytics/events${buildQuery(query)}`);
}

export function getAnalyticsDaily(query: AnalyticsQuery): Promise<AnalyticsDailyList> {
  return adminRequest<AnalyticsDailyList>(`/analytics/daily${buildQuery(query)}`);
}

export function runAnalyticsMaintenance(): Promise<AnalyticsMaintenanceResult> {
  return adminRequest<AnalyticsMaintenanceResult>("/analytics/maintenance", {
    method: "POST",
  });
}

export async function downloadAnalyticsCsv(query: AnalyticsQuery): Promise<void> {
  const response = await fetch(`/api-proxy/admin/analytics/export${buildQuery(query)}`, {
    credentials: "include",
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) {
    throw new Error(`Export failed with status ${response.status}`);
  }
  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = /filename="([^"]+)"/.exec(disposition);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = match?.[1] ?? "analytics-events.csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
