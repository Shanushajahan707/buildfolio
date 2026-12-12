import type { AnalyticsEventDocument } from '../entities/analytics.entity.js';

export interface AnalyticsRangeQuery {
  from: Date;
  to: Date;
}

export interface AnalyticsSessionTouch {
  sessionId: string;
  now: Date;
  eventCount: number;
  pageViews: number;
  landingPath: string | null;
  deviceCategory: AnalyticsEventDocument['deviceCategory'];
  browserCategory: AnalyticsEventDocument['browserCategory'];
  referrerDomain: string | null;
  expiresAt: Date;
}

export type AnalyticsGroupField =
  | 'eventType'
  | 'pagePath'
  | 'referrerDomain'
  | 'source'
  | 'deviceCategory'
  | 'browserCategory'
  | 'projectSlug'
  | 'metadata.query'
  | 'metadata.technology'
  | 'metadata.category'
  | 'metadata.value'
  | 'metadata.context'
  | 'metadata.linkKind'
  | 'metadata.targetSlug'
  | 'metadata.sourceSlug'
  | 'metadata.section'
  | 'metadata.learningPath'
  | 'metadata.sectionId'
  | 'metadata.itemId'
  | 'metadata.itemType'
  | 'metadata.outcome'
  | 'metadata.recommendedResourceType'
  | 'metadata.recommendedResourceSlug'
  | 'metadata.sourceResourceType'
  | 'metadata.sourceResourceSlug'
  | 'metadata.recommendationType'
  | 'metadata.discoverySection'
  | 'metadata.recommendationReason';

export interface AnalyticsGroupQuery extends AnalyticsRangeQuery {
  field: AnalyticsGroupField;
  eventTypes?: AnalyticsEventDocument['eventType'][];
  match?: Record<string, unknown>;
  limit?: number;
}

export interface AnalyticsGroupRow {
  key: string | null;
  totalEvents: number;
  uniqueSessions: number;
}

export interface AnalyticsGroupPairQuery extends AnalyticsRangeQuery {
  fieldA: AnalyticsGroupField;
  fieldB: AnalyticsGroupField;
  eventTypes?: AnalyticsEventDocument['eventType'][];
  limit?: number;
}

export interface AnalyticsGroupPairRow {
  a: string | null;
  b: string | null;
  totalEvents: number;
  uniqueSessions: number;
}

export interface AnalyticsDailyPoint {
  date: string;
  totalEvents: number;
  uniqueSessions: number;
  pageViews: number;
  projectViews: number;
}

export interface AnalyticsProjectStatRow {
  projectSlug: string;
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
}

export interface AnalyticsEventListQuery extends AnalyticsRangeQuery {
  eventType?: AnalyticsEventDocument['eventType'];
  projectSlug?: string;
  page: number;
  limit: number;
}

export interface AnalyticsEventListResult {
  items: AnalyticsEventDocument[];
  total: number;
  page: number;
  limit: number;
}

export interface AnalyticsSessionStats {
  total: number;
  newSessions: number;
  avgDurationMs: number | null;
  avgPageViews: number | null;
}

export interface AnalyticsDailyAggregateRow {
  date: string;
  eventType: AnalyticsEventDocument['eventType'];
  projectSlug: string | null;
  pagePath: string | null;
  totalEvents: number;
  uniqueSessions: number;
}

export interface AnalyticsCoverage {
  earliestEventAt: Date | null;
  latestAggregateDate: string | null;
  totalEvents: number;
}

export interface TourAnalyticsScope {
  projectSlug?: string;
  tourSlug?: string;
}

export interface TourDiscoveryRow {
  projectSlug: string;
  tourSlug: string;
  views: number;
  uniqueSessions: number;
}

export interface TourSessionEvent {
  type: AnalyticsEventDocument['eventType'];
  stepId: string | null;
  stepIndex: number | null;
  completionPercentage: number | null;
  at: Date;
}

export interface TourSessionRow {
  projectSlug: string | null;
  tourSlug: string | null;
  sessionId: string;
  events: TourSessionEvent[];
}

export interface TourResourceRow {
  projectSlug: string | null;
  tourSlug: string | null;
  resourceType: string | null;
  totalEvents: number;
  uniqueSessions: number;
}

export interface TourTimelineRow {
  date: string;
  tourPageViews: number;
  starts: number;
  completions: number;
  abandons: number;
  stepViews: number;
  resourceOpens: number;
}

export interface LearningPathDiscoveryRow {
  pathSlug: string;
  views: number;
  uniqueSessions: number;
}

export interface LearningPathSessionEvent {
  type: AnalyticsEventDocument['eventType'];
  sectionId: string | null;
  itemId: string | null;
  itemType: string | null;
  itemPosition: number | null;
  completionPercentage: number | null;
  score: number | null;
  outcome: string | null;
  at: Date;
}

export interface LearningPathSessionRow {
  pathSlug: string | null;
  sessionId: string;
  events: LearningPathSessionEvent[];
}

export interface LearningPathAnalyticsScope {
  pathSlug?: string;
}

export interface AnalyticsRepository {
  insertEvents(events: AnalyticsEventDocument[]): Promise<void>;
  touchSessions(touches: AnalyticsSessionTouch[]): Promise<Set<string>>;
  countEvents(range: AnalyticsRangeQuery): Promise<number>;
  dailySeries(range: AnalyticsRangeQuery): Promise<AnalyticsDailyPoint[]>;
  countByEventType(
    range: AnalyticsRangeQuery,
  ): Promise<Array<{ eventType: AnalyticsEventDocument['eventType']; totalEvents: number; uniqueSessions: number }>>;
  groupBy(query: AnalyticsGroupQuery): Promise<AnalyticsGroupRow[]>;
  groupByPair(query: AnalyticsGroupPairQuery): Promise<AnalyticsGroupPairRow[]>;
  projectStats(range: AnalyticsRangeQuery): Promise<AnalyticsProjectStatRow[]>;
  sessionStats(range: AnalyticsRangeQuery): Promise<AnalyticsSessionStats>;
  sessionGroupBy(
    range: AnalyticsRangeQuery,
    field: 'referrerDomain' | 'deviceCategory' | 'browserCategory' | 'landingPath',
    limit?: number,
  ): Promise<Array<{ key: string | null; sessions: number; pageViews: number }>>;
  listEvents(query: AnalyticsEventListQuery): Promise<AnalyticsEventListResult>;
  listEventsForExport(
    range: AnalyticsRangeQuery,
    eventType?: AnalyticsEventDocument['eventType'],
    limit?: number,
  ): Promise<AnalyticsEventDocument[]>;
  listDailyAggregates(range: AnalyticsRangeQuery): Promise<AnalyticsDailyAggregateRow[]>;
  latestAggregateDate(): Promise<string | null>;
  aggregateDays(dates: string[]): Promise<{ date: string; upserted: number }[]>;
  purgeEventsBefore(cutoff: Date): Promise<number>;
  coverage(): Promise<AnalyticsCoverage>;
  tourDiscovery(range: AnalyticsRangeQuery): Promise<TourDiscoveryRow[]>;
  tourSessionEvents(
    range: AnalyticsRangeQuery,
    scope?: TourAnalyticsScope,
  ): Promise<TourSessionRow[]>;
  tourResourceEngagement(
    range: AnalyticsRangeQuery,
    scope?: TourAnalyticsScope,
  ): Promise<TourResourceRow[]>;
  tourTimeline(range: AnalyticsRangeQuery): Promise<TourTimelineRow[]>;
  learningPathDiscovery(
    range: AnalyticsRangeQuery,
  ): Promise<LearningPathDiscoveryRow[]>;
  learningPathSessionEvents(
    range: AnalyticsRangeQuery,
    scope?: LearningPathAnalyticsScope,
  ): Promise<LearningPathSessionRow[]>;
}
