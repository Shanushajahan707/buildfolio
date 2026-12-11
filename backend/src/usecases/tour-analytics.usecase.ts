import type {
  TourAnalyticsDetailDto,
  TourAnalyticsOverviewDto,
  TourAnalyticsSummaryDto,
  TourAnalyticsTimelineDto,
  TourCompareDto,
  TourCompareItemDto,
  TourFunnelStageDto,
  TourPerformanceDto,
  TourPerformanceItemDto,
  TourResourceEngagementDto,
  TourStepAnalyticsDto,
} from '../entities/analytics.dto.js';
import type { Project } from '../entities/project.entity.js';
import type { ProjectTour, TourStep } from '../entities/tour.entity.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type {
  AnalyticsRepository,
  TourDiscoveryRow,
  TourSessionRow,
} from '../repositories/analytics.repository.js';
import { AppError } from '../utils/app-error.js';
import {
  resolveAnalyticsRange,
  type ResolvedAnalyticsRange,
} from './analytics-report.usecase.js';
import type {
  AnalyticsRangeQueryInput,
  TourCompareQueryInput,
  TourPerformanceQueryInput,
} from '../validators/index.js';

export interface TourAnalyticsDeps {
  analytics: AnalyticsRepository;
  projects: ProjectRepository;
  tours: TourRepository;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DWELL_MS = 30 * 60 * 1000;
const UNKNOWN_STEP_KEY = 'step:unknown';

function startOfUTCDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function tourKey(projectSlug: string, tourSlug: string): string {
  return `${projectSlug}/${tourSlug}`;
}

function splitTourKey(key: string): { projectSlug: string; tourSlug: string } {
  const index = key.indexOf('/');
  return { projectSlug: key.slice(0, index), tourSlug: key.slice(index + 1) };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return round1(((current - previous) / previous) * 100);
}

function rate(numerator: number, denominator: number): number | null {
  if (denominator <= 0) return null;
  return round1((numerator / denominator) * 100);
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

interface StepView {
  stepKey: string;
  stepId: string | null;
  stepIndex: number | null;
  at: Date;
}

interface SessionSummary {
  sessionId: string;
  started: boolean;
  completed: boolean;
  abandoned: boolean;
  restarts: number;
  resourceOpens: number;
  firstAt: Date;
  terminalAt: Date | null;
  completionPct: number | null;
  durationMs: number | null;
  viewedStepKeys: Set<string>;
  completedStepKeys: Set<string>;
  stepIndexByKey: Map<string, number>;
  stepEventCounts: Map<string, number>;
  stepViews: StepView[];
  dwellByStep: Map<string, number>;
}

function stepKeyFor(stepId: string | null, stepIndex: number | null): string {
  if (stepId) return `id:${stepId}`;
  if (stepIndex !== null) return `idx:${stepIndex}`;
  return UNKNOWN_STEP_KEY;
}

function analyzeSession(row: TourSessionRow): SessionSummary {
  const events = [...row.events].sort(
    (a, b) => a.at.getTime() - b.at.getTime(),
  );
  const types = new Set(events.map((event) => event.type));
  const terminalEvents = events.filter(
    (event) => event.type === 'tour_completed' || event.type === 'tour_abandoned',
  );
  const terminalAt =
    terminalEvents.length > 0
      ? terminalEvents[terminalEvents.length - 1]!.at
      : null;
  const firstAt = events[0]?.at ?? new Date(0);

  let completionPct: number | null = null;
  if (types.has('tour_completed')) {
    completionPct = 100;
  } else {
    const abandoned = [...events]
      .reverse()
      .find(
        (event) =>
          event.type === 'tour_abandoned' &&
          event.completionPercentage !== null,
      );
    completionPct = abandoned?.completionPercentage ?? null;
  }

  const viewedStepKeys = new Set<string>();
  const completedStepKeys = new Set<string>();
  const stepIndexByKey = new Map<string, number>();
  const stepEventCounts = new Map<string, number>();
  const stepViews: StepView[] = [];

  for (const event of events) {
    if (event.type !== 'tour_step_viewed' && event.type !== 'tour_step_completed') {
      continue;
    }
    const key = stepKeyFor(event.stepId, event.stepIndex);
    if (key === UNKNOWN_STEP_KEY) continue;
    if (event.stepIndex !== null && !stepIndexByKey.has(key)) {
      stepIndexByKey.set(key, event.stepIndex);
    }
    stepEventCounts.set(key, (stepEventCounts.get(key) ?? 0) + 1);
    if (event.type === 'tour_step_viewed') {
      viewedStepKeys.add(key);
      stepViews.push({
        stepKey: key,
        stepId: event.stepId,
        stepIndex: event.stepIndex,
        at: event.at,
      });
    } else {
      completedStepKeys.add(key);
    }
  }

  // Dwell: attribute the gap between consecutive step views to the earlier step.
  const dwellByStep = new Map<string, number>();
  for (let i = 0; i + 1 < stepViews.length; i += 1) {
    const current = stepViews[i]!;
    const next = stepViews[i + 1]!;
    const diff = next.at.getTime() - current.at.getTime();
    if (diff < 0 || diff > MAX_DWELL_MS) continue;
    dwellByStep.set(
      current.stepKey,
      (dwellByStep.get(current.stepKey) ?? 0) + diff,
    );
  }

  return {
    sessionId: row.sessionId,
    started: types.has('tour_started'),
    completed: types.has('tour_completed'),
    abandoned: types.has('tour_abandoned'),
    restarts: events.filter((event) => event.type === 'tour_restarted').length,
    resourceOpens: events.filter((event) => event.type === 'tour_resource_opened')
      .length,
    firstAt,
    terminalAt,
    completionPct,
    durationMs:
      terminalAt !== null
        ? Math.max(0, terminalAt.getTime() - firstAt.getTime())
        : null,
    viewedStepKeys,
    completedStepKeys,
    stepIndexByKey,
    stepEventCounts,
    stepViews,
    dwellByStep,
  };
}

interface TourStepInfo {
  stepId: string;
  title: string | null;
  position: number | null;
  existsInTour: boolean;
  optional: boolean | null;
}

interface TourAnalysis {
  summary: Omit<
    TourAnalyticsSummaryDto,
    'projectSlug' | 'tourSlug' | 'tourTitle' | 'projectTitle' | 'tourStatus' | 'stepCount'
  > & { engagedSessions: number };
  steps: TourStepAnalyticsDto[];
  funnel: TourFunnelStageDto[];
}

function visibleSteps(tour: ProjectTour | null): TourStep[] {
  if (!tour) return [];
  return [...tour.steps]
    .filter((step) => step.visibility !== 'private')
    .sort((a, b) => a.order - b.order);
}

function positionForKey(
  key: string,
  stepIndexByKey: Map<string, number>,
  orderByStepId: Map<string, number>,
): number | null {
  if (key.startsWith('id:')) {
    const stepId = key.slice(3);
    const ordered = orderByStepId.get(stepId);
    if (ordered !== undefined) return ordered;
    const recorded = stepIndexByKey.get(key);
    return recorded ?? null;
  }
  if (key.startsWith('idx:')) {
    return Number(key.slice(4));
  }
  return null;
}

function analyzeTour(
  rows: TourSessionRow[],
  discovery: TourDiscoveryRow | undefined,
  tour: ProjectTour | null,
): TourAnalysis {
  const sessions = rows.map(analyzeSession);
  const engagedSessions = sessions.length;
  const starts = sessions.filter((session) => session.started).length;
  const completions = sessions.filter((session) => session.completed).length;
  const abandons = sessions.filter((session) => session.abandoned).length;
  const restarts = sessions.reduce((sum, s) => sum + s.restarts, 0);
  const resourceOpens = sessions.reduce((sum, s) => sum + s.resourceOpens, 0);

  const orderByStepId = new Map<string, number>();
  const infoByStepId = new Map<string, TourStepInfo>();
  const steps = visibleSteps(tour);
  steps.forEach((step, index) => {
    orderByStepId.set(step.id, index);
    infoByStepId.set(step.id, {
      stepId: step.id,
      title: step.title,
      position: index,
      existsInTour: true,
      optional: step.optional,
    });
  });
  const totalSteps = steps.length;

  // Merge per-session recorded step indexes for step-id-keyed entries.
  const recordedIndexByKey = new Map<string, number>();
  for (const session of sessions) {
    for (const [key, index] of session.stepIndexByKey) {
      if (!recordedIndexByKey.has(key)) recordedIndexByKey.set(key, index);
    }
  }

  const positionCache = new Map<string, number | null>();
  const positionOf = (key: string): number | null => {
    if (!positionCache.has(key)) {
      positionCache.set(
        key,
        positionForKey(key, recordedIndexByKey, orderByStepId),
      );
    }
    return positionCache.get(key) ?? null;
  };

  // Max reached position per session (0-based step index).
  const maxPosition = new Map<string, number>();
  for (const session of sessions) {
    let max = -1;
    for (const key of session.viewedStepKeys) {
      const pos = positionOf(key);
      if (pos !== null && pos > max) max = pos;
    }
    for (const key of session.completedStepKeys) {
      const pos = positionOf(key);
      if (pos !== null && pos > max) max = pos;
    }
    if (max >= 0) maxPosition.set(session.sessionId, max);
  }

  const effectiveTotalSteps =
    totalSteps > 0
      ? totalSteps
      : sessions.reduce((max, session) => {
          for (const index of session.stepIndexByKey.values()) {
            if (index + 1 > max) max = index + 1;
          }
          return max;
        }, 0);

  // Step universe: current tour steps plus any step keys seen in events.
  const stepUniverse = new Map<string, TourStepInfo>();
  for (const [stepId, info] of infoByStepId) {
    stepUniverse.set(`id:${stepId}`, info);
  }
  for (const session of sessions) {
    for (const key of session.viewedStepKeys) {
      if (stepUniverse.has(key)) continue;
      const pos = positionOf(key);
      const recorded = recordedIndexByKey.get(key) ?? null;
      stepUniverse.set(key, {
        stepId: key.startsWith('id:') ? key.slice(3) : key,
        title: null,
        position: pos ?? recorded,
        existsInTour: false,
        optional: null,
      });
    }
    for (const key of session.completedStepKeys) {
      if (stepUniverse.has(key)) continue;
      const pos = positionOf(key);
      const recorded = recordedIndexByKey.get(key) ?? null;
      stepUniverse.set(key, {
        stepId: key.startsWith('id:') ? key.slice(3) : key,
        title: null,
        position: pos ?? recorded,
        existsInTour: false,
        optional: null,
      });
    }
  }

  const stepStats = new Map<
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
  for (const key of stepUniverse.keys()) {
    stepStats.set(key, {
      viewed: new Set(),
      completed: new Set(),
      skipped: new Set(),
      dropOff: new Set(),
      dwellSum: 0,
      dwellCount: 0,
      totalEvents: 0,
    });
  }

  for (const session of sessions) {
    const maxPos = maxPosition.get(session.sessionId) ?? -1;
    for (const [key, stat] of stepStats) {
      const pos = positionOf(key);
      const viewed = session.viewedStepKeys.has(key);
      const completedStep = session.completedStepKeys.has(key);
      if (viewed) stat.viewed.add(session.sessionId);
      if (completedStep) stat.completed.add(session.sessionId);
      if (pos !== null) {
        if (!viewed && maxPos > pos) stat.skipped.add(session.sessionId);
        if (
          viewed &&
          !completedStep &&
          maxPos === pos &&
          !session.completed &&
          session.started
        ) {
          stat.dropOff.add(session.sessionId);
        }
      }
      const dwell = session.dwellByStep.get(key);
      if (dwell !== undefined) {
        stat.dwellSum += dwell;
        stat.dwellCount += 1;
      }
      stat.totalEvents += session.stepEventCounts.get(key) ?? 0;
    }
  }

  const stepsOut: TourStepAnalyticsDto[] = [...stepUniverse.entries()]
    .map(([key, info]) => {
      const stat = stepStats.get(key)!;
      const pos = info.position ?? positionOf(key);
      return {
        stepId: info.stepId,
        title: info.title,
        position: pos,
        existsInTour: info.existsInTour,
        optional: info.optional,
        viewedSessions: stat.viewed.size,
        completedSessions: stat.completed.size,
        skippedSessions: stat.skipped.size,
        dropOffSessions: stat.dropOff.size,
        totalEvents: stat.totalEvents,
        avgDwellSeconds:
          stat.dwellCount > 0
            ? round1(stat.dwellSum / stat.dwellCount / 1000)
            : null,
        reachRate: rate(stat.viewed.size, engagedSessions),
        completionRate: rate(stat.completed.size, stat.viewed.size),
        dropOffRate: rate(stat.dropOff.size, stat.viewed.size),
      };
    })
    .sort((a, b) => {
      const pa = a.position ?? Number.MAX_SAFE_INTEGER;
      const pb = b.position ?? Number.MAX_SAFE_INTEGER;
      if (pa !== pb) return pa - pb;
      return a.stepId.localeCompare(b.stepId);
    });

  // Funnel
  const firstStepSessions = sessions.filter((session) =>
    [...session.viewedStepKeys].some((key) => positionOf(key) === 0),
  ).length;
  const milestone = (fraction: number): number => {
    if (effectiveTotalSteps <= 1) return 0;
    return fraction * (effectiveTotalSteps - 1);
  };
  const progressSessions = (fraction: number): number =>
    sessions.filter((session) => {
      const maxPos = maxPosition.get(session.sessionId) ?? -1;
      return maxPos >= milestone(fraction);
    }).length;

  const funnelCounts: Array<{ key: TourFunnelStageDto['key']; label: string; sessions: number }> = [
    { key: 'discovered', label: 'Tour discovered', sessions: discovery?.uniqueSessions ?? 0 },
    { key: 'started', label: 'Tour started', sessions: engagedSessions },
    { key: 'first_step', label: 'First step viewed', sessions: firstStepSessions },
    { key: 'progress_25', label: '25% progress', sessions: progressSessions(0.25) },
    { key: 'progress_50', label: '50% progress', sessions: progressSessions(0.5) },
    { key: 'progress_75', label: '75% progress', sessions: progressSessions(0.75) },
    { key: 'completed', label: 'Tour completed', sessions: completions },
  ];
  const funnel: TourFunnelStageDto[] = funnelCounts.map((stage, index) => {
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
  });

  const completionPcts = sessions
    .map((session) => session.completionPct)
    .filter((value): value is number => value !== null);
  const durations = sessions
    .map((session) => session.durationMs)
    .filter((value): value is number => value !== null)
    .map((ms) => ms / 1000);

  return {
    summary: {
      views: discovery?.views ?? 0,
      starts,
      engagedSessions,
      completions,
      abandons,
      restarts,
      completionRate: rate(completions, engagedSessions),
      avgCompletionPercentage:
        completionPcts.length > 0
          ? round1(mean(completionPcts)!)
          : null,
      avgDurationSeconds:
        durations.length > 0 ? round1(mean(durations)!) : null,
      resourceOpens,
    },
    steps: stepsOut,
    funnel,
  };
}

async function loadTourMetas(
  deps: TourAnalyticsDeps,
  projectSlugs: string[],
): Promise<Map<string, { project: Project | null; tours: Map<string, ProjectTour> }>> {
  const result = new Map<
    string,
    { project: Project | null; tours: Map<string, ProjectTour> }
  >();
  await Promise.all(
    [...new Set(projectSlugs)].map(async (projectSlug) => {
      const project = await deps.projects.findBySlug(projectSlug);
      const tours = project
        ? await deps.tours.listByProjectSlug(project.slug)
        : [];
      result.set(projectSlug, {
        project,
        tours: new Map(tours.map((tour) => [tour.slug, tour])),
      });
    }),
  );
  return result;
}

function groupSessionRows(rows: TourSessionRow[]): Map<string, TourSessionRow[]> {
  const grouped = new Map<string, TourSessionRow[]>();
  for (const row of rows) {
    if (!row.projectSlug || !row.tourSlug) continue;
    const key = tourKey(row.projectSlug, row.tourSlug);
    const list = grouped.get(key) ?? [];
    list.push(row);
    grouped.set(key, list);
  }
  return grouped;
}

function groupDiscovery(rows: TourDiscoveryRow[]): Map<string, TourDiscoveryRow> {
  const map = new Map<string, TourDiscoveryRow>();
  for (const row of rows) {
    map.set(tourKey(row.projectSlug, row.tourSlug), row);
  }
  return map;
}

function performanceItem(
  key: string,
  analysis: ReturnType<typeof analyzeTour>,
  metas: Map<string, { project: Project | null; tours: Map<string, ProjectTour> }>,
  trendPercent: number | null,
): TourPerformanceItemDto {
  const { projectSlug, tourSlug } = splitTourKey(key);
  const meta = metas.get(projectSlug);
  const tour = meta?.tours.get(tourSlug) ?? null;
  return {
    projectSlug,
    tourSlug,
    tourTitle: tour?.title ?? null,
    projectTitle: meta?.project?.title ?? null,
    tourStatus: tour?.status ?? null,
    views: analysis.summary.views,
    starts: analysis.summary.starts,
    engagedSessions: analysis.summary.engagedSessions,
    completions: analysis.summary.completions,
    abandons: analysis.summary.abandons,
    restarts: analysis.summary.restarts,
    completionRate: analysis.summary.completionRate,
    avgCompletionPercentage: analysis.summary.avgCompletionPercentage,
    avgDurationSeconds: analysis.summary.avgDurationSeconds,
    resourceOpens: analysis.summary.resourceOpens,
    trendPercent,
  };
}

async function loadAnalyses(
  deps: TourAnalyticsDeps,
  range: ResolvedAnalyticsRange,
  scope?: { projectSlug?: string; tourSlug?: string },
): Promise<{
  grouped: Map<string, TourSessionRow[]>;
  discovery: Map<string, TourDiscoveryRow>;
}> {
  const [sessionRows, discoveryRows] = await Promise.all([
    deps.analytics.tourSessionEvents(
      { from: range.from, to: range.to },
      scope,
    ),
    deps.analytics.tourDiscovery({ from: range.from, to: range.to }),
  ]);
  let discovery = groupDiscovery(discoveryRows);
  if (scope?.projectSlug || scope?.tourSlug) {
    discovery = new Map(
      [...discovery.entries()].filter(([key]) => {
        const parts = splitTourKey(key);
        if (scope.projectSlug && parts.projectSlug !== scope.projectSlug) {
          return false;
        }
        if (scope.tourSlug && parts.tourSlug !== scope.tourSlug) return false;
        return true;
      }),
    );
  }
  return { grouped: groupSessionRows(sessionRows), discovery };
}

export async function getTourAnalyticsOverview(
  deps: TourAnalyticsDeps,
  input: AnalyticsRangeQueryInput,
): Promise<TourAnalyticsOverviewDto> {
  const range = await resolveAnalyticsRange(deps, input);
  const [current, previous] = await Promise.all([
    loadAnalyses(deps, range),
    loadAnalyses(deps, {
      ...range,
      from: range.previous.from,
      to: range.previous.to,
    }),
  ]);

  const keys = new Set([...current.grouped.keys(), ...current.discovery.keys()]);
  const projectSlugs = [...keys].map((key) => splitTourKey(key).projectSlug);
  const metas = await loadTourMetas(deps, projectSlugs);

  const items: TourPerformanceItemDto[] = [];
  const funnelTotals = new Map<string, number>();
  for (const key of keys) {
    const rows = current.grouped.get(key) ?? [];
    const discoveryRow = current.discovery.get(key);
    const analysis = analyzeTour(rows, discoveryRow, null);
    const prevRows = previous.grouped.get(key) ?? [];
    const prevDiscovery = previous.discovery.get(key);
    const prevAnalysis = analyzeTour(prevRows, prevDiscovery, null);
    for (const stage of analysis.funnel) {
      funnelTotals.set(
        stage.key,
        (funnelTotals.get(stage.key) ?? 0) + stage.sessions,
      );
    }
    items.push(
      performanceItem(
        key,
        analysis,
        metas,
        pctChange(analysis.summary.starts, prevAnalysis.summary.starts),
      ),
    );
  }
  items.sort((a, b) => b.starts - a.starts || b.views - a.views);

  const totals = items.reduce(
    (acc, item) => ({
      tourViews: acc.tourViews + item.views,
      starts: acc.starts + item.starts,
      engagedSessions: acc.engagedSessions + item.engagedSessions,
      completions: acc.completions + item.completions,
      abandons: acc.abandons + item.abandons,
      resourceInteractions: acc.resourceInteractions + item.resourceOpens,
      completionPctSum: acc.completionPctSum + (item.completionRate ?? 0) * (item.engagedSessions || 0),
      durationSum: acc.durationSum + (item.avgDurationSeconds ?? 0) * (item.engagedSessions || 0),
      engagedWithDuration: acc.engagedWithDuration + (item.avgDurationSeconds !== null ? item.engagedSessions : 0),
    }),
    {
      tourViews: 0,
      starts: 0,
      engagedSessions: 0,
      completions: 0,
      abandons: 0,
      resourceInteractions: 0,
      completionPctSum: 0,
      durationSum: 0,
      engagedWithDuration: 0,
    },
  );

  const prevTotals = [...previous.grouped.keys()].reduce(
    (acc, key) => {
      const analysis = analyzeTour(
        previous.grouped.get(key) ?? [],
        previous.discovery.get(key),
        null,
      );
      return {
        tourViews: acc.tourViews + (previous.discovery.get(key)?.views ?? 0),
        starts: acc.starts + analysis.summary.starts,
        completions: acc.completions + analysis.summary.completions,
      };
    },
    { tourViews: 0, starts: 0, completions: 0 },
  );

  const funnelLabels: Array<{ key: TourFunnelStageDto['key']; label: string }> = [
    { key: 'discovered', label: 'Tour discovered' },
    { key: 'started', label: 'Tour started' },
    { key: 'first_step', label: 'First step viewed' },
    { key: 'progress_25', label: '25% progress' },
    { key: 'progress_50', label: '50% progress' },
    { key: 'progress_75', label: '75% progress' },
    { key: 'completed', label: 'Tour completed' },
  ];
  const funnel: TourFunnelStageDto[] = funnelLabels.map((stage, index) => {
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
  });

  return {
    range: range.range,
    totals: {
      tourViews: totals.tourViews,
      starts: totals.starts,
      engagedSessions: totals.engagedSessions,
      completions: totals.completions,
      abandons: totals.abandons,
      completionRate: rate(totals.completions, totals.engagedSessions),
      avgCompletionPercentage:
        totals.engagedSessions > 0
          ? round1(totals.completionPctSum / totals.engagedSessions)
          : null,
      avgDurationSeconds:
        totals.engagedWithDuration > 0
          ? round1(totals.durationSum / totals.engagedWithDuration)
          : null,
      resourceInteractions: totals.resourceInteractions,
    },
    previous: prevTotals,
    funnel,
    topTours: items.slice(0, 5),
  };
}

export async function getTourAnalyticsTimeline(
  deps: TourAnalyticsDeps,
  input: AnalyticsRangeQueryInput,
): Promise<TourAnalyticsTimelineDto> {
  const range = await resolveAnalyticsRange(deps, input);
  const rows = await deps.analytics.tourTimeline({
    from: range.from,
    to: range.to,
  });
  const byDate = new Map(rows.map((row) => [row.date, row]));
  const daily: TourAnalyticsTimelineDto['daily'] = [];
  const start = startOfUTCDay(range.from);
  const end = startOfUTCDay(range.to);
  for (let cursor = start.getTime(); cursor <= end.getTime(); cursor += DAY_MS) {
    const key = new Date(cursor).toISOString().slice(0, 10);
    const row = byDate.get(key);
    daily.push({
      date: key,
      tourPageViews: row?.tourPageViews ?? 0,
      starts: row?.starts ?? 0,
      completions: row?.completions ?? 0,
      abandons: row?.abandons ?? 0,
      stepViews: row?.stepViews ?? 0,
      resourceOpens: row?.resourceOpens ?? 0,
    });
  }
  return { range: range.range, daily };
}

export async function getTourAnalyticsPerformance(
  deps: TourAnalyticsDeps,
  input: TourPerformanceQueryInput,
): Promise<TourPerformanceDto> {
  const range = await resolveAnalyticsRange(deps, input);
  const [current, previous] = await Promise.all([
    loadAnalyses(deps, range, {
      ...(input.project ? { projectSlug: input.project } : {}),
    }),
    loadAnalyses(deps, {
      ...range,
      from: range.previous.from,
      to: range.previous.to,
    }, {
      ...(input.project ? { projectSlug: input.project } : {}),
    }),
  ]);

  const keys = new Set([...current.grouped.keys(), ...current.discovery.keys()]);
  const projectSlugs = [...keys].map((key) => splitTourKey(key).projectSlug);
  const metas = await loadTourMetas(deps, projectSlugs);

  const query = input.q?.toLowerCase();
  const items: TourPerformanceItemDto[] = [];
  for (const key of keys) {
    const { projectSlug, tourSlug } = splitTourKey(key);
    const meta = metas.get(projectSlug);
    const tour = meta?.tours.get(tourSlug) ?? null;
    if (query) {
      const haystack = [
        tourSlug,
        projectSlug,
        tour?.title ?? '',
        meta?.project?.title ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) continue;
    }
    const analysis = analyzeTour(
      current.grouped.get(key) ?? [],
      current.discovery.get(key),
      tour,
    );
    const prevAnalysis = analyzeTour(
      previous.grouped.get(key) ?? [],
      previous.discovery.get(key),
      null,
    );
    items.push(
      performanceItem(
        key,
        analysis,
        metas,
        pctChange(analysis.summary.starts, prevAnalysis.summary.starts),
      ),
    );
  }

  const sortKey = input.sort;
  const direction = input.dir === 'asc' ? 1 : -1;
  const sortValue = (item: TourPerformanceItemDto): number => {
    switch (sortKey) {
      case 'views': return item.views;
      case 'completions': return item.completions;
      case 'abandons': return item.abandons;
      case 'completionRate': return item.completionRate ?? -1;
      case 'avgDuration': return item.avgDurationSeconds ?? -1;
      case 'resourceOpens': return item.resourceOpens;
      case 'starts':
      default: return item.starts;
    }
  };
  items.sort((a, b) => {
    const diff = (sortValue(a) - sortValue(b)) * direction;
    if (diff !== 0) return diff;
    return b.starts - a.starts;
  });

  const total = items.length;
  const page = input.page;
  const limit = input.limit;
  const paged = items.slice((page - 1) * limit, page * limit);

  return { range: range.range, items: paged, total, page, limit };
}

export async function getTourAnalyticsDetail(
  deps: TourAnalyticsDeps,
  projectSlug: string,
  tourSlug: string,
  input: AnalyticsRangeQueryInput,
): Promise<TourAnalyticsDetailDto> {
  const project = await deps.projects.findBySlug(projectSlug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  const tour = await deps.tours.findBySlug(project.id, tourSlug);
  const range = await resolveAnalyticsRange(deps, input);
  const scope = { projectSlug: project.slug, tourSlug };

  const [sessionRows, resourceRows] = await Promise.all([
    deps.analytics.tourSessionEvents({ from: range.from, to: range.to }, scope),
    deps.analytics.tourResourceEngagement({ from: range.from, to: range.to }, scope),
  ]);
  const discoveryRows = await deps.analytics.tourDiscovery({
    from: range.from,
    to: range.to,
  });
  const discovery = discoveryRows.find(
    (row) => row.projectSlug === project.slug && row.tourSlug === tourSlug,
  );

  const analysis = analyzeTour(sessionRows, discovery, tour);
  const resources = new Map<
    string,
    { resourceType: string; totalEvents: number; uniqueSessions: number }
  >();
  for (const row of resourceRows) {
    const type = row.resourceType ?? 'unknown';
    const entry = resources.get(type) ?? {
      resourceType: type,
      totalEvents: 0,
      uniqueSessions: 0,
    };
    entry.totalEvents += row.totalEvents;
    entry.uniqueSessions += row.uniqueSessions;
    resources.set(type, entry);
  }

  const visible = visibleSteps(tour);
  return {
    range: range.range,
    tour: tour
      ? {
          slug: tour.slug,
          title: tour.title,
          status: tour.status,
          projectSlug: project.slug,
          projectTitle: project.title,
          stepCount: visible.length,
        }
      : null,
    summary: {
      projectSlug: project.slug,
      tourSlug,
      tourTitle: tour?.title ?? null,
      projectTitle: project.title,
      tourStatus: tour?.status ?? null,
      stepCount: visible.length,
      ...analysis.summary,
    },
    steps: analysis.steps,
    funnel: analysis.funnel,
    resources: [...resources.values()].sort(
      (a, b) => b.totalEvents - a.totalEvents,
    ),
  };
}

export async function getTourAnalyticsCompare(
  deps: TourAnalyticsDeps,
  input: TourCompareQueryInput,
): Promise<TourCompareDto> {
  const range = await resolveAnalyticsRange(deps, input);
  const refs = [...new Set(input.tours)];
  const parsed = refs.map((ref) => {
    const [projectSlug, tourSlug] = ref.split('/');
    return { projectSlug: projectSlug!, tourSlug: tourSlug! };
  });

  const [sessionRows, discoveryRows] = await Promise.all([
    deps.analytics.tourSessionEvents({ from: range.from, to: range.to }),
    deps.analytics.tourDiscovery({ from: range.from, to: range.to }),
  ]);
  const grouped = groupSessionRows(sessionRows);
  const discovery = groupDiscovery(discoveryRows);

  const projectSlugs = parsed.map((ref) => ref.projectSlug);
  const metas = await loadTourMetas(deps, projectSlugs);

  const items: TourCompareItemDto[] = parsed.map((ref) => {
    const key = tourKey(ref.projectSlug, ref.tourSlug);
    const meta = metas.get(ref.projectSlug);
    const tour = meta?.tours.get(ref.tourSlug) ?? null;
    const project = meta?.project ?? null;
    const analysis = analyzeTour(
      grouped.get(key) ?? [],
      discovery.get(key),
      tour,
    );
    const s = analysis.summary;
    return {
      projectSlug: ref.projectSlug,
      tourSlug: ref.tourSlug,
      tourTitle: tour?.title ?? null,
      projectTitle: project?.title ?? null,
      found: tour !== null && project !== null,
      views: s.views,
      starts: s.starts,
      engagedSessions: s.engagedSessions,
      completions: s.completions,
      abandons: s.abandons,
      restarts: s.restarts,
      completionRate: s.completionRate,
      avgCompletionPercentage: s.avgCompletionPercentage,
      avgDurationSeconds: s.avgDurationSeconds,
      resourceOpens: s.resourceOpens,
    };
  });

  return { range: range.range, items };
}

export async function getTourResourceEngagement(
  deps: TourAnalyticsDeps,
  input: AnalyticsRangeQueryInput,
): Promise<TourResourceEngagementDto> {
  const range = await resolveAnalyticsRange(deps, input);
  const rows = await deps.analytics.tourResourceEngagement(
    { from: range.from, to: range.to },
    input.project ? { projectSlug: input.project } : undefined,
  );

  const byTypeMap = new Map<
    string,
    { resourceType: string; totalEvents: number; uniqueSessions: number }
  >();
  for (const row of rows) {
    const type = row.resourceType ?? 'unknown';
    const entry = byTypeMap.get(type) ?? {
      resourceType: type,
      totalEvents: 0,
      uniqueSessions: 0,
    };
    entry.totalEvents += row.totalEvents;
    entry.uniqueSessions += row.uniqueSessions;
    byTypeMap.set(type, entry);
  }

  const projectSlugs = [...new Set(
    rows.map((row) => row.projectSlug).filter((v): v is string => !!v),
  )];
  const metas = await loadTourMetas(deps, projectSlugs);

  const byTour = rows
    .filter((row) => row.projectSlug && row.tourSlug)
    .slice(0, 100)
    .map((row) => ({
      projectSlug: row.projectSlug!,
      tourSlug: row.tourSlug!,
      tourTitle:
        metas.get(row.projectSlug!)?.tours.get(row.tourSlug!)?.title ?? null,
      resourceType: row.resourceType ?? 'unknown',
      totalEvents: row.totalEvents,
      uniqueSessions: row.uniqueSessions,
    }));

  return {
    range: range.range,
    byType: [...byTypeMap.values()].sort(
      (a, b) => b.totalEvents - a.totalEvents,
    ),
    byTour,
  };
}
