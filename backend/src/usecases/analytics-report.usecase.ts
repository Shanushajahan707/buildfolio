import type {
  AnalyticsDailyAggregateDto,
  AnalyticsDiscoveryDto,
  AnalyticsEngagementDto,
  AnalyticsEventListDto,
  AnalyticsEventListItemDto,
  AnalyticsMaintenanceDto,
  AnalyticsOverviewDto,
  AnalyticsProjectsDto,
  AnalyticsProjectStatDto,
  AnalyticsRangeDto,
  AnalyticsTrafficDto,
} from '../entities/analytics.dto.js';
import type { AnalyticsEventDocument } from '../entities/analytics.entity.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type {
  AnalyticsRangeQuery,
  AnalyticsRepository,
} from '../repositories/analytics.repository.js';
import { AppError } from '../utils/app-error.js';
import type { AnalyticsRangeQueryInput } from '../validators/index.js';

export interface AnalyticsReportDeps {
  analytics: AnalyticsRepository;
  projects: ProjectRepository;
  retentionDays: number;
}

export interface ResolvedAnalyticsRange extends AnalyticsRangeQuery {
  range: AnalyticsRangeDto;
  previous: AnalyticsRangeQuery;
}

const MAX_CUSTOM_RANGE_DAYS = 400;
const DAY_MS = 24 * 60 * 60 * 1000;

function startOfUTCDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function endOfUTCDay(date: Date): Date {
  return new Date(startOfUTCDay(date).getTime() + DAY_MS);
}

function dateOnlyUTC(date: Date): Date {
  return startOfUTCDay(date);
}

export async function resolveAnalyticsRange(
  deps: Pick<AnalyticsReportDeps, 'analytics'>,
  input: AnalyticsRangeQueryInput,
): Promise<ResolvedAnalyticsRange> {
  const now = new Date();
  const preset = input.range ?? '30d';
  let from: Date;
  let to: Date;

  switch (preset) {
    case 'today':
      from = startOfUTCDay(now);
      to = now;
      break;
    case '7d':
      from = new Date(startOfUTCDay(now).getTime() - 6 * DAY_MS);
      to = now;
      break;
    case '30d':
      from = new Date(startOfUTCDay(now).getTime() - 29 * DAY_MS);
      to = now;
      break;
    case '90d':
      from = new Date(startOfUTCDay(now).getTime() - 89 * DAY_MS);
      to = now;
      break;
    case 'all': {
      const coverage = await deps.analytics.coverage();
      from = coverage.earliestEventAt ?? new Date(now.getTime() - 365 * DAY_MS);
      to = now;
      break;
    }
    case 'custom': {
      if (!input.from || !input.to) {
        throw new AppError(400, 'from and to are required', 'VALIDATION_ERROR');
      }
      from = dateOnlyUTC(new Date(input.from));
      const toDate = new Date(input.to);
      to = /^\d{4}-\d{2}-\d{2}$/.test(input.to)
        ? new Date(endOfUTCDay(toDate).getTime() - 1)
        : toDate;
      if (to.getTime() < from.getTime()) {
        [from, to] = [to, from];
      }
      break;
    }
  }

  const spanDays = (to.getTime() - from.getTime()) / DAY_MS;
  if (preset !== 'all' && spanDays > MAX_CUSTOM_RANGE_DAYS) {
    throw new AppError(
      400,
      `Date range cannot exceed ${MAX_CUSTOM_RANGE_DAYS} days`,
      'RANGE_TOO_LARGE',
    );
  }

  const span = to.getTime() - from.getTime();
  const previous: AnalyticsRangeQuery = {
    from: new Date(from.getTime() - span),
    to: from,
  };

  return {
    from,
    to,
    range: { from: from.toISOString(), to: to.toISOString(), timezone: 'UTC' },
    previous,
  };
}

function pctChange(current: number, previous: number | null): number | null {
  if (previous === null || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function metric(
  current: number,
  previous: number | null,
): { current: number; previous: number | null; changePercent: number | null } {
  return { current, previous, changePercent: pctChange(current, previous) };
}

function sumByType(
  rows: Array<{ eventType: string; totalEvents: number }>,
  types: string[],
): number {
  const set = new Set(types);
  return rows
    .filter((row) => set.has(row.eventType))
    .reduce((sum, row) => sum + row.totalEvents, 0);
}

function fillDailySeries(
  rows: Array<{
    date: string;
    totalEvents: number;
    uniqueSessions: number;
    pageViews: number;
    projectViews: number;
  }>,
  from: Date,
  to: Date,
): AnalyticsOverviewDto['daily'] {
  const byDate = new Map(rows.map((row) => [row.date, row]));
  const out: AnalyticsOverviewDto['daily'] = [];
  const start = startOfUTCDay(from);
  const end = startOfUTCDay(to);
  for (let cursor = start.getTime(); cursor <= end.getTime(); cursor += DAY_MS) {
    const key = new Date(cursor).toISOString().slice(0, 10);
    const row = byDate.get(key);
    out.push({
      date: key,
      pageViews: row?.pageViews ?? 0,
      uniqueSessions: row?.uniqueSessions ?? 0,
      projectViews: row?.projectViews ?? 0,
    });
  }
  return out;
}

export async function getAnalyticsOverview(
  deps: AnalyticsReportDeps,
  input: AnalyticsRangeQueryInput,
): Promise<AnalyticsOverviewDto> {
  const range = await resolveAnalyticsRange(deps, input);
  const [byType, daily, sessionsNow, sessionsPrev, byTypePrev, latestAggregate] =
    await Promise.all([
      deps.analytics.countByEventType(range),
      deps.analytics.dailySeries(range),
      deps.analytics.sessionStats(range),
      deps.analytics.sessionStats(range.previous),
      deps.analytics.countByEventType(range.previous),
      deps.analytics.latestAggregateDate(),
    ]);

  const EXTERNAL_TYPES = [
    'github_link_clicked',
    'demo_link_clicked',
    'external_link_clicked',
    'contact_link_clicked',
    'cv_download_clicked',
  ];
  const COMPARE_TYPES = ['compare_add', 'compare_remove'];

  const pageViews = sumByType(byType, ['page_view']);
  const pageViewsPrev = sumByType(byTypePrev, ['page_view']);
  const projectViews = sumByType(byType, ['project_view']);
  const projectViewsPrev = sumByType(byTypePrev, ['project_view']);
  const externalClicks = sumByType(byType, EXTERNAL_TYPES);
  const externalClicksPrev = sumByType(byTypePrev, EXTERNAL_TYPES);
  const compareInteractions = sumByType(byType, COMPARE_TYPES);
  const compareInteractionsPrev = sumByType(byTypePrev, COMPARE_TYPES);
  const searchSubmissions = sumByType(byType, ['search_submitted']);
  const searchSubmissionsPrev = sumByType(byTypePrev, ['search_submitted']);

  return {
    range: range.range,
    totals: {
      pageViews: metric(pageViews, pageViewsPrev || null),
      uniqueSessions: metric(sessionsNow.total, sessionsPrev.total || null),
      projectViews: metric(projectViews, projectViewsPrev || null),
      externalLinkClicks: metric(externalClicks, externalClicksPrev || null),
      compareInteractions: metric(compareInteractions, compareInteractionsPrev || null),
      searchSubmissions: metric(searchSubmissions, searchSubmissionsPrev || null),
    },
    byEventType: byType.map((row) => ({
      eventType: row.eventType as AnalyticsEventDocument['eventType'],
      totalEvents: row.totalEvents,
      uniqueSessions: row.uniqueSessions,
    })),
    daily: fillDailySeries(daily, range.from, range.to),
    aggregatesThrough: latestAggregate,
  };
}

export async function getAnalyticsTraffic(
  deps: AnalyticsReportDeps,
  input: AnalyticsRangeQueryInput,
): Promise<AnalyticsTrafficDto> {
  const range = await resolveAnalyticsRange(deps, input);
  const [daily, sources, devices, browsers, landingPages, sessions] =
    await Promise.all([
      deps.analytics.dailySeries(range),
      deps.analytics.sessionGroupBy(range, 'referrerDomain', 25),
      deps.analytics.sessionGroupBy(range, 'deviceCategory', 10),
      deps.analytics.sessionGroupBy(range, 'browserCategory', 10),
      deps.analytics.sessionGroupBy(range, 'landingPath', 15),
      deps.analytics.sessionStats(range),
    ]);

  const returning = Math.max(sessions.total - sessions.newSessions, 0);

  return {
    range: range.range,
    daily: fillDailySeries(daily, range.from, range.to).map((row) => ({
      date: row.date,
      pageViews: row.pageViews,
      uniqueSessions: row.uniqueSessions,
    })),
    sources: sources.map((row) => ({
      domain: row.key ?? 'direct',
      sessions: row.sessions,
      pageViews: row.pageViews,
    })),
    devices: devices.map((row) => ({
      category: (row.key ?? 'unknown') as AnalyticsTrafficDto['devices'][number]['category'],
      sessions: row.sessions,
    })),
    browsers: browsers.map((row) => ({
      category: (row.key ?? 'unknown') as AnalyticsTrafficDto['browsers'][number]['category'],
      sessions: row.sessions,
    })),
    landingPages: landingPages
      .filter((row) => row.key !== null)
      .map((row) => ({ path: row.key as string, sessions: row.sessions })),
    sessions: {
      total: sessions.total,
      newSessions: sessions.newSessions,
      returningSessions: returning,
      avgDurationSeconds:
        sessions.avgDurationMs === null
          ? null
          : Math.round(sessions.avgDurationMs / 1000),
      avgPageViews:
        sessions.avgPageViews === null
          ? null
          : Math.round(sessions.avgPageViews * 10) / 10,
    },
  };
}

export async function getAnalyticsProjects(
  deps: AnalyticsReportDeps,
  input: AnalyticsRangeQueryInput,
): Promise<AnalyticsProjectsDto> {
  const range = await resolveAnalyticsRange(deps, input);
  const [stats, referrerPairs] = await Promise.all([
    deps.analytics.projectStats(range),
    deps.analytics.groupByPair({
      from: range.from,
      to: range.to,
      fieldA: 'projectSlug',
      fieldB: 'referrerDomain',
      limit: 600,
    }),
  ]);

  const filtered = input.project
    ? stats.filter((row) => row.projectSlug === input.project)
    : stats;
  const top = filtered.slice(0, 100);

  const referrersByProject = new Map<string, Map<string, number>>();
  for (const row of referrerPairs) {
    if (!row.a || !row.b) continue;
    const bucket = referrersByProject.get(row.a) ?? new Map<string, number>();
    bucket.set(row.b, (bucket.get(row.b) ?? 0) + row.totalEvents);
    referrersByProject.set(row.a, bucket);
  }

  const titles = new Map<string, string | null>();
  await Promise.all(
    top.map(async (row) => {
      const project = await deps.projects.findBySlug(row.projectSlug);
      titles.set(row.projectSlug, project?.title ?? null);
    }),
  );

  const items: AnalyticsProjectStatDto[] = top.map((row) => {
    const refMap = referrersByProject.get(row.projectSlug);
    const topReferrers = refMap
      ? [...refMap.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([domain, count]) => ({ domain, count }))
      : [];
    return {
      projectSlug: row.projectSlug,
      projectTitle: titles.get(row.projectSlug) ?? null,
      views: row.views,
      uniqueSessions: row.uniqueSessions,
      interactions: row.interactions,
      githubClicks: row.githubClicks,
      demoClicks: row.demoClicks,
      externalClicks: row.externalClicks,
      compareAdds: row.compareAdds,
      compareRemoves: row.compareRemoves,
      relatedClicks: row.relatedClicks,
      storyViews: row.storyViews,
      cardClicks: row.cardClicks,
      searchSelections: row.searchSelections,
      topReferrers,
    };
  });

  return { range: range.range, items };
}

function sanitizeSearchQuery(query: string | null): string | null {
  if (!query) return null;
  const trimmed = query.trim();
  if (trimmed.length < 2) return null;
  if (trimmed.includes('@') || /^https?:/i.test(trimmed)) return null;
  return trimmed;
}

export async function getAnalyticsDiscovery(
  deps: AnalyticsReportDeps,
  input: AnalyticsRangeQueryInput,
): Promise<AnalyticsDiscoveryDto> {
  const range = await resolveAnalyticsRange(deps, input);
  const [
    searchRows,
    zeroRows,
    selectionRows,
    techFilterRows,
    techPageRows,
    categoryRows,
    compareAddRows,
    compareRemoveRows,
  ] = await Promise.all([
    deps.analytics.groupBy({
      from: range.from,
      to: range.to,
      field: 'metadata.query',
      eventTypes: ['search_submitted'],
      limit: 100,
    }),
    deps.analytics.groupBy({
      from: range.from,
      to: range.to,
      field: 'metadata.query',
      eventTypes: ['search_submitted'],
      match: { 'metadata.hasResults': false },
      limit: 100,
    }),
    deps.analytics.groupBy({
      from: range.from,
      to: range.to,
      field: 'metadata.query',
      eventTypes: ['search_result_selected'],
      limit: 100,
    }),
    deps.analytics.groupBy({
      from: range.from,
      to: range.to,
      field: 'metadata.value',
      eventTypes: ['technology_filter'],
      limit: 50,
    }),
    deps.analytics.groupBy({
      from: range.from,
      to: range.to,
      field: 'metadata.technology',
      eventTypes: ['technology_visit'],
      limit: 50,
    }),
    deps.analytics.groupBy({
      from: range.from,
      to: range.to,
      field: 'metadata.value',
      eventTypes: ['category_filter'],
      limit: 50,
    }),
    deps.analytics.groupBy({
      from: range.from,
      to: range.to,
      field: 'projectSlug',
      eventTypes: ['compare_add'],
      limit: 50,
    }),
    deps.analytics.groupBy({
      from: range.from,
      to: range.to,
      field: 'projectSlug',
      eventTypes: ['compare_remove'],
      limit: 50,
    }),
  ]);

  const zeroByQuery = new Map<string, number>();
  for (const row of zeroRows) {
    const query = sanitizeSearchQuery(row.key);
    if (query) zeroByQuery.set(query, (zeroByQuery.get(query) ?? 0) + row.totalEvents);
  }
  const selectionsByQuery = new Map<string, number>();
  for (const row of selectionRows) {
    const query = sanitizeSearchQuery(row.key);
    if (query) {
      selectionsByQuery.set(query, (selectionsByQuery.get(query) ?? 0) + row.totalEvents);
    }
  }

  const terms = searchRows
    .map((row) => {
      const query = sanitizeSearchQuery(row.key);
      if (!query) return null;
      return {
        query,
        submissions: row.totalEvents,
        zeroResultSubmissions: zeroByQuery.get(query) ?? 0,
        uniqueSessions: row.uniqueSessions,
        selections: selectionsByQuery.get(query) ?? 0,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .sort((a, b) => b.submissions - a.submissions)
    .slice(0, 50);

  const compared = new Map<string, { adds: number; removes: number }>();
  for (const row of compareAddRows) {
    if (row.key) compared.set(row.key, { adds: row.totalEvents, removes: 0 });
  }
  for (const row of compareRemoveRows) {
    if (row.key) {
      const entry = compared.get(row.key) ?? { adds: 0, removes: 0 };
      entry.removes = row.totalEvents;
      compared.set(row.key, entry);
    }
  }

  return {
    range: range.range,
    searches: {
      terms,
      zeroResultTerms: terms
        .filter((term) => term.zeroResultSubmissions > 0)
        .sort((a, b) => b.zeroResultSubmissions - a.zeroResultSubmissions)
        .map((term) => ({ query: term.query, count: term.zeroResultSubmissions })),
    },
    technologies: {
      filters: techFilterRows
        .filter((row) => row.key !== null)
        .map((row) => ({
          value: row.key as string,
          count: row.totalEvents,
          uniqueSessions: row.uniqueSessions,
        })),
      pages: techPageRows
        .filter((row) => row.key !== null)
        .map((row) => ({ value: row.key as string, visits: row.totalEvents })),
    },
    categories: categoryRows
      .filter((row) => row.key !== null)
      .map((row) => ({
        value: row.key as string,
        count: row.totalEvents,
        uniqueSessions: row.uniqueSessions,
      })),
    comparedProjects: [...compared.entries()]
      .map(([projectSlug, counts]) => ({ projectSlug, ...counts }))
      .sort((a, b) => b.adds - a.adds)
      .slice(0, 25),
    technologyPageViews: techPageRows.reduce((sum, row) => sum + row.totalEvents, 0),
  };
}

export async function getAnalyticsEngagement(
  deps: AnalyticsReportDeps,
  input: AnalyticsRangeQueryInput,
): Promise<AnalyticsEngagementDto> {
  const range = await resolveAnalyticsRange(deps, input);
  const [byType, relatedPairs, contextRows] = await Promise.all([
    deps.analytics.countByEventType(range),
    deps.analytics.groupByPair({
      from: range.from,
      to: range.to,
      fieldA: 'metadata.targetSlug',
      fieldB: 'metadata.sourceSlug',
      eventTypes: ['related_project_clicked'],
      limit: 50,
    }),
    deps.analytics.groupBy({
      from: range.from,
      to: range.to,
      field: 'metadata.context',
      eventTypes: ['project_card_clicked'],
      limit: 20,
    }),
  ]);

  const typeCount = (type: string) =>
    byType.find((row) => row.eventType === type)?.totalEvents ?? 0;
  const typeSessions = (type: string) =>
    byType.find((row) => row.eventType === type)?.uniqueSessions ?? 0;

  return {
    range: range.range,
    relatedProjectClicks: relatedPairs
      .filter((row) => row.a !== null)
      .map((row) => ({
        targetSlug: row.a as string,
        sourceSlug: row.b,
        count: row.totalEvents,
      })),
    storySectionViews: typeCount('story_section_viewed'),
    projectDetailsOpened: typeCount('project_details_opened'),
    externalLinks: {
      github: typeCount('github_link_clicked'),
      demo: typeCount('demo_link_clicked'),
      external: typeCount('external_link_clicked'),
      contact: typeCount('contact_link_clicked'),
      cv: typeCount('cv_download_clicked'),
    },
    compareActivity: {
      adds: typeCount('compare_add'),
      removes: typeCount('compare_remove'),
      pageViews: typeCount('compare_visit'),
      uniqueSessions: typeSessions('compare_visit'),
    },
    cardClicksByContext: contextRows.map((row) => ({
      context: row.key ?? 'unknown',
      count: row.totalEvents,
    })),
  };
}

function toEventListItem(doc: AnalyticsEventDocument): AnalyticsEventListItemDto {
  return {
    id: String(doc._id ?? ''),
    eventType: doc.eventType,
    projectSlug: doc.projectSlug,
    pagePath: doc.pagePath,
    referrerDomain: doc.referrerDomain,
    deviceCategory: doc.deviceCategory,
    browserCategory: doc.browserCategory,
    sessionIsNew: doc.sessionIsNew,
    metadata: doc.metadata,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function listAnalyticsEvents(
  deps: AnalyticsReportDeps,
  input: AnalyticsRangeQueryInput,
): Promise<AnalyticsEventListDto> {
  const range = await resolveAnalyticsRange(deps, input);
  const result = await deps.analytics.listEvents({
    from: range.from,
    to: range.to,
    page: input.page,
    limit: input.limit,
    ...(input.eventType ? { eventType: input.eventType } : {}),
    ...(input.project ? { projectSlug: input.project } : {}),
  });
  return {
    range: range.range,
    items: result.items.map(toEventListItem),
    total: result.total,
    page: result.page,
    limit: result.limit,
  };
}

function csvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export async function exportAnalyticsEventsCsv(
  deps: AnalyticsReportDeps,
  input: AnalyticsRangeQueryInput,
): Promise<{ csv: string; filename: string; count: number }> {
  const range = await resolveAnalyticsRange(deps, input);
  const docs = await deps.analytics.listEventsForExport(
    { from: range.from, to: range.to },
    input.eventType,
    50000,
  );
  const header = [
    'createdAt',
    'eventType',
    'projectSlug',
    'pagePath',
    'referrerDomain',
    'source',
    'deviceCategory',
    'browserCategory',
    'sessionIsNew',
    'metadata',
  ];
  const lines = [header.join(',')];
  for (const doc of docs) {
    lines.push(
      [
        doc.createdAt.toISOString(),
        doc.eventType,
        doc.projectSlug,
        doc.pagePath,
        doc.referrerDomain,
        doc.source,
        doc.deviceCategory,
        doc.browserCategory,
        doc.sessionIsNew,
        Object.keys(doc.metadata).length > 0 ? JSON.stringify(doc.metadata) : '',
      ]
        .map(csvCell)
        .join(','),
    );
  }
  const fromKey = range.range.from.slice(0, 10);
  const toKey = range.range.to.slice(0, 10);
  return {
    csv: lines.join('\n'),
    filename: `analytics-events-${fromKey}-to-${toKey}.csv`,
    count: docs.length,
  };
}

export async function listAnalyticsDailyAggregates(
  deps: AnalyticsReportDeps,
  input: AnalyticsRangeQueryInput,
): Promise<{ range: AnalyticsRangeDto; items: AnalyticsDailyAggregateDto[] }> {
  const range = await resolveAnalyticsRange(deps, input);
  const rows = await deps.analytics.listDailyAggregates({
    from: range.from,
    to: range.to,
  });
  return {
    range: range.range,
    items: rows.map((row) => ({
      date: row.date,
      eventType: row.eventType,
      projectSlug: row.projectSlug,
      pagePath: row.pagePath,
      totalEvents: row.totalEvents,
      uniqueSessions: row.uniqueSessions,
    })),
  };
}

function utcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function runAnalyticsMaintenance(
  deps: AnalyticsReportDeps,
): Promise<AnalyticsMaintenanceDto> {
  const now = new Date();
  const todayKey = utcDateKey(now);
  const yesterday = new Date(startOfUTCDay(now).getTime() - DAY_MS);
  const yesterdayKey = utcDateKey(yesterday);

  const dates = new Set<string>([todayKey, yesterdayKey]);

  const [coverage, latestAggregate] = await Promise.all([
    deps.analytics.coverage(),
    deps.analytics.latestAggregateDate(),
  ]);
  if (coverage.earliestEventAt && latestAggregate) {
    const gapStart = new Date(`${latestAggregate}T00:00:00.000Z`);
    gapStart.setUTCDate(gapStart.getUTCDate() + 1);
    const gapEnd = yesterday;
    let cursor = gapStart.getTime();
    let filled = 0;
    while (cursor <= gapEnd.getTime() && filled < 30) {
      dates.add(utcDateKey(new Date(cursor)));
      cursor += DAY_MS;
      filled += 1;
    }
  } else if (coverage.earliestEventAt && !latestAggregate) {
    const earliest = startOfUTCDay(coverage.earliestEventAt);
    let cursor = earliest.getTime();
    let filled = 0;
    while (cursor <= yesterday.getTime() && filled < 30) {
      dates.add(utcDateKey(new Date(cursor)));
      cursor += DAY_MS;
      filled += 1;
    }
  }

  const aggregation = await deps.analytics.aggregateDays([...dates].sort());
  const documentsUpserted = aggregation.reduce((sum, row) => sum + row.upserted, 0);

  const cutoff = new Date(now.getTime() - deps.retentionDays * DAY_MS);
  const rawEventsPurged = await deps.analytics.purgeEventsBefore(cutoff);

  return {
    ranAt: now.toISOString(),
    daysAggregated: [...dates].sort(),
    documentsUpserted,
    rawEventsPurged,
    retentionDays: deps.retentionDays,
  };
}
