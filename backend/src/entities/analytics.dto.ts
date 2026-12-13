import type {
  AnalyticsBrowserCategory,
  AnalyticsDeviceCategory,
  AnalyticsEventType,
} from './analytics.entity.js';
import type { LearningPathStatus } from './learning-path.entity.js';
import type { TourStatus } from './tour.entity.js';

export interface AnalyticsRangeDto {
  from: string;
  to: string;
  timezone: 'UTC';
}

export interface AnalyticsMetricDelta {
  current: number;
  previous: number | null;
  changePercent: number | null;
}

export interface AnalyticsOverviewDto {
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
    eventType: AnalyticsEventType;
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

export interface AnalyticsTrafficDto {
  range: AnalyticsRangeDto;
  daily: Array<{
    date: string;
    pageViews: number;
    uniqueSessions: number;
  }>;
  sources: Array<{ domain: string; sessions: number; pageViews: number }>;
  devices: Array<{ category: AnalyticsDeviceCategory; sessions: number }>;
  browsers: Array<{ category: AnalyticsBrowserCategory | 'unknown'; sessions: number }>;
  landingPages: Array<{ path: string; sessions: number }>;
  sessions: {
    total: number;
    newSessions: number;
    returningSessions: number;
    avgDurationSeconds: number | null;
    avgPageViews: number | null;
  };
}

export interface AnalyticsProjectStatDto {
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

export interface AnalyticsProjectsDto {
  range: AnalyticsRangeDto;
  items: AnalyticsProjectStatDto[];
}

export interface AnalyticsDiscoveryDto {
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

export interface AnalyticsEngagementDto {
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

export interface AnalyticsEventListItemDto {
  id: string;
  eventType: AnalyticsEventType;
  projectSlug: string | null;
  pagePath: string;
  referrerDomain: string | null;
  deviceCategory: AnalyticsDeviceCategory;
  browserCategory: AnalyticsBrowserCategory | null;
  sessionIsNew: boolean;
  metadata: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface AnalyticsEventListDto {
  range: AnalyticsRangeDto;
  items: AnalyticsEventListItemDto[];
  total: number;
  page: number;
  limit: number;
}

export interface AnalyticsDailyAggregateDto {
  date: string;
  eventType: AnalyticsEventType;
  projectSlug: string | null;
  pagePath: string | null;
  totalEvents: number;
  uniqueSessions: number;
}

export interface AnalyticsMaintenanceDto {
  ranAt: string;
  daysAggregated: string[];
  documentsUpserted: number;
  rawEventsPurged: number;
  retentionDays: number;
}

export interface TourPerformanceItemDto {
  projectSlug: string;
  tourSlug: string;
  tourTitle: string | null;
  projectTitle: string | null;
  tourStatus: TourStatus | null;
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

export interface TourAnalyticsTotalsDto {
  tourViews: number;
  starts: number;
  engagedSessions: number;
  completions: number;
  abandons: number;
  completionRate: number | null;
  avgCompletionPercentage: number | null;
  avgDurationSeconds: number | null;
  resourceInteractions: number;
}

export interface TourAnalyticsOverviewDto {
  range: AnalyticsRangeDto;
  totals: TourAnalyticsTotalsDto;
  previous: {
    tourViews: number;
    starts: number;
    completions: number;
  };
  funnel: TourFunnelStageDto[];
  topTours: TourPerformanceItemDto[];
}

export interface TourAnalyticsTimelineDto {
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

export interface TourPerformanceDto {
  range: AnalyticsRangeDto;
  items: TourPerformanceItemDto[];
  total: number;
  page: number;
  limit: number;
}

export interface TourStepAnalyticsDto {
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

export interface TourFunnelStageDto {
  key: 'discovered' | 'started' | 'first_step' | 'progress_25' | 'progress_50' | 'progress_75' | 'completed';
  label: string;
  sessions: number;
  conversionFromPrevious: number | null;
  dropOffFromPrevious: number | null;
}

export interface TourAnalyticsSummaryDto {
  projectSlug: string;
  tourSlug: string;
  tourTitle: string | null;
  projectTitle: string | null;
  tourStatus: TourStatus | null;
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
}

export interface TourAnalyticsDetailDto {
  range: AnalyticsRangeDto;
  tour: {
    slug: string;
    title: string;
    status: TourStatus;
    projectSlug: string;
    projectTitle: string;
    stepCount: number;
  } | null;
  summary: TourAnalyticsSummaryDto;
  steps: TourStepAnalyticsDto[];
  funnel: TourFunnelStageDto[];
  resources: Array<{
    resourceType: string;
    totalEvents: number;
    uniqueSessions: number;
  }>;
}

export interface TourCompareItemDto {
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

export interface TourCompareDto {
  range: AnalyticsRangeDto;
  items: TourCompareItemDto[];
}

export interface TourResourceEngagementDto {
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

// ----- Phase 23: learning path analytics -----

export interface LearningPathAnalyticsSummaryDto {
  slug: string;
  title: string | null;
  status: LearningPathStatus | null;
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

export interface LearningPathFunnelStageDto {
  key:
    | 'discovered'
    | 'started'
    | 'first_item'
    | 'progress_25'
    | 'progress_50'
    | 'progress_75'
    | 'completed';
  label: string;
  sessions: number;
  conversionFromPrevious: number | null;
  dropOffFromPrevious: number | null;
}

export interface LearningPathAnalyticsOverviewDto {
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
  funnel: LearningPathFunnelStageDto[];
  topPaths: LearningPathAnalyticsSummaryDto[];
}

export interface LearningPathAnalyticsPerformanceDto {
  range: AnalyticsRangeDto;
  items: LearningPathAnalyticsSummaryDto[];
  total: number;
  page: number;
  limit: number;
}

export interface LearningPathItemAnalyticsDto {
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

export interface LearningPathSectionAnalyticsDto {
  sectionId: string;
  title: string | null;
  position: number | null;
  itemCount: number;
  viewedSessions: number;
  completedSessions: number;
  completionRate: number | null;
}

export interface LearningPathAssessmentAnalyticsDto {
  itemId: string;
  title: string | null;
  submissions: number;
  passed: number;
  failed: number;
  passRate: number | null;
  avgScorePercent: number | null;
}

export interface LearningPathAnalyticsDetailDto {
  range: AnalyticsRangeDto;
  path: {
    slug: string;
    title: string;
    status: LearningPathStatus;
    visibility: string;
    sectionCount: number;
    itemCount: number;
  } | null;
  summary: LearningPathAnalyticsSummaryDto;
  sections: LearningPathSectionAnalyticsDto[];
  items: LearningPathItemAnalyticsDto[];
  assessments: LearningPathAssessmentAnalyticsDto[];
  funnel: LearningPathFunnelStageDto[];
}

// ----- Phase 24: discovery & recommendation analytics -----

export interface DiscoveryAnalyticsCountDto {
  key: string;
  impressions: number;
  clicks: number;
  sessions: number;
}

export interface DiscoveryAnalyticsOverviewDto {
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

export interface DiscoveryAnalyticsBreakdownDto {
  range: AnalyticsRangeDto;
  topRecommended: DiscoveryAnalyticsCountDto[];
  topClicked: DiscoveryAnalyticsCountDto[];
  byContentType: DiscoveryAnalyticsCountDto[];
  bySection: { key: string; views: number; sessions: number }[];
  byReason: { key: string; impressions: number }[];
}
