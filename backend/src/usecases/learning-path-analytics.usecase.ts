import type {
  LearningPathAnalyticsDetailDto,
  LearningPathAnalyticsOverviewDto,
  LearningPathAnalyticsPerformanceDto,
  LearningPathAnalyticsSummaryDto,
  LearningPathAssessmentAnalyticsDto,
  LearningPathFunnelStageDto,
  LearningPathItemAnalyticsDto,
  LearningPathSectionAnalyticsDto,
} from '../entities/analytics.dto.js';
import type { LearningPath } from '../entities/learning-path.entity.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import type {
  AnalyticsRangeQuery,
  AnalyticsRepository,
  LearningPathDiscoveryRow,
  LearningPathSessionRow,
} from '../repositories/analytics.repository.js';
import { AppError } from '../utils/app-error.js';
import { resolveAnalyticsRange } from './analytics-report.usecase.js';
import type {
  AnalyticsRangeQueryInput,
  TourPerformanceQueryInput,
} from '../validators/index.js';

export interface LearningPathAnalyticsDeps {
  analytics: AnalyticsRepository;
  learningPaths: LearningPathRepository;
}

const MAX_DWELL_MS = 30 * 60 * 1000;
const UNKNOWN_ITEM_KEY = 'item:unknown';

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function rate(numerator: number, denominator: number): number | null {
  if (denominator <= 0) return null;
  return round1((numerator / denominator) * 100);
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

interface ItemView {
  itemKey: string;
  itemId: string | null;
  sectionId: string | null;
  itemType: string | null;
  itemPosition: number | null;
  at: Date;
}

interface SessionSummary {
  sessionId: string;
  started: boolean;
  completed: boolean;
  abandoned: boolean;
  restarts: number;
  firstAt: Date;
  terminalAt: Date | null;
  completionPct: number | null;
  durationMs: number | null;
  viewedItemKeys: Set<string>;
  completedItemKeys: Set<string>;
  skippedItemKeys: Set<string>;
  itemPositionByKey: Map<string, number>;
  itemTypeByKey: Map<string, string>;
  sectionByKey: Map<string, string>;
  itemEventCounts: Map<string, number>;
  itemViews: ItemView[];
  dwellByItem: Map<string, number>;
  assessments: Array<{
    itemId: string | null;
    scorePercent: number | null;
    passed: boolean | null;
  }>;
  maxPosition: number;
}

function itemKeyFor(itemId: string | null, itemPosition: number | null): string {
  if (itemId) return `id:${itemId}`;
  if (itemPosition !== null) return `pos:${itemPosition}`;
  return UNKNOWN_ITEM_KEY;
}

function analyzeSession(row: LearningPathSessionRow): SessionSummary {
  const events = [...row.events].sort(
    (a, b) => a.at.getTime() - b.at.getTime(),
  );
  const types = new Set(events.map((event) => event.type));
  const terminalEvents = events.filter(
    (event) =>
      event.type === 'learning_path_completed' ||
      event.type === 'learning_path_abandoned',
  );
  const terminalAt =
    terminalEvents.length > 0
      ? terminalEvents[terminalEvents.length - 1]!.at
      : null;
  const firstAt = events[0]?.at ?? new Date(0);

  let completionPct: number | null = null;
  if (types.has('learning_path_completed')) {
    completionPct = 100;
  } else {
    const abandoned = [...events]
      .reverse()
      .find(
        (event) =>
          event.type === 'learning_path_abandoned' &&
          event.completionPercentage !== null,
      );
    completionPct = abandoned?.completionPercentage ?? null;
  }

  const viewedItemKeys = new Set<string>();
  const completedItemKeys = new Set<string>();
  const skippedItemKeys = new Set<string>();
  const itemPositionByKey = new Map<string, number>();
  const itemTypeByKey = new Map<string, string>();
  const sectionByKey = new Map<string, string>();
  const itemEventCounts = new Map<string, number>();
  const itemViews: ItemView[] = [];

  for (const event of events) {
    if (
      event.type !== 'learning_item_viewed' &&
      event.type !== 'learning_item_completed' &&
      event.type !== 'learning_item_skipped'
    ) {
      continue;
    }
    const key = itemKeyFor(event.itemId, event.itemPosition);
    if (key === UNKNOWN_ITEM_KEY) continue;
    if (event.itemPosition !== null && !itemPositionByKey.has(key)) {
      itemPositionByKey.set(key, event.itemPosition);
    }
    if (event.itemType && !itemTypeByKey.has(key)) {
      itemTypeByKey.set(key, event.itemType);
    }
    if (event.sectionId && !sectionByKey.has(key)) {
      sectionByKey.set(key, event.sectionId);
    }
    itemEventCounts.set(key, (itemEventCounts.get(key) ?? 0) + 1);
    if (event.type === 'learning_item_viewed') {
      viewedItemKeys.add(key);
      itemViews.push({
        itemKey: key,
        itemId: event.itemId,
        sectionId: event.sectionId,
        itemType: event.itemType,
        itemPosition: event.itemPosition,
        at: event.at,
      });
    } else if (event.type === 'learning_item_completed') {
      completedItemKeys.add(key);
    } else {
      skippedItemKeys.add(key);
    }
  }

  const dwellByItem = new Map<string, number>();
  for (let i = 0; i + 1 < itemViews.length; i += 1) {
    const current = itemViews[i]!;
    const next = itemViews[i + 1]!;
    const diff = next.at.getTime() - current.at.getTime();
    if (diff < 0 || diff > MAX_DWELL_MS) continue;
    dwellByItem.set(
      current.itemKey,
      (dwellByItem.get(current.itemKey) ?? 0) + diff,
    );
  }

  const assessments = events
    .filter((event) => event.type === 'learning_assessment_submitted')
    .map((event) => ({
      itemId: event.itemId,
      scorePercent: event.score,
      passed:
        event.outcome === 'passed'
          ? true
          : event.outcome === 'failed'
            ? false
            : null,
    }));

  let maxPosition = -1;
  for (const key of [...viewedItemKeys, ...completedItemKeys]) {
    const pos = itemPositionByKey.get(key);
    if (pos !== undefined && pos > maxPosition) maxPosition = pos;
  }

  return {
    sessionId: row.sessionId,
    started: types.has('learning_path_started'),
    completed: types.has('learning_path_completed'),
    abandoned: types.has('learning_path_abandoned'),
    restarts: events.filter(
      (event) => event.type === 'learning_path_restarted',
    ).length,
    firstAt,
    terminalAt,
    completionPct,
    durationMs:
      terminalAt !== null
        ? Math.max(0, terminalAt.getTime() - firstAt.getTime())
        : null,
    viewedItemKeys,
    completedItemKeys,
    skippedItemKeys,
    itemPositionByKey,
    itemTypeByKey,
    sectionByKey,
    itemEventCounts,
    itemViews,
    dwellByItem,
    assessments,
    maxPosition,
  };
}

interface PathItemInfo {
  itemId: string;
  sectionId: string;
  title: string;
  type: string;
  position: number;
  required: boolean;
}

interface PathSectionInfo {
  sectionId: string;
  title: string;
  position: number;
  itemCount: number;
}

interface PathMeta {
  path: LearningPath | null;
  itemsById: Map<string, PathItemInfo>;
  sectionsById: Map<string, PathSectionInfo>;
  itemCount: number;
}

function buildPathMeta(path: LearningPath | null): PathMeta {
  const itemsById = new Map<string, PathItemInfo>();
  const sectionsById = new Map<string, PathSectionInfo>();
  let position = 0;
  if (path) {
    path.sections.forEach((section, sectionIndex) => {
      sectionsById.set(section.id, {
        sectionId: section.id,
        title: section.title,
        position: sectionIndex,
        itemCount: section.items.length,
      });
      section.items.forEach((item) => {
        itemsById.set(item.id, {
          itemId: item.id,
          sectionId: section.id,
          title: item.title,
          type: item.type,
          position,
          required: item.required,
        });
        position += 1;
      });
    });
  }
  return { path, itemsById, sectionsById, itemCount: position };
}

function positionForKey(
  key: string,
  itemPositionByKey: Map<string, number>,
  orderByItemId: Map<string, number>,
): number | null {
  if (key.startsWith('id:')) {
    const itemId = key.slice(3);
    const ordered = orderByItemId.get(itemId);
    if (ordered !== undefined) return ordered;
    const recorded = itemPositionByKey.get(key);
    return recorded ?? null;
  }
  if (key.startsWith('pos:')) {
    return Number(key.slice(4));
  }
  return null;
}

interface PathAnalysis {
  summary: Omit<
    LearningPathAnalyticsSummaryDto,
    'slug' | 'title' | 'status' | 'visibility' | 'sectionCount' | 'itemCount'
  >;
  sessions: SessionSummary[];
  funnel: LearningPathFunnelStageDto[];
  itemStats: Map<
    string,
    {
      viewed: Set<string>;
      completed: Set<string>;
      skipped: Set<string>;
      dropOff: Set<string>;
      dwellSum: number;
      dwellCount: number;
      totalEvents: number;
    }
  >;
  sectionStats: Map<
    string,
    { viewed: Set<string>; completed: Set<string> }
  >;
  assessments: {
    submissions: number;
    passed: number;
    failed: number;
    scorePercents: number[];
  };
}

function analyzePath(
  rows: LearningPathSessionRow[],
  discovery: LearningPathDiscoveryRow | undefined,
  meta: PathMeta,
): PathAnalysis {
  const sessions = rows.map(analyzeSession);
  const engagedSessions = sessions.length;
  const starts = sessions.filter((session) => session.started).length;
  const completions = sessions.filter((session) => session.completed).length;
  const abandons = sessions.filter((session) => session.abandoned).length;
  const restarts = sessions.reduce((sum, s) => sum + s.restarts, 0);

  const orderByItemId = new Map<string, number>();
  const recordedPositionByKey = new Map<string, number>();
  for (const [itemId, info] of meta.itemsById) {
    orderByItemId.set(itemId, info.position);
  }
  for (const session of sessions) {
    for (const [key, pos] of session.itemPositionByKey) {
      if (!recordedPositionByKey.has(key)) {
        recordedPositionByKey.set(key, pos);
      }
    }
  }

  const positionCache = new Map<string, number | null>();
  const positionOf = (key: string): number | null => {
    if (!positionCache.has(key)) {
      positionCache.set(
        key,
        positionForKey(key, recordedPositionByKey, orderByItemId),
      );
    }
    return positionCache.get(key) ?? null;
  };

  const maxPosition = new Map<string, number>();
  for (const session of sessions) {
    let max = session.maxPosition;
    for (const key of session.viewedItemKeys) {
      const pos = positionOf(key);
      if (pos !== null && pos > max) max = pos;
    }
    for (const key of session.completedItemKeys) {
      const pos = positionOf(key);
      if (pos !== null && pos > max) max = pos;
    }
    if (max >= 0) maxPosition.set(session.sessionId, max);
  }

  const totalItems = meta.itemCount;
  const itemUniverse = new Map<string, { sectionId: string | null }>();
  for (const [itemId] of meta.itemsById) {
    itemUniverse.set(`id:${itemId}`, {
      sectionId: meta.itemsById.get(itemId)!.sectionId,
    });
  }
  for (const session of sessions) {
    for (const key of [
      ...session.viewedItemKeys,
      ...session.completedItemKeys,
      ...session.skippedItemKeys,
    ]) {
      if (itemUniverse.has(key)) continue;
      itemUniverse.set(key, {
        sectionId: session.sectionByKey.get(key) ?? null,
      });
    }
  }

  const itemStats = new Map<
    string,
    {
      viewed: Set<string>;
      completed: Set<string>;
      skipped: Set<string>;
      dropOff: Set<string>;
      dwellSum: number;
      dwellCount: number;
      totalEvents: number;
    }
  >();
  for (const key of itemUniverse.keys()) {
    itemStats.set(key, {
      viewed: new Set(),
      completed: new Set(),
      skipped: new Set(),
      dropOff: new Set(),
      dwellSum: 0,
      dwellCount: 0,
      totalEvents: 0,
    });
  }

  const sectionStats = new Map<
    string,
    { viewed: Set<string>; completed: Set<string> }
  >();
  const ensureSection = (sectionId: string) => {
    if (!sectionStats.has(sectionId)) {
      sectionStats.set(sectionId, {
        viewed: new Set(),
        completed: new Set(),
      });
    }
    return sectionStats.get(sectionId)!;
  };

  for (const session of sessions) {
    const maxPos = maxPosition.get(session.sessionId) ?? -1;
    for (const [key, stat] of itemStats) {
      const pos = positionOf(key);
      const viewed = session.viewedItemKeys.has(key);
      const completedItem = session.completedItemKeys.has(key);
      if (viewed) stat.viewed.add(session.sessionId);
      if (completedItem) stat.completed.add(session.sessionId);
      if (session.skippedItemKeys.has(key)) stat.skipped.add(session.sessionId);
      if (pos !== null) {
        if (!viewed && maxPos > pos) stat.skipped.add(session.sessionId);
        if (
          viewed &&
          !completedItem &&
          maxPos === pos &&
          !session.completed &&
          session.started
        ) {
          stat.dropOff.add(session.sessionId);
        }
      }
      const dwell = session.dwellByItem.get(key);
      if (dwell !== undefined) {
        stat.dwellSum += dwell;
        stat.dwellCount += 1;
      }
      stat.totalEvents += session.itemEventCounts.get(key) ?? 0;
    }
    for (const key of session.viewedItemKeys) {
      const sectionId =
        session.sectionByKey.get(key) ??
        (key.startsWith('id:')
          ? meta.itemsById.get(key.slice(3))?.sectionId
          : null) ??
        itemUniverse.get(key)?.sectionId ??
        null;
      if (sectionId) ensureSection(sectionId).viewed.add(session.sessionId);
    }
    for (const key of session.completedItemKeys) {
      const sectionId =
        (key.startsWith('id:')
          ? meta.itemsById.get(key.slice(3))?.sectionId
          : null) ??
        session.sectionByKey.get(key) ??
        itemUniverse.get(key)?.sectionId ??
        null;
      if (sectionId) ensureSection(sectionId).completed.add(session.sessionId);
    }
  }

  // Funnel
  const firstItemSessions = sessions.filter((session) =>
    [...session.viewedItemKeys].some((key) => positionOf(key) !== null),
  ).length;
  const milestone = (fraction: number): number => {
    if (totalItems <= 1) return 0;
    return fraction * (totalItems - 1);
  };
  const progressSessions = (fraction: number): number =>
    sessions.filter((session) => {
      const maxPos = maxPosition.get(session.sessionId) ?? -1;
      return maxPos >= milestone(fraction);
    }).length;

  const funnelCounts: Array<{
    key: LearningPathFunnelStageDto['key'];
    label: string;
    sessions: number;
  }> = [
    {
      key: 'discovered',
      label: 'Path discovered',
      sessions: discovery?.uniqueSessions ?? 0,
    },
    { key: 'started', label: 'Learning started', sessions: engagedSessions },
    { key: 'first_item', label: 'First item viewed', sessions: firstItemSessions },
    { key: 'progress_25', label: '25% progress', sessions: progressSessions(0.25) },
    { key: 'progress_50', label: '50% progress', sessions: progressSessions(0.5) },
    { key: 'progress_75', label: '75% progress', sessions: progressSessions(0.75) },
    { key: 'completed', label: 'Path completed', sessions: completions },
  ];
  const funnel: LearningPathFunnelStageDto[] = funnelCounts.map(
    (stage, index) => {
      const previous = index > 0 ? funnelCounts[index - 1]!.sessions : null;
      return {
        key: stage.key,
        label: stage.label,
        sessions: stage.sessions,
        conversionFromPrevious:
          previous !== null && previous > 0
            ? round1((stage.sessions / previous) * 100)
            : null,
        dropOffFromPrevious:
          previous !== null && previous > 0
            ? round1(((previous - stage.sessions) / previous) * 100)
            : null,
      };
    },
  );

  const completionPcts = sessions
    .map((session) => session.completionPct)
    .filter((value): value is number => value !== null);
  const durations = sessions
    .map((session) => session.durationMs)
    .filter((value): value is number => value !== null)
    .map((ms) => ms / 1000);

  const assessmentEvents = sessions.flatMap((session) => session.assessments);
  const passedCount = assessmentEvents.filter((a) => a.passed === true).length;
  const failedCount = assessmentEvents.filter((a) => a.passed === false).length;
  const scorePercents = assessmentEvents
    .map((a) => a.scorePercent)
    .filter((value): value is number => value !== null);

  const itemViewsTotal = sessions.reduce(
    (sum, session) => sum + session.viewedItemKeys.size,
    0,
  );
  const itemCompletionsTotal = sessions.reduce(
    (sum, session) => sum + session.completedItemKeys.size,
    0,
  );

  return {
    summary: {
      views: discovery?.views ?? 0,
      uniqueViewers: discovery?.uniqueSessions ?? 0,
      starts,
      engagedSessions,
      completions,
      abandons,
      restarts,
      completionRate: rate(completions, engagedSessions),
      avgCompletionPercentage:
        completionPcts.length > 0 ? round1(mean(completionPcts)!) : null,
      avgDurationSeconds:
        durations.length > 0 ? round1(mean(durations)!) : null,
      itemViews: itemViewsTotal,
      itemCompletions: itemCompletionsTotal,
      assessments: assessmentEvents.length,
      assessmentPassRate: rate(
        passedCount,
        passedCount + failedCount,
      ),
      avgAssessmentScore:
        scorePercents.length > 0 ? round1(mean(scorePercents)!) : null,
    },
    sessions,
    funnel,
    itemStats,
    sectionStats,
    assessments: {
      submissions: assessmentEvents.length,
      passed: passedCount,
      failed: failedCount,
      scorePercents,
    },
  };
}

function groupSessionRows(
  rows: LearningPathSessionRow[],
): Map<string, LearningPathSessionRow[]> {
  const grouped = new Map<string, LearningPathSessionRow[]>();
  for (const row of rows) {
    if (!row.pathSlug) continue;
    const list = grouped.get(row.pathSlug) ?? [];
    list.push(row);
    grouped.set(row.pathSlug, list);
  }
  return grouped;
}

function groupDiscovery(
  rows: LearningPathDiscoveryRow[],
): Map<string, LearningPathDiscoveryRow> {
  const map = new Map<string, LearningPathDiscoveryRow>();
  for (const row of rows) {
    map.set(row.pathSlug, row);
  }
  return map;
}

async function loadPathMetas(
  deps: LearningPathAnalyticsDeps,
  slugs: string[],
): Promise<Map<string, PathMeta>> {
  const paths = await deps.learningPaths.listAll();
  const bySlug = new Map(paths.map((path) => [path.slug, path]));
  const result = new Map<string, PathMeta>();
  for (const slug of new Set(slugs)) {
    result.set(slug, buildPathMeta(bySlug.get(slug) ?? null));
  }
  return result;
}

function toSummaryDto(
  slug: string,
  meta: PathMeta,
  analysis: PathAnalysis,
): LearningPathAnalyticsSummaryDto {
  return {
    slug,
    title: meta.path?.title ?? null,
    status: meta.path?.status ?? null,
    visibility: meta.path?.visibility ?? null,
    sectionCount: meta.path?.sections.length ?? 0,
    itemCount: meta.itemCount,
    ...analysis.summary,
  };
}

async function loadAnalyses(
  deps: LearningPathAnalyticsDeps,
  range: AnalyticsRangeQuery,
  scope?: { pathSlug?: string },
): Promise<{
  grouped: Map<string, LearningPathSessionRow[]>;
  discovery: Map<string, LearningPathDiscoveryRow>;
}> {
  const [sessionRows, discoveryRows] = await Promise.all([
    deps.analytics.learningPathSessionEvents(range, scope),
    deps.analytics.learningPathDiscovery(range),
  ]);
  let discovery = groupDiscovery(discoveryRows);
  if (scope?.pathSlug) {
    discovery = new Map(
      [...discovery.entries()].filter(([slug]) => slug === scope.pathSlug),
    );
  }
  return { grouped: groupSessionRows(sessionRows), discovery };
}

export async function getLearningPathAnalyticsOverview(
  deps: LearningPathAnalyticsDeps,
  input: AnalyticsRangeQueryInput,
): Promise<LearningPathAnalyticsOverviewDto> {
  const range = await resolveAnalyticsRange(
    { analytics: deps.analytics },
    input,
  );
  const [current, previous] = await Promise.all([
    loadAnalyses(deps, range),
    loadAnalyses(deps, range.previous),
  ]);

  const keys = new Set([...current.grouped.keys(), ...current.discovery.keys()]);
  const metas = await loadPathMetas(deps, [...keys]);

  const summaries: LearningPathAnalyticsSummaryDto[] = [];
  const funnelTotals = new Map<string, number>();
  const totals = {
    pathViews: 0,
    uniqueViewers: 0,
    starts: 0,
    engagedSessions: 0,
    completions: 0,
    abandons: 0,
    assessments: 0,
    assessmentPassed: 0,
    assessmentFailed: 0,
    completionPcts: [] as number[],
    durations: [] as number[],
  };

  for (const slug of keys) {
    const meta = metas.get(slug) ?? buildPathMeta(null);
    const analysis = analyzePath(
      current.grouped.get(slug) ?? [],
      current.discovery.get(slug),
      meta,
    );
    summaries.push(toSummaryDto(slug, meta, analysis));
    for (const stage of analysis.funnel) {
      funnelTotals.set(
        stage.key,
        (funnelTotals.get(stage.key) ?? 0) + stage.sessions,
      );
    }
    totals.pathViews += analysis.summary.views;
    totals.uniqueViewers += analysis.summary.uniqueViewers;
    totals.starts += analysis.summary.starts;
    totals.engagedSessions += analysis.summary.engagedSessions;
    totals.completions += analysis.summary.completions;
    totals.abandons += analysis.summary.abandons;
    totals.assessments += analysis.summary.assessments;
    totals.assessmentPassed += analysis.assessments.passed;
    totals.assessmentFailed += analysis.assessments.failed;
    for (const session of analysis.sessions) {
      if (session.completionPct !== null) {
        totals.completionPcts.push(session.completionPct);
      }
      if (session.durationMs !== null) {
        totals.durations.push(session.durationMs / 1000);
      }
    }
  }

  const previousViews = [...previous.discovery.values()].reduce(
    (sum, row) => sum + row.views,
    0,
  );
  const previousStarts = [...previous.grouped.values()].reduce(
    (sum, rows) =>
      sum +
      rows.filter((row) =>
        row.events.some((event) => event.type === 'learning_path_started'),
      ).length,
    0,
  );
  const previousCompletions = [...previous.grouped.values()].reduce(
    (sum, rows) =>
      sum +
      rows.filter((row) =>
        row.events.some((event) => event.type === 'learning_path_completed'),
      ).length,
    0,
  );

  const funnelLabels: Array<{
    key: LearningPathFunnelStageDto['key'];
    label: string;
  }> = [
    { key: 'discovered', label: 'Path discovered' },
    { key: 'started', label: 'Learning started' },
    { key: 'first_item', label: 'First item viewed' },
    { key: 'progress_25', label: '25% progress' },
    { key: 'progress_50', label: '50% progress' },
    { key: 'progress_75', label: '75% progress' },
    { key: 'completed', label: 'Path completed' },
  ];
  const funnel: LearningPathFunnelStageDto[] = funnelLabels.map(
    (stage, index) => {
      const sessions = funnelTotals.get(stage.key) ?? 0;
      const previousSessions =
        index > 0 ? (funnelTotals.get(funnelLabels[index - 1]!.key) ?? 0) : null;
      return {
        key: stage.key,
        label: stage.label,
        sessions,
        conversionFromPrevious:
          previousSessions !== null && previousSessions > 0
            ? round1((sessions / previousSessions) * 100)
            : null,
        dropOffFromPrevious:
          previousSessions !== null && previousSessions > 0
            ? round1(((previousSessions - sessions) / previousSessions) * 100)
            : null,
      };
    },
  );

  summaries.sort((a, b) => b.views - a.views || a.slug.localeCompare(b.slug));

  return {
    range: range.range,
    totals: {
      pathViews: totals.pathViews,
      uniqueViewers: totals.uniqueViewers,
      starts: totals.starts,
      engagedSessions: totals.engagedSessions,
      completions: totals.completions,
      abandons: totals.abandons,
      completionRate: rate(totals.completions, totals.engagedSessions),
      avgCompletionPercentage:
        totals.completionPcts.length > 0
          ? round1(mean(totals.completionPcts)!)
          : null,
      avgDurationSeconds:
        totals.durations.length > 0 ? round1(mean(totals.durations)!) : null,
      assessments: totals.assessments,
      assessmentPassRate: rate(
        totals.assessmentPassed,
        totals.assessmentPassed + totals.assessmentFailed,
      ),
    },
    previous: {
      pathViews: previousViews,
      starts: previousStarts,
      completions: previousCompletions,
    },
    funnel,
    topPaths: summaries.slice(0, 10),
  };
}

export async function getLearningPathAnalyticsPerformance(
  deps: LearningPathAnalyticsDeps,
  input: TourPerformanceQueryInput,
): Promise<LearningPathAnalyticsPerformanceDto> {
  const range = await resolveAnalyticsRange(
    { analytics: deps.analytics },
    input,
  );
  const { grouped, discovery } = await loadAnalyses(deps, range);
  const keys = new Set([...grouped.keys(), ...discovery.keys()]);
  const metas = await loadPathMetas(deps, [...keys]);

  const items: LearningPathAnalyticsSummaryDto[] = [];
  for (const slug of keys) {
    const meta = metas.get(slug) ?? buildPathMeta(null);
    const analysis = analyzePath(
      grouped.get(slug) ?? [],
      discovery.get(slug),
      meta,
    );
    items.push(toSummaryDto(slug, meta, analysis));
  }
  items.sort(
    (a, b) =>
      b.views - a.views ||
      b.engagedSessions - a.engagedSessions ||
      a.slug.localeCompare(b.slug),
  );

  const page = input.page ?? 1;
  const limit = input.limit ?? 20;
  return {
    range: range.range,
    items: items.slice((page - 1) * limit, page * limit),
    total: items.length,
    page,
    limit,
  };
}

export async function getLearningPathAnalyticsDetail(
  deps: LearningPathAnalyticsDeps,
  slug: string,
  input: AnalyticsRangeQueryInput,
): Promise<LearningPathAnalyticsDetailDto> {
  const range = await resolveAnalyticsRange(
    { analytics: deps.analytics },
    input,
  );
  const { grouped, discovery } = await loadAnalyses(deps, range, {
    pathSlug: slug,
  });
  const metas = await loadPathMetas(deps, [slug]);
  const meta = metas.get(slug) ?? buildPathMeta(null);
  const analysis = analyzePath(
    grouped.get(slug) ?? [],
    discovery.get(slug),
    meta,
  );

  if (!meta.path && analysis.summary.engagedSessions === 0) {
    throw new AppError(404, 'Learning path not found', 'LEARNING_PATH_NOT_FOUND');
  }

  const items: LearningPathItemAnalyticsDto[] = [...analysis.itemStats.entries()]
    .map(([key, stat]) => {
      const itemId = key.startsWith('id:') ? key.slice(3) : key;
      const info = meta.itemsById.get(itemId);
      const recordedPos =
        analysis.sessions
          .map((session) => session.itemPositionByKey.get(key))
          .find((value): value is number => value !== undefined) ?? null;
      const pos =
        info?.position ??
        (key.startsWith('pos:') ? Number(key.slice(4)) : recordedPos);
      const sectionId =
        info?.sectionId ??
        analysis.sessions
          .map((session) => session.sectionByKey.get(key))
          .find((value): value is string => value !== undefined) ??
        null;
      return {
        itemId,
        sectionId,
        title: info?.title ?? null,
        type: info?.type ?? null,
        position: pos,
        required: info?.required ?? null,
        existsInPath: Boolean(info),
        viewedSessions: stat.viewed.size,
        completedSessions: stat.completed.size,
        skippedSessions: stat.skipped.size,
        dropOffSessions: stat.dropOff.size,
        totalEvents: stat.totalEvents,
        avgDwellSeconds:
          stat.dwellCount > 0
            ? round1(stat.dwellSum / stat.dwellCount / 1000)
            : null,
        reachRate: rate(stat.viewed.size, analysis.summary.engagedSessions),
        completionRate: rate(stat.completed.size, stat.viewed.size),
        dropOffRate: rate(stat.dropOff.size, stat.viewed.size),
      };
    })
    .sort((a, b) => {
      const pa = a.position ?? Number.MAX_SAFE_INTEGER;
      const pb = b.position ?? Number.MAX_SAFE_INTEGER;
      if (pa !== pb) return pa - pb;
      return a.itemId.localeCompare(b.itemId);
    });

  const sections: LearningPathSectionAnalyticsDto[] = [
    ...analysis.sectionStats.entries(),
  ]
    .map(([sectionId, stat]) => {
      const info = meta.sectionsById.get(sectionId);
      return {
        sectionId,
        title: info?.title ?? null,
        position: info?.position ?? null,
        itemCount: info?.itemCount ?? 0,
        viewedSessions: stat.viewed.size,
        completedSessions: stat.completed.size,
        completionRate: rate(stat.completed.size, stat.viewed.size),
      };
    })
    .sort((a, b) => {
      const pa = a.position ?? Number.MAX_SAFE_INTEGER;
      const pb = b.position ?? Number.MAX_SAFE_INTEGER;
      if (pa !== pb) return pa - pb;
      return a.sectionId.localeCompare(b.sectionId);
    });

  // Assessment stats per item — submit events carry itemId metadata.
  const assessmentByItem = new Map<
    string,
    { submissions: number; passed: number; failed: number; scores: number[] }
  >();
  for (const session of analysis.sessions) {
    for (const event of session.assessments) {
      if (!event.itemId) continue;
      const stat = assessmentByItem.get(event.itemId) ?? {
        submissions: 0,
        passed: 0,
        failed: 0,
        scores: [],
      };
      stat.submissions += 1;
      if (event.passed === true) stat.passed += 1;
      if (event.passed === false) stat.failed += 1;
      if (event.scorePercent !== null) stat.scores.push(event.scorePercent);
      assessmentByItem.set(event.itemId, stat);
    }
  }
  const assessments: LearningPathAssessmentAnalyticsDto[] = items
    .filter((item) => item.type === 'knowledge-check')
    .map((item) => {
      const stat = assessmentByItem.get(item.itemId);
      const decided = (stat?.passed ?? 0) + (stat?.failed ?? 0);
      return {
        itemId: item.itemId,
        title: item.title,
        submissions: stat?.submissions ?? 0,
        passed: stat?.passed ?? 0,
        failed: stat?.failed ?? 0,
        passRate: stat ? rate(stat.passed, decided) : null,
        avgScorePercent:
          stat && stat.scores.length > 0
            ? round1(mean(stat.scores)!)
            : null,
      };
    });

  return {
    range: range.range,
    path: meta.path
      ? {
          slug: meta.path.slug,
          title: meta.path.title,
          status: meta.path.status,
          visibility: meta.path.visibility,
          sectionCount: meta.path.sections.length,
          itemCount: meta.itemCount,
        }
      : null,
    summary: toSummaryDto(slug, meta, analysis),
    sections,
    items,
    assessments,
    funnel: analysis.funnel,
  };
}
