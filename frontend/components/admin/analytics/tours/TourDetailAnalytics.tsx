"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  getTourAnalyticsDetail,
  type AnalyticsQuery,
  type AnalyticsRange,
  type TourAnalyticsDetail,
  type TourStepAnalytics,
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

const selectClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent";

function pct(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(1)}%`;
}

function stepBadge(step: TourStepAnalytics): { label: string; className: string } | null {
  if (!step.existsInTour) {
    return { label: "Deleted step", className: "border-amber-400/40 text-amber-300" };
  }
  if (step.dropOffRate !== null && step.dropOffRate >= 25 && step.viewedSessions > 0) {
    return { label: "High drop-off", className: "border-rose-400/40 text-rose-300" };
  }
  if (step.avgDwellSeconds !== null && step.avgDwellSeconds >= 120) {
    return { label: "High engagement", className: "border-emerald-400/40 text-emerald-300" };
  }
  return null;
}

export function TourDetailAnalytics() {
  const params = useParams<{ slug: string; tourSlug: string }>();
  const projectSlug = typeof params.slug === "string" ? params.slug : "";
  const tourSlug = typeof params.tourSlug === "string" ? params.tourSlug : "";

  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [data, setData] = useState<TourAnalyticsDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const customRangeValid =
    range !== "custom" ||
    (customFrom !== "" && customTo !== "" && customFrom <= customTo);

  const query = (): AnalyticsQuery => {
    const q: AnalyticsQuery = { range };
    if (range === "custom") {
      q.from = customFrom;
      q.to = customTo;
    }
    return q;
  };

  useEffect(() => {
    if (!customRangeValid || !projectSlug || !tourSlug) return;
    let active = true;
    const run = async () => {
      try {
        const result = await getTourAnalyticsDetail(projectSlug, tourSlug, query());
        if (active) {
          setData(result);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectSlug, tourSlug, range, customFrom, customTo, customRangeValid, refreshKey]);

  const refresh = useCallback(() => {
    setPending(true);
    setRefreshKey((key) => key + 1);
  }, []);

  const summary = data?.summary;
  const hasActivity =
    summary !== undefined &&
    (summary.views > 0 ||
      summary.starts > 0 ||
      summary.engagedSessions > 0 ||
      summary.completions > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href={`/console/projects/${projectSlug}/tours`}
            className="text-sm text-muted transition-colors hover:text-accent"
          >
            ← Guided tours
          </Link>
          <h1 className="mt-2 font-display text-3xl text-foreground">
            {data?.tour?.title ?? tourSlug}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {data?.tour
              ? `${data.tour.projectTitle} · /${data.tour.projectSlug}/tours/${data.tour.slug} · ${data.tour.status}`
              : `${projectSlug} · tour analytics (tour record not found — showing historical data)`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex flex-col gap-1 text-xs text-muted">
            Range
            <select
              className={selectClass}
              value={range}
              onChange={(event) => setRange(event.target.value as AnalyticsRange)}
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
                  onChange={(event) => setCustomFrom(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-muted">
                To
                <input
                  type="date"
                  className={selectClass}
                  value={customTo}
                  onChange={(event) => setCustomTo(event.target.value)}
                />
              </label>
            </>
          ) : null}
          <button
            type="button"
            onClick={refresh}
            disabled={loading || pending}
            className="inline-flex items-center gap-2 self-end rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading || pending ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </button>
        </div>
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

      {data && summary ? (
        <>
          {!hasActivity ? (
            <EmptyState message="No analytics recorded for this tour in the selected range. Tour metrics appear after visitors interact with the tour." />
          ) : null}

          <section aria-label="Tour summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Tour page views" value={formatNumber(summary.views)} />
            <StatCard label="Starts" value={formatNumber(summary.starts)} />
            <StatCard label="Engaged sessions" value={formatNumber(summary.engagedSessions)} />
            <StatCard label="Completions" value={formatNumber(summary.completions)} />
            <StatCard label="Abandoned" value={formatNumber(summary.abandons)} />
            <StatCard label="Restarts" value={formatNumber(summary.restarts)} />
            <StatCard label="Completion rate" value={pct(summary.completionRate)} />
            <StatCard label="Avg. completion" value={pct(summary.avgCompletionPercentage)} />
            <StatCard
              label="Avg. duration"
              value={formatDuration(
                summary.avgDurationSeconds === null
                  ? null
                  : Math.round(summary.avgDurationSeconds),
              )}
            />
            <StatCard label="Resource opens" value={formatNumber(summary.resourceOpens)} />
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Engagement funnel"
              description="Unique sessions reaching each stage of this tour."
            >
              <TourFunnel stages={data.funnel} />
            </SectionCard>
            <SectionCard
              title="Resources opened"
              description="Links and previews opened from tour steps."
            >
              {data.resources.length === 0 ? (
                <EmptyState message="No resource interactions recorded." />
              ) : (
                <DistributionBars
                  items={data.resources.map((row) => ({
                    key: row.resourceType,
                    value: row.totalEvents,
                  }))}
                  labelFor={(key) => key.replace(/-/g, " ")}
                />
              )}
            </SectionCard>
          </div>

          <SectionCard
            title="Step analytics"
            description="Engagement per step, keyed by stable step ID so reordering does not corrupt history. Deleted steps remain visible."
          >
            {data.steps.length === 0 ? (
              <EmptyState message="No step-level events recorded in this range." />
            ) : (
              <DataTable
                head={[
                  "Step",
                  "Viewed",
                  "Completed",
                  "Skipped",
                  "Drop-off",
                  "Reach",
                  "Compl. rate",
                  "Drop-off rate",
                  "Avg. time",
                ]}
                rows={data.steps.map((step) => {
                  const badge = stepBadge(step);
                  return [
                    <span key="s" className="font-medium">
                      {step.position !== null ? `#${step.position + 1} ` : ""}
                      {step.title ?? (
                        <span className="font-mono text-xs text-amber-300">
                          {step.stepId}
                        </span>
                      )}
                      {badge ? (
                        <span
                          className={`ml-2 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      ) : null}
                      {step.optional ? (
                        <span className="ml-2 rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                          Optional
                        </span>
                      ) : null}
                    </span>,
                    formatNumber(step.viewedSessions),
                    formatNumber(step.completedSessions),
                    formatNumber(step.skippedSessions),
                    formatNumber(step.dropOffSessions),
                    pct(step.reachRate),
                    pct(step.completionRate),
                    pct(step.dropOffRate),
                    formatDuration(
                      step.avgDwellSeconds === null
                        ? null
                        : Math.round(step.avgDwellSeconds),
                    ),
                  ];
                })}
              />
            )}
          </SectionCard>
        </>
      ) : null}
    </div>
  );
}
