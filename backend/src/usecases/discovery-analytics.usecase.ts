import type {
  DiscoveryAnalyticsBreakdownDto,
  DiscoveryAnalyticsCountDto,
  DiscoveryAnalyticsOverviewDto,
} from '../entities/analytics.dto.js';
import type { AnalyticsRepository } from '../repositories/analytics.repository.js';
import type { AnalyticsRangeQueryInput } from '../validators/index.js';
import { resolveAnalyticsRange } from './analytics-report.usecase.js';

export interface DiscoveryAnalyticsDeps {
  analytics: AnalyticsRepository;
}

const IMPRESSION_EVENTS = ['recommendation_impression'] as const;
const CLICK_EVENTS = ['recommendation_clicked'] as const;

function toCountDto(
  impressions: Map<string, { impressions: number; sessions: number }>,
  clicks: Map<string, number>,
): DiscoveryAnalyticsCountDto[] {
  return [...impressions.entries()]
    .map(([key, value]) => ({
      key,
      impressions: value.impressions,
      clicks: clicks.get(key) ?? 0,
      sessions: value.sessions,
    }))
    .sort((a, b) => b.impressions - a.impressions || a.key.localeCompare(b.key))
    .slice(0, 20);
}

export async function getDiscoveryAnalyticsOverview(
  deps: DiscoveryAnalyticsDeps,
  input: AnalyticsRangeQueryInput,
): Promise<DiscoveryAnalyticsOverviewDto> {
  const range = await resolveAnalyticsRange(
    { analytics: deps.analytics },
    input,
  );
  const totals = await deps.analytics.countByEventType(range);
  const countFor = (type: string) =>
    totals.find((row) => row.eventType === type)?.totalEvents ?? 0;
  const sessionsFor = (type: string) =>
    totals.find((row) => row.eventType === type)?.uniqueSessions ?? 0;

  const totalImpressions = countFor('recommendation_impression');
  const totalClicks = countFor('recommendation_clicked');

  return {
    range: range.range,
    impressions: totalImpressions,
    clicks: totalClicks,
    dismissals: countFor('recommendation_dismissed'),
    sectionViews: countFor('discovery_section_viewed'),
    preferenceSaves: countFor('discovery_preferences_saved'),
    preferenceClears: countFor('discovery_preferences_cleared'),
    relatedResourceClicks: countFor('related_resource_clicked'),
    clickThroughRate:
      totalImpressions > 0
        ? Math.round((totalClicks / totalImpressions) * 1000) / 10
        : null,
    uniqueImpressionSessions: sessionsFor('recommendation_impression'),
  };
}

export async function getDiscoveryAnalyticsBreakdown(
  deps: DiscoveryAnalyticsDeps,
  input: AnalyticsRangeQueryInput,
): Promise<DiscoveryAnalyticsBreakdownDto> {
  const range = await resolveAnalyticsRange(
    { analytics: deps.analytics },
    input,
  );

  const [
    impressionBySlug,
    clickBySlug,
    impressionByType,
    clickByType,
    sectionViews,
    reasonImpressions,
  ] = await Promise.all([
    deps.analytics.groupBy({
      ...range,
      field: 'metadata.recommendedResourceSlug',
      eventTypes: [...IMPRESSION_EVENTS],
      limit: 20,
    }),
    deps.analytics.groupBy({
      ...range,
      field: 'metadata.recommendedResourceSlug',
      eventTypes: [...CLICK_EVENTS],
      limit: 20,
    }),
    deps.analytics.groupBy({
      ...range,
      field: 'metadata.recommendedResourceType',
      eventTypes: [...IMPRESSION_EVENTS],
      limit: 10,
    }),
    deps.analytics.groupBy({
      ...range,
      field: 'metadata.recommendedResourceType',
      eventTypes: [...CLICK_EVENTS],
      limit: 10,
    }),
    deps.analytics.groupBy({
      ...range,
      field: 'metadata.discoverySection',
      eventTypes: ['discovery_section_viewed'],
      limit: 20,
    }),
    deps.analytics.groupBy({
      ...range,
      field: 'metadata.recommendationReason',
      eventTypes: [...IMPRESSION_EVENTS],
      limit: 10,
    }),
  ]);

  const impressionMap = new Map(
    impressionBySlug.map((row) => [
      row.key ?? 'unknown',
      { impressions: row.totalEvents, sessions: row.uniqueSessions },
    ]),
  );
  const clickMap = new Map(
    clickBySlug.map((row) => [row.key ?? 'unknown', row.totalEvents]),
  );
  for (const row of clickBySlug) {
    const key = row.key ?? 'unknown';
    if (!impressionMap.has(key)) {
      impressionMap.set(key, { impressions: 0, sessions: 0 });
    }
  }

  const typeImpressionMap = new Map(
    impressionByType.map((row) => [
      row.key ?? 'unknown',
      { impressions: row.totalEvents, sessions: row.uniqueSessions },
    ]),
  );
  const typeClickMap = new Map(
    clickByType.map((row) => [row.key ?? 'unknown', row.totalEvents]),
  );
  for (const row of clickByType) {
    const key = row.key ?? 'unknown';
    if (!typeImpressionMap.has(key)) {
      typeImpressionMap.set(key, { impressions: 0, sessions: 0 });
    }
  }

  return {
    range: range.range,
    topRecommended: toCountDto(impressionMap, clickMap),
    topClicked: [...clickMap.entries()]
      .map(([key, clicks]) => ({
        key,
        impressions: impressionMap.get(key)?.impressions ?? 0,
        clicks,
        sessions: impressionMap.get(key)?.sessions ?? 0,
      }))
      .sort((a, b) => b.clicks - a.clicks || a.key.localeCompare(b.key))
      .slice(0, 20),
    byContentType: toCountDto(typeImpressionMap, typeClickMap),
    bySection: sectionViews.map((row) => ({
      key: row.key ?? 'unknown',
      views: row.totalEvents,
      sessions: row.uniqueSessions,
    })),
    byReason: reasonImpressions.map((row) => ({
      key: row.key ?? 'unknown',
      impressions: row.totalEvents,
    })),
  };
}
