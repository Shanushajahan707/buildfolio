"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  getLearningPathAnalyticsDetail,
  getLearningPathAnalyticsOverview,
  getLearningPathAnalyticsPerformance,
  type AnalyticsQuery,
  type AnalyticsRange,
  type LearningPathAnalyticsDetail,
  type LearningPathAnalyticsOverview,
  type LearningPathAnalyticsPerformance,
} from "@/lib/admin/learningPathAnalytics";
import {
  DataTable,
  EmptyState,
  formatDuration,
  formatNumber,
  SectionCard,
  StatCard,
} from "../widgets";

const RANGE_OPTIONS: Array<{ value: AnalyticsRange; label: string }> = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom" },
];

const SORT_OPTIONS = [
  { value: "starts", label: "Starts" },
  { value: "views", label: "Views" },
  { value: "completions", label: "Completions" },
  { value: "completionRate", label: "Completion rate" },
  { value: "avgDuration", label: "Avg. duration" },
  { value: "abandons", label: "Abandons" },
] as const;

type SortKey = (typeof SORT_OPTIONS)[number]["value"];

const selectClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent";

interface DashboardData {
  overview: LearningPathAnalyticsOverview;
  performance: LearningPathAnalyticsPerformance;
}

function pct(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(1)}%`;
}

function Funnel({ stages }: { stages: LearningPathAnalyticsOverview["funnel"] }) {
  if (stages.length === 0) {
    return <EmptyState message="No funnel data in this range." />;
  }
  const max = Math.max(...stages.map((stage) => stage.sessions), 1);
  const discovered = stages[0]?.sessions ?? 0;
  const completed = stages[stages.length - 1]?.sessions ?? 0;
  const overall =
    discovered > 0 ? Math.round((completed / discovered) * 1000) / 10 : null;
  return (
    <div>
      <ol className="space-y-2">
        {stages.map((stage, index) => {
          const width = Math.max(2, (stage.sessions / max) * 100);
          return (
            <li key={stage.key}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-foreground">{stage.label}</span>
                <span className="shrink-0 font-mono text-xs text-muted">
                  {formatNumber(stage.sessions)}
                  {stage.conversionFromPrevious !== null ? (
                    <span className="ml-2 text-muted/70">
                      {stage.conversionFromPrevious.toFixed(1)}% of prev
                    </span>
                  ) : null}
                </span>
              </div>
              <div
                className="mt-1 h-2 overflow-hidden rounded-full bg-background"
                role="presentation"
              >
                <div
                  className={`h-full rounded-full ${
                    index === stages.length - 1
                      ? "bg-emerald-400/80"
                      : "bg-accent/70"
                  }`}
                  style={{ width: `${width}%` }}
                />
              </div>
              {stage.dropOffFromPrevious !== null &&
              stage.dropOffFromPrevious > 0 ? (
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-rose-300/80">
                  −{stage.dropOffFromPrevious.toFixed(1)}% drop-off
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
      {overall !== null ? (
        <p className="mt-4 text-sm text-muted">
          Overall conversion from discovery to completion:{" "}
          <span className="font-medium text-foreground">{overall}%</span>
        </p>
      ) : null}
    </div>
  );
}

function PathDetailPanel({
  slug,
  query,
}: {
  slug: string;
  query: AnalyticsQuery;
}) {
  const [detail, setDetail] = useState<LearningPathAnalyticsDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getLearningPathAnalyticsDetail(slug, query)
      .then((result) => {
        if (active) {
          setDetail(result);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load detail.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [slug, query]);

  if (error) {
    return (
      <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
        {error}
      </p>
    );
  }
  if (!detail) {
    return (
      <div className="h-40 animate-pulse rounded-xl bg-raised/60" aria-hidden="true" />
    );
  }
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <SectionCard
        title="Sections"
        description="Per-section completion within this path."
      >
        {detail.sections.length === 0 ? (
          <EmptyState message="No section activity in this range." />
        ) : (
          <DataTable
            head={["Section", "Items", "Viewed", "Completed", "Rate"]}
            rows={detail.sections.map((section) => [
              <span key="t" className="font-medium">
                {section.title ?? section.sectionId}
                <span className="block font-mono text-xs text-muted">
                  pos {section.position ?? "—"}
                </span>
              </span>,
              formatNumber(section.itemCount),
              formatNumber(section.viewedSessions),
              formatNumber(section.completedSessions),
              pct(section.completionRate),
            ])}
          />
        )}
      </SectionCard>
      <SectionCard
        title="Learning items"
        description="Highest drop-off and completion items in this path."
      >
        {detail.items.length === 0 ? (
          <EmptyState message="No item activity in this range." />
        ) : (
          <DataTable
            head={["Item", "Type", "Viewed", "Completed", "Skipped", "Drop-off", "Rate"]}
            rows={detail.items.slice(0, 12).map((item) => [
              <span key="t" className="font-medium">
                {item.title ?? item.itemId}
                <span className="block font-mono text-xs text-muted">
                  pos {item.position ?? "—"}
                  {item.existsInPath ? "" : " · removed"}
                </span>
              </span>,
              item.type ?? "—",
              formatNumber(item.viewedSessions),
              formatNumber(item.completedSessions),
              formatNumber(item.skippedSessions),
              formatNumber(item.dropOffSessions),
              pct(item.completionRate),
            ])}
          />
        )}
      </SectionCard>
      <SectionCard
        title="Assessments"
        description="Knowledge-check submission outcomes."
      >
        {detail.assessments.length === 0 ? (
          <EmptyState message="No assessment submissions in this range." />
        ) : (
          <DataTable
            head={["Assessment", "Submissions", "Passed", "Failed", "Pass rate", "Avg score"]}
            rows={detail.assessments.map((assessment) => [
              <span key="t" className="font-medium">
                {assessment.title ?? assessment.itemId}
              </span>,
              formatNumber(assessment.submissions),
              formatNumber(assessment.passed),
              formatNumber(assessment.failed),
              pct(assessment.passRate),
              pct(assessment.avgScorePercent),
            ])}
          />
        )}
      </SectionCard>
    </div>
  );
}

export function LearningPathAnalyticsDashboard() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("starts");
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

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

  useEffect(() => {
    if (!customRangeValid) return;
    let active = true;
    const run = async () => {
      try {
        const [overview, performance] = await Promise.all([
          getLearningPathAnalyticsOverview(baseQuery),
          getLearningPathAnalyticsPerformance({
            ...baseQuery,
            q: debouncedSearch || undefined,
            sort,
            dir,
            page,
            limit: 20,
          }),
        ]);
        if (active) {
          setData({ overview, performance });
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load learning path analytics.",
          );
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

  const refresh = useCallback(() => {
    setPending(true);
    setRefreshKey((key) => key + 1);
  }, []);

  const totalPages = data
    ? Math.max(1, Math.ceil(data.performance.total / data.performance.limit))
    : 1;

  const sortValue = (value: string) => {
    const next = value as SortKey;
    setSort(next);
    setDir((current) => (sort === next ? (current === "asc" ? "desc" : "asc") : "desc"));
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground">
            Learning path analytics
          </h1>
          <p className="mt-1 text-sm text-muted">
            Engagement intelligence for curated learning paths. Metrics are
            aggregated from pseudonymous sessions — no personal data is
            collected.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading || pending}
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading || pending ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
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
          Search paths
          <input
            type="search"
            className={selectClass}
            placeholder="Path title or slug…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {data ? (
          <p className="ml-auto font-mono text-xs text-muted">
            {data.overview.range.from.slice(0, 10)} →{" "}
            {data.overview.range.to.slice(0, 10)} (UTC)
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
        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          aria-label="Loading learning path analytics"
        >
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-2xl border border-border bg-surface/50"
            />
          ))}
        </div>
      ) : null}

      {data ? (
        <>
          <section
            aria-label="Learning path overview"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <StatCard
              label="Path views"
              value={formatNumber(data.overview.totals.pathViews)}
              hint={`${formatNumber(data.overview.totals.uniqueViewers)} unique viewers`}
            />
            <StatCard
              label="Starts"
              value={formatNumber(data.overview.totals.starts)}
              hint={`${formatNumber(data.overview.totals.engagedSessions)} engaged sessions`}
            />
            <StatCard
              label="Completions"
              value={formatNumber(data.overview.totals.completions)}
            />
            <StatCard
              label="Abandoned"
              value={formatNumber(data.overview.totals.abandons)}
            />
            <StatCard
              label="Completion rate"
              value={pct(data.overview.totals.completionRate)}
            />
            <StatCard
              label="Avg. progress"
              value={pct(data.overview.totals.avgCompletionPercentage)}
            />
            <StatCard
              label="Avg. duration"
              value={formatDuration(
                data.overview.totals.avgDurationSeconds === null
                  ? null
                  : Math.round(data.overview.totals.avgDurationSeconds),
              )}
            />
            <StatCard
              label="Assessment pass rate"
              value={pct(data.overview.totals.assessmentPassRate)}
              hint={`${formatNumber(data.overview.totals.assessments)} submissions`}
            />
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Learning funnel"
              description="Unique sessions reaching each progress stage."
            >
              <Funnel stages={data.overview.funnel} />
            </SectionCard>
            <SectionCard
              title="Path performance"
              description="Per-path engagement for the selected range. Select a path for item-level detail."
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
                        {dir === "asc" && sort === option.value ? " ↑" : ""}
                        {dir === "desc" && sort === option.value ? " ↓" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              }
            >
              {data.performance.items.length === 0 ? (
                <EmptyState message="No learning path activity matches this range and search." />
              ) : (
                <>
                  <DataTable
                    head={[
                      "Path",
                      "Views",
                      "Starts",
                      "Completions",
                      "Abandons",
                      "Compl. rate",
                      "Avg. duration",
                      "Assessments",
                    ]}
                    rows={data.performance.items.map((item) => [
                      <button
                        key="t"
                        type="button"
                        onClick={() =>
                          setSelectedSlug((current) =>
                            current === item.slug ? null : item.slug,
                          )
                        }
                        className="text-left font-medium text-foreground transition-colors hover:text-accent"
                      >
                        {item.title ?? item.slug}
                        <span className="block font-mono text-xs text-muted">
                          /{item.slug}
                          {item.status ? ` · ${item.status}` : " · deleted"}
                          {item.visibility === "unlisted" ? " · unlisted" : ""}
                        </span>
                      </button>,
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
                      pct(item.assessmentPassRate),
                    ])}
                  />
                  {totalPages > 1 ? (
                    <div className="mt-4 flex items-center justify-between text-sm text-muted">
                      <span>
                        Page {data.performance.page} of {totalPages} ·{" "}
                        {formatNumber(data.performance.total)} paths
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="rounded-full border border-border px-3 py-1 text-xs transition-colors hover:border-accent disabled:opacity-40"
                        >
                          ← Prev
                        </button>
                        <button
                          type="button"
                          disabled={page >= totalPages}
                          onClick={() => setPage((p) => p + 1)}
                          className="rounded-full border border-border px-3 py-1 text-xs transition-colors hover:border-accent disabled:opacity-40"
                        >
                          Next →
                        </button>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </SectionCard>
          </div>

          {selectedSlug ? (
            <SectionCard
              title={`Path detail — ${selectedSlug}`}
              description="Section, item, and assessment breakdown for the selected range."
              action={
                <button
                  type="button"
                  onClick={() => setSelectedSlug(null)}
                  className="text-xs text-muted transition-colors hover:text-foreground"
                >
                  Close
                </button>
              }
            >
              <PathDetailPanel slug={selectedSlug} query={baseQuery} />
            </SectionCard>
          ) : null}

          <p className="text-xs text-muted">
            Metric definitions: views count{" "}
            <code>learning_path_viewed</code> events; starts count{" "}
            <code>learning_path_started</code>; completions count{" "}
            <code>learning_path_completed</code>; abandons count{" "}
            <code>learning_path_abandoned</code>; completion rate is
            completions ÷ engaged sessions; assessment pass rate is passed ÷
            submissions. All metrics are session-deduplicated.
          </p>
        </>
      ) : null}
    </div>
  );
}
