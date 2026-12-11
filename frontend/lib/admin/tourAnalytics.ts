import { adminRequest } from "./client";
import type { AnalyticsQuery, AnalyticsRangeDto } from "./analytics";

export type { AnalyticsQuery, AnalyticsRange, AnalyticsRangeDto } from "./analytics";

export interface TourPerformanceItem {
  projectSlug: string;
  tourSlug: string;
  tourTitle: string | null;
  projectTitle: string | null;
  tourStatus: "draft" | "published" | "archived" | null;
  views: number;
  starts: number;
  engagedSessions: number;
  completions: number;
  abandons: number;
  restarts: number;
  completionRate: number | null;
  avgCompletionPercentage: number | null;
  avgDurationSeconds: number | null;
  resourceOpens: number;
  trendPercent: number | null;
}

export interface TourAnalyticsOverview {
  range: AnalyticsRangeDto;
  totals: {
    tourViews: number;
    starts: number;
    engagedSessions: number;
    completions: number;
    abandons: number;
    completionRate: number | null;
    avgCompletionPercentage: number | null;
    avgDurationSeconds: number | null;
    resourceInteractions: number;
  };
  previous: {
    tourViews: number;
    starts: number;
    completions: number;
  };
  funnel: TourFunnelStage[];
  topTours: TourPerformanceItem[];
}

export interface TourAnalyticsTimeline {
  range: AnalyticsRangeDto;
  daily: Array<{
    date: string;
    tourPageViews: number;
    starts: number;
    completions: number;
    abandons: number;
    stepViews: number;
    resourceOpens: number;
  }>;
}

export interface TourPerformanceResponse {
  range: AnalyticsRangeDto;
  items: TourPerformanceItem[];
  total: number;
  page: number;
  limit: number;
}

export interface TourPerformanceQuery extends AnalyticsQuery {
  q?: string;
  sort?:
    | "views"
    | "starts"
    | "completions"
    | "abandons"
    | "completionRate"
    | "avgDuration"
    | "resourceOpens";
  dir?: "asc" | "desc";
}

export interface TourStepAnalytics {
  stepId: string;
  title: string | null;
  position: number | null;
  existsInTour: boolean;
  optional: boolean | null;
  viewedSessions: number;
  completedSessions: number;
  skippedSessions: number;
  dropOffSessions: number;
  totalEvents: number;
  avgDwellSeconds: number | null;
  reachRate: number | null;
  completionRate: number | null;
  dropOffRate: number | null;
}

export interface TourFunnelStage {
  key:
    | "discovered"
    | "started"
    | "first_step"
    | "progress_25"
    | "progress_50"
    | "progress_75"
    | "completed";
  label: string;
  sessions: number;
  conversionFromPrevious: number | null;
  dropOffFromPrevious: number | null;
}

export interface TourAnalyticsDetail {
  range: AnalyticsRangeDto;
  tour: {
    slug: string;
    title: string;
    status: "draft" | "published" | "archived";
    projectSlug: string;
    projectTitle: string;
    stepCount: number;
  } | null;
  summary: {
    projectSlug: string;
    tourSlug: string;
    tourTitle: string | null;
    projectTitle: string;
    tourStatus: "draft" | "published" | "archived" | null;
    stepCount: number;
    views: number;
    starts: number;
    engagedSessions: number;
    completions: number;
    abandons: number;
    restarts: number;
    completionRate: number | null;
    avgCompletionPercentage: number | null;
    avgDurationSeconds: number | null;
    resourceOpens: number;
  };
  steps: TourStepAnalytics[];
  funnel: TourFunnelStage[];
  resources: Array<{
    resourceType: string;
    totalEvents: number;
    uniqueSessions: number;
  }>;
}

export interface TourCompareItem {
  projectSlug: string;
  tourSlug: string;
  tourTitle: string | null;
  projectTitle: string | null;
  found: boolean;
  views: number;
  starts: number;
  engagedSessions: number;
  completions: number;
  abandons: number;
  restarts: number;
  completionRate: number | null;
  avgCompletionPercentage: number | null;
  avgDurationSeconds: number | null;
  resourceOpens: number;
}

export interface TourCompareResponse {
  range: AnalyticsRangeDto;
  items: TourCompareItem[];
}

export interface TourResourceEngagement {
  range: AnalyticsRangeDto;
  byType: Array<{
    resourceType: string;
    totalEvents: number;
    uniqueSessions: number;
  }>;
  byTour: Array<{
    projectSlug: string;
    tourSlug: string;
    tourTitle: string | null;
    resourceType: string;
    totalEvents: number;
    uniqueSessions: number;
  }>;
}

function buildQuery(query: TourPerformanceQuery): string {
  const params = new URLSearchParams();
  if (query.range) params.set("range", query.range);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.project) params.set("project", query.project);
  if (query.q) params.set("q", query.q);
  if (query.sort) params.set("sort", query.sort);
  if (query.dir) params.set("dir", query.dir);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function buildRangeQuery(query: AnalyticsQuery): string {
  const params = new URLSearchParams();
  if (query.range) params.set("range", query.range);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.project) params.set("project", query.project);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function getTourAnalyticsOverview(
  query: AnalyticsQuery,
): Promise<TourAnalyticsOverview> {
  return adminRequest<TourAnalyticsOverview>(
    `/analytics/tours/overview${buildRangeQuery(query)}`,
  );
}

export function getTourAnalyticsTimeline(
  query: AnalyticsQuery,
): Promise<TourAnalyticsTimeline> {
  return adminRequest<TourAnalyticsTimeline>(
    `/analytics/tours/timeline${buildRangeQuery(query)}`,
  );
}

export function getTourAnalyticsPerformance(
  query: TourPerformanceQuery,
): Promise<TourPerformanceResponse> {
  return adminRequest<TourPerformanceResponse>(
    `/analytics/tours/performance${buildQuery(query)}`,
  );
}

export function getTourAnalyticsDetail(
  projectSlug: string,
  tourSlug: string,
  query: AnalyticsQuery,
): Promise<TourAnalyticsDetail> {
  return adminRequest<TourAnalyticsDetail>(
    `/analytics/projects/${encodeURIComponent(projectSlug)}/tours/${encodeURIComponent(tourSlug)}${buildRangeQuery(query)}`,
  );
}

export function getTourAnalyticsCompare(
  tours: string[],
  query: AnalyticsQuery,
): Promise<TourCompareResponse> {
  const params = new URLSearchParams();
  params.set("tours", tours.join(","));
  if (query.range) params.set("range", query.range);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  return adminRequest<TourCompareResponse>(
    `/analytics/tours/compare?${params.toString()}`,
  );
}

export function getTourResourceEngagement(
  query: AnalyticsQuery,
): Promise<TourResourceEngagement> {
  return adminRequest<TourResourceEngagement>(
    `/analytics/tours/resources${buildRangeQuery(query)}`,
  );
}
