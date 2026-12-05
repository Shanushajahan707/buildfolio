import type {
  AnalyticsBrowserCategory,
  AnalyticsDeviceCategory,
  AnalyticsEventType,
} from './analytics.entity.js';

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
