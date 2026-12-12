import { adminRequest } from "./client";
import type { AnalyticsQuery, AnalyticsRangeDto } from "./analytics";

export type { AnalyticsQuery, AnalyticsRange, AnalyticsRangeDto } from "./analytics";

export interface LearningPathAnalyticsSummary {
  slug: string;
  title: string | null;
  status: "draft" | "published" | "archived" | null;
  visibility: string | null;
  sectionCount: number;
  itemCount: number;
  views: number;
  uniqueViewers: number;
  starts: number;
  engagedSessions: number;
  completions: number;
  abandons: number;
  restarts: number;
  completionRate: number | null;
  avgCompletionPercentage: number | null;
  avgDurationSeconds: number | null;
  itemViews: number;
  itemCompletions: number;
  assessments: number;
  assessmentPassRate: number | null;
  avgAssessmentScore: number | null;
}

export interface LearningPathFunnelStage {
  key:
    | "discovered"
    | "started"
    | "first_item"
    | "progress_25"
    | "progress_50"
    | "progress_75"
    | "completed";
  label: string;
  sessions: number;
  conversionFromPrevious: number | null;
  dropOffFromPrevious: number | null;
}

export interface LearningPathAnalyticsOverview {
  range: AnalyticsRangeDto;
  totals: {
    pathViews: number;
    uniqueViewers: number;
    starts: number;
    engagedSessions: number;
    completions: number;
    abandons: number;
    completionRate: number | null;
    avgCompletionPercentage: number | null;
    avgDurationSeconds: number | null;
    assessments: number;
    assessmentPassRate: number | null;
  };
  previous: {
    pathViews: number;
    starts: number;
    completions: number;
  };
  funnel: LearningPathFunnelStage[];
  topPaths: LearningPathAnalyticsSummary[];
}

export interface LearningPathAnalyticsPerformance {
  range: AnalyticsRangeDto;
  items: LearningPathAnalyticsSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface LearningPathItemAnalytics {
  itemId: string;
  sectionId: string | null;
  title: string | null;
  type: string | null;
  position: number | null;
  required: boolean | null;
  existsInPath: boolean;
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

export interface LearningPathSectionAnalytics {
  sectionId: string;
  title: string | null;
  position: number | null;
  itemCount: number;
  viewedSessions: number;
  completedSessions: number;
  completionRate: number | null;
}

export interface LearningPathAssessmentAnalytics {
  itemId: string;
  title: string | null;
  submissions: number;
  passed: number;
  failed: number;
  passRate: number | null;
  avgScorePercent: number | null;
}

export interface LearningPathAnalyticsDetail {
  range: AnalyticsRangeDto;
  path: {
    slug: string;
    title: string;
    status: string;
    visibility: string;
    sectionCount: number;
    itemCount: number;
  } | null;
  summary: LearningPathAnalyticsSummary;
  sections: LearningPathSectionAnalytics[];
  items: LearningPathItemAnalytics[];
  assessments: LearningPathAssessmentAnalytics[];
  funnel: LearningPathFunnelStage[];
}

function buildRangeQuery(query: AnalyticsQuery): string {
  const params = new URLSearchParams();
  if (query.range) params.set("range", query.range);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function getLearningPathAnalyticsOverview(
  query: AnalyticsQuery,
): Promise<LearningPathAnalyticsOverview> {
  return adminRequest<LearningPathAnalyticsOverview>(
    `/analytics/learning-paths/overview${buildRangeQuery(query)}`,
  );
}

export interface LearningPathPerformanceQuery extends AnalyticsQuery {
  q?: string;
  sort?: "views" | "starts" | "completions" | "completionRate" | "avgDuration" | "abandons";
  dir?: "asc" | "desc";
}

export function getLearningPathAnalyticsPerformance(
  query: LearningPathPerformanceQuery,
): Promise<LearningPathAnalyticsPerformance> {
  const params = new URLSearchParams();
  if (query.range) params.set("range", query.range);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.q) params.set("q", query.q);
  if (query.sort) params.set("sort", query.sort);
  if (query.dir) params.set("dir", query.dir);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const qs = params.toString();
  return adminRequest<LearningPathAnalyticsPerformance>(
    `/analytics/learning-paths/performance${qs ? `?${qs}` : ""}`,
  );
}

export function getLearningPathAnalyticsDetail(
  slug: string,
  query: AnalyticsQuery,
): Promise<LearningPathAnalyticsDetail> {
  return adminRequest<LearningPathAnalyticsDetail>(
    `/analytics/learning-paths/${encodeURIComponent(slug)}${buildRangeQuery(query)}`,
  );
}
