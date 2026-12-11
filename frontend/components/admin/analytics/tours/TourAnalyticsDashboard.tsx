"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  getTourAnalyticsCompare,
  getTourAnalyticsOverview,
  getTourAnalyticsPerformance,
  getTourAnalyticsTimeline,
  getTourResourceEngagement,
  type AnalyticsQuery,
  type AnalyticsRange,
  type TourAnalyticsOverview,
  type TourAnalyticsTimeline,
  type TourCompareResponse,
  type TourPerformanceItem,
  type TourPerformanceQuery,
  type TourPerformanceResponse,
  type TourResourceEngagement,
} from "@/lib/admin/tourAnalytics";
import {
  DataTable,
  DistributionBars,
  EmptyState,
  formatDuration,
  formatNumber,
  SectionCard,
  StatCard,
} from "../widgets";
import { TourFunnel } from "./funnel";

const RANGE_OPTIONS: Array<{ value: AnalyticsRange; label: string }> = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom" },
];

const SORT_OPTIONS: Array<{
  value: NonNullable<TourPerformanceQuery["sort"]>;
  label: string;
}> = [
  { value: "starts", label: "Starts" },
  { value: "views", label: "Views" },
  { value: "completions", label: "Completions" },
  { value: "completionRate", label: "Completion rate" },
  { value: "avgDuration", label: "Avg. duration" },
  { value: "abandons", label: "Abandons" },
  { value: "resourceOpens", label: "Resource opens" },
];

const selectClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent";
const MAX_COMPARE = 4;

interface DashboardData {
  overview: TourAnalyticsOverview;
  timeline: TourAnalyticsTimeline;
  performance: TourPerformanceResponse;
  resources: TourResourceEngagement;
}

function pct(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(1)}%`;
}

function trendLabel(item: TourPerformanceItem): { text: string; className: string } {
  if (item.trendPercent === null) {
    return { text: "—", className: "text-muted" };
  }
  const positive = item.trendPercent > 0;
  const negative = item.trendPercent < 0;
  return {
    text: `${positive ? "+" : ""}${item.trendPercent.toFixed(1)}%`,
    className: positive ? "text-emerald-400" : negative ? "text-rose-400" : "text-muted",
  };
}

function TourTimelineChart({
  points,
}: {
  points: TourAnalyticsTimeline["daily"];
}) {
  if (points.length === 0) {
    return <EmptyState message="No tour activity recorded in this range yet." />;
  }
  const max = Math.max(
    ...points.map((point) => Math.max(point.starts, point.completions)),
    1,
  );
  const width = 720;
  const height = 180;
  const groupWidth = width / points.length;
  const barWidth = Math.max(2, Math.floor(groupWidth / 3));

  return (
    <figure>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full"
        role="img"
        aria-label={`Daily tour starts and completions for ${points.length} days`}
        preserveAspectRatio="none"
      >
        {points.map((point, index) => {
          const x = index * groupWidth + groupWidth / 2;
          const startsHeight = Math.max(
            point.starts > 0 ? 2 : 0,
            (point.starts / max) * (height - 8),
          );
          const completionsHeight = Math.max(
            point.completions > 0 ? 2 : 0,
            (point.completions / max) * (height - 8),
          );
          return (
            <g key={point.date}>
              <rect
                x={x - barWidth - 1}
                y={height - startsHeight}
                width={barWidth}
                height={startsHeight}
                rx={1}
                className="fill-accent/70"
              >
                <title>{`${point.date}: ${formatNumber(point.starts)} starts, ${formatNumber(point.completions)} completions, ${formatNumber(point.abandons)} abandons, ${formatNumber(point.tourPageViews)} tour page views`}</title>
              </rect>
              <rect
                x={x + 1}
                y={height - completionsHeight}
                width={barWidth}
                height={completionsHeight}
                rx={1}
                className="fill-emerald-400/70"
              >
                <title>{`${point.date}: ${formatNumber(point.completions)} completions`}</title>
              </rect>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted">
        <span>{points[0]?.date.slice(5)}</span>
        <span className="flex items-center gap-4 normal-case">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm bg-accent/70" aria-hidden="true" />
            Starts
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm bg-emerald-400/70" aria-hidden="true" />
            Completions
          </span>
        </span>
        <span>{points[points.length - 1]?.date.slice(5)}</span>
      </figcaption>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-muted hover:text-foreground">
          View as table
        </summary>
        <div className="mt-2 max-h-48 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-1 pr-4 font-medium">Date</th>
                <th className="py-1 pr-4 font-medium">Page views</th>
                <th className="py-1 pr-4 font-medium">Starts</th>
                <th className="py-1 pr-4 font-medium">Completions</th>
                <th className="py-1 pr-4 font-medium">Abandons</th>
                <th className="py-1 font-medium">Resource opens</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.date} className="border-b border-border/50">
                  <td className="py-1 pr-4">{point.date}</td>
                  <td className="py-1 pr-4">{formatNumber(point.tourPageViews)}</td>
                  <td className="py-1 pr-4">{formatNumber(point.starts)}</td>
                  <td className="py-1 pr-4">{formatNumber(point.completions)}</td>
                  <td className="py-1 pr-4">{formatNumber(point.abandons)}</td>
                  <td className="py-1">{formatNumber(point.resourceOpens)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

export function TourAnalyticsDashboard() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState<NonNullable<TourPerformanceQuery["sort"]>>(
    "starts",
  );
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [compareRefs, setCompareRefs] = useState<string[]>([]);
  const [compareState, setCompareState] = useState<{
    key: string;
    data: TourCompareResponse | null;
    error: string | null;
  } | null>(null);

  const customRangeValid =
    range !== "custom" ||
    (customFrom !== "" && customTo !== "" && customFrom <= customTo);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const baseQuery = useMemo<AnalyticsQuery>(() => {
    const query: AnalyticsQuery = { range };
    if (range === "custom") {
      query.from = customFrom;
      query.to = customTo;
    }
    return query;
  }, [range, customFrom, customTo]);

  const compareKey = `${compareRefs.join("|")}::${JSON.stringify(baseQuery)}`;
  const compareCurrent =
    compareState && compareState.key === compareKey ? compareState : null;
  const compareLoading = compareRefs.length >= 2 && compareCurrent === null;
  const compareData = compareCurrent?.data ?? null;
  const compareError = compareCurrent?.error ?? null;

  useEffect(() => {
    if (!customRangeValid) return;
    let active = true;
    const run = async () => {
      try {
        const [overview, timeline, performance, resources] = await Promise.all([
          getTourAnalyticsOverview(baseQuery),
          getTourAnalyticsTimeline(baseQuery),
          getTourAnalyticsPerformance({
            ...baseQuery,
            q: debouncedSearch || undefined,
            sort,
            dir,
            page,
            limit: 20,
          }),
          getTourResourceEngagement(baseQuery),
        ]);
        if (active) {
          setData({ overview, timeline, performance, resources });
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load tour analytics.");
          setData(null);
        }
      } finally {
        if (active) {
          setLoading(false);
          setPending(false);
        }
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [baseQuery, customRangeValid, debouncedSearch, sort, dir, page, refreshKey]);

  useEffect(() => {
    if (compareRefs.length < 2) return;
    let active = true;
    getTourAnalyticsCompare(compareRefs, baseQuery)
      .then((result) => {
        if (active) {
          setCompareState({ key: compareKey, data: result, error: null });
        }
      })
      .catch((err) => {
        if (active) {
          setCompareState({
            key: compareKey,
            data: null,
            error: err instanceof Error ? err.message : "Comparison failed.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [compareRefs, baseQuery, compareKey]);

  const refresh = useCallback(() => {
    setPending(true);
    setRefreshKey((key) => key + 1);
  }, []);

  const toggleCompare = useCallback((ref: string) => {
    setCompareRefs((prev) => {
      if (prev.includes(ref)) return prev.filter((entry) => entry !== ref);
      if (prev.length >= MAX_COMPARE) return prev;
      return [...prev, ref];
    });
  }, []);

  const totalPages = data
    ? Math.max(1, Math.ceil(data.performance.total / data.performance.limit))
    : 1;

  const sortValue = (value: string) => {
    const next = value as NonNullable<TourPerformanceQuery["sort"]>;
    setSort(next);
    setDir((current) => (sort === next ? (current === "asc" ? "desc" : "asc") : "desc"));
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground">Tour analytics</h1>
          <p className="mt-1 text-sm text-muted">
            Engagement intelligence for guided project tours. Metrics are
            aggregated from pseudonymous sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading || pending}
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading || pending ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-surface/70 p-4">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Range
          <select
            className={selectClass}
            value={range}
            onChange={(event) => {
              setRange(event.target.value as AnalyticsRange);
              setPage(1);
            }}
          >
            {RANGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {range === "custom" ? (
          <>
            <label className="flex flex-col gap-1 text-xs text-muted">
              From
              <input
                type="date"
                className={selectClass}
                value={customFrom}
                onChange={(event) => {
                  setCustomFrom(event.target.value);
                  setPage(1);
                }}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted">
              To
              <input
                type="date"
                className={selectClass}
                value={customTo}
                onChange={(event) => {
                  setCustomTo(event.target.value);
                  setPage(1);
                }}
              />
            </label>
          </>
        ) : null}
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs text-muted sm:max-w-xs">
          Search tours
          <input
            type="search"
            className={selectClass}
            placeholder="Tour or project name…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {data ? (
          <p className="ml-auto font-mono text-xs text-muted">
            {data.overview.range.from.slice(0, 10)} → {data.overview.range.to.slice(0, 10)} (UTC)
          </p>
        ) : null}
      </div>

      {range === "custom" && !customRangeValid ? (
        <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          Choose both a start and end date for the custom range.
        </p>
      ) : null}
      {error ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      ) : null}

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading tour analytics">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-2xl border border-border bg-surface/50" />
          ))}
        </div>
      ) : null}

      {data ? (
        <>
          <section aria-label="Tour overview" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Tour page views" value={formatNumber(data.overview.totals.tourViews)} />
            <StatCard label="Tour starts" value={formatNumber(data.overview.totals.starts)} />
            <StatCard label="Completions" value={formatNumber(data.overview.totals.completions)} />
            <StatCard label="Abandoned" value={formatNumber(data.overview.totals.abandons)} />
            <StatCard
              label="Completion rate"
              value={pct(data.overview.totals.completionRate)}
              hint={`of ${formatNumber(data.overview.totals.engagedSessions)} engaged sessions`}
            />
            <StatCard
              label="Avg. completion"
              value={pct(data.overview.totals.avgCompletionPercentage)}
            />
            <StatCard
              label="Avg. tour duration"
              value={formatDuration(
                data.overview.totals.avgDurationSeconds === null
                  ? null
                  : Math.round(data.overview.totals.avgDurationSeconds),
              )}
            />
            <StatCard
              label="Resource interactions"
              value={formatNumber(data.overview.totals.resourceInteractions)}
            />
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Engagement over time"
              description="Daily tour starts vs completions."
            >
              <TourTimelineChart points={data.timeline.daily} />
            </SectionCard>
            <SectionCard
              title="Engagement funnel"
              description="Unique tour sessions reaching each stage."
            >
              <TourFunnel stages={data.overview.funnel} />
            </SectionCard>
          </div>

          <SectionCard
            title="Tour performance"
            description="Per-tour engagement for the selected range. Select up to 4 tours to compare."
            action={
              <label className="flex items-center gap-2 text-xs text-muted">
                Sort
                <select
                  className={selectClass}
                  value={sort}
                  onChange={(event) => sortValue(event.target.value)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            }
          >
            {data.performance.items.length === 0 ? (
              <EmptyState message="No tour activity matches this range and search." />
            ) : (
              <>
                <DataTable
                  head={[
                    "",
                    "Tour",
                    "Views",
                    "Starts",
                    "Completions",
                    "Abandons",
                    "Compl. rate",
                    "Avg. duration",
                    "Resources",
                    "Trend",
                  ]}
                  rows={data.performance.items.map((item) => {
                    const ref = `${item.projectSlug}/${item.tourSlug}`;
                    const trend = trendLabel(item);
                    const selected = compareRefs.includes(ref);
                    return [
                      <input
                        key="c"
                        type="checkbox"
                        aria-label={`Compare ${item.tourTitle ?? item.tourSlug}`}
                        checked={selected}
                        disabled={!selected && compareRefs.length >= MAX_COMPARE}
                        onChange={() => toggleCompare(ref)}
                        className="h-4 w-4 accent-accent"
                      />,
                      <span key="t" className="font-medium">
                        <Link
                          href={`/console/projects/${item.projectSlug}/tours/${item.tourSlug}/analytics`}
                          className="text-foreground transition-colors hover:text-accent"
                        >
                          {item.tourTitle ?? item.tourSlug}
                        </Link>
                        <span className="block font-mono text-xs text-muted">
                          {item.projectTitle ?? item.projectSlug} · /{item.tourSlug}
                          {item.tourStatus ? ` · ${item.tourStatus}` : " · deleted"}
                        </span>
                      </span>,
                      formatNumber(item.views),
                      formatNumber(item.starts),
                      formatNumber(item.completions),
                      formatNumber(item.abandons),
                      pct(item.completionRate),
                      formatDuration(
                        item.avgDurationSeconds === null
                          ? null
                          : Math.round(item.avgDurationSeconds),
                      ),
                      formatNumber(item.resourceOpens),
                      <span key="tr" className={`font-mono text-xs ${trend.className}`}>
                        {trend.text}
                      </span>,
                    ];
                  })}
                />
                <div className="mt-4 flex items-center justify-between text-sm text-muted">
                  <span>
                    {formatNumber(data.performance.total)} tours · page {data.performance.page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={data.performance.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-full border border-border px-3 py-1 text-xs text-foreground transition-colors hover:border-accent disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={data.performance.page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="rounded-full border border-border px-3 py-1 text-xs text-foreground transition-colors hover:border-accent disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </SectionCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Resource engagement by type"
              description="Tour resource opens grouped by target type."
            >
              <DistributionBars
                items={data.resources.byType.map((row) => ({
                  key: row.resourceType,
                  value: row.totalEvents,
                }))}
                labelFor={(key) => key.replace(/-/g, " ")}
              />
            </SectionCard>
            <SectionCard
              title="Resource engagement by tour"
              description="Top tour/resource combinations."
            >
              <DataTable
                head={["Tour", "Type", "Opens", "Sessions"]}
                rows={data.resources.byTour.slice(0, 15).map((row) => [
                  <span key="t" className="font-mono text-xs">
                    {row.tourTitle ?? row.tourSlug}
                    <span className="block text-muted">{row.projectSlug}</span>
                  </span>,
                  <span key="r" className="text-xs">{row.resourceType.replace(/-/g, " ")}</span>,
                  formatNumber(row.totalEvents),
                  formatNumber(row.uniqueSessions),
                ])}
              />
            </SectionCard>
          </div>

          {compareRefs.length > 0 ? (
            <SectionCard
              title="Tour comparison"
              description={`Comparing ${compareRefs.length} tour${compareRefs.length === 1 ? "" : "s"} over the same range. Sample sizes shown alongside rates.`}
              action={
                <button
                  type="button"
                  onClick={() => setCompareRefs([])}
                  className="text-xs text-muted transition-colors hover:text-foreground"
                >
                  Clear
                </button>
              }
            >
              {compareRefs.length < 2 ? (
                <p className="text-sm text-muted">
                  Select at least two tours in the performance table to compare.
                </p>
              ) : compareLoading ? (
                <p className="font-mono text-sm text-muted">Loading comparison…</p>
              ) : compareError ? (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                  {compareError}
                </p>
              ) : compareData ? (
                <DataTable
                  head={[
                    "Tour",
                    "Views",
                    "Starts",
                    "Sessions",
                    "Completions",
                    "Compl. rate",
                    "Avg. progress",
                    "Avg. duration",
                    "Abandons",
                    "Resources",
                  ]}
                  rows={compareData.items.map((item) => [
                    <span key="t" className="font-medium">
                      {item.found ? (
                        <Link
                          href={`/console/projects/${item.projectSlug}/tours/${item.tourSlug}/analytics`}
                          className="text-foreground transition-colors hover:text-accent"
                        >
                          {item.tourTitle ?? item.tourSlug}
                        </Link>
                      ) : (
                        (item.tourTitle ?? item.tourSlug)
                      )}
                      <span className="block font-mono text-xs text-muted">
                        {item.projectTitle ?? item.projectSlug}
                        {item.found ? "" : " · not found"}
                      </span>
                    </span>,
                    formatNumber(item.views),
                    formatNumber(item.starts),
                    formatNumber(item.engagedSessions),
                    formatNumber(item.completions),
                    <span key="r">
                      {pct(item.completionRate)}
                      <span className="block text-[10px] text-muted">
                        n={formatNumber(item.engagedSessions)}
                      </span>
                    </span>,
                    pct(item.avgCompletionPercentage),
                    formatDuration(
                      item.avgDurationSeconds === null
                        ? null
                        : Math.round(item.avgDurationSeconds),
                    ),
                    formatNumber(item.abandons),
                    formatNumber(item.resourceOpens),
                  ])}
                />
              ) : null}
            </SectionCard>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
