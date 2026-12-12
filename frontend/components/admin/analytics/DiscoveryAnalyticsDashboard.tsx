"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  getDiscoveryAnalyticsBreakdown,
  getDiscoveryAnalyticsOverview,
  type DiscoveryAnalyticsBreakdown,
  type DiscoveryAnalyticsOverview,
} from "@/lib/admin/discovery";
import type { AnalyticsQuery, AnalyticsRange } from "@/lib/admin/analytics";
import {
  DataTable,
  DistributionBars,
  EmptyState,
  formatNumber,
  SectionCard,
  StatCard,
} from "./widgets";

const RANGE_OPTIONS: Array<{ value: AnalyticsRange; label: string }> = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "all", label: "All time" },
];

const selectClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent";

function ctr(value: number | null): string {
  return value === null ? "—" : `${value}%`;
}

export function DiscoveryAnalyticsDashboard() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [overview, setOverview] = useState<DiscoveryAnalyticsOverview | null>(null);
  const [breakdown, setBreakdown] = useState<DiscoveryAnalyticsBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const query = useMemo<AnalyticsQuery>(() => ({ range }), [range]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [o, b] = await Promise.all([
          getDiscoveryAnalyticsOverview(query),
          getDiscoveryAnalyticsBreakdown(query),
        ]);
        if (active) {
          setOverview(o);
          setBreakdown(b);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load discovery analytics.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [query, refreshKey]);

  const refresh = useCallback(() => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  }, []);

  const hasData =
    overview &&
    (overview.impressions > 0 ||
      overview.clicks > 0 ||
      overview.preferenceSaves > 0 ||
      overview.sectionViews > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground">Discovery analytics</h1>
          <p className="mt-1 text-sm text-muted">
            Recommendation impressions, clicks and preference engagement. Sessions are
            pseudonymous; impressions count meaningful visibility, not raw renders.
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
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      ) : null}

      {loading && !overview ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading discovery analytics">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-2xl border border-border bg-surface/50"
            />
          ))}
        </div>
      ) : null}

      {overview ? (
        <>
          <section aria-label="Recommendation overview" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Impressions" value={formatNumber(overview.impressions)} />
            <StatCard label="Clicks" value={formatNumber(overview.clicks)} />
            <StatCard label="Click-through rate" value={ctr(overview.clickThroughRate)} />
            <StatCard
              label="Impression sessions"
              value={formatNumber(overview.uniqueImpressionSessions)}
            />
            <StatCard label="Dismissals" value={formatNumber(overview.dismissals)} />
            <StatCard label="Section views" value={formatNumber(overview.sectionViews)} />
            <StatCard label="Preferences saved" value={formatNumber(overview.preferenceSaves)} />
            <StatCard
              label="Related resource clicks"
              value={formatNumber(overview.relatedResourceClicks)}
            />
          </section>

          {!hasData ? (
            <SectionCard title="No recommendation activity yet">
              <EmptyState message="Impressions and clicks will appear here once visitors interact with recommendations." />
            </SectionCard>
          ) : null}

          {breakdown ? (
            <>
              <div className="grid gap-6 lg:grid-cols-2">
                <SectionCard
                  title="Most recommended"
                  description="Resources by impression count, with clicks."
                >
                  <DataTable
                    head={["Resource", "Impressions", "Clicks", "Sessions"]}
                    rows={breakdown.topRecommended.map((item) => [
                      <code key="k" className="text-xs">{item.key}</code>,
                      formatNumber(item.impressions),
                      formatNumber(item.clicks),
                      formatNumber(item.sessions),
                    ])}
                  />
                </SectionCard>
                <SectionCard
                  title="Most clicked"
                  description="Resources by click count."
                >
                  <DataTable
                    head={["Resource", "Clicks", "Impressions", "Sessions"]}
                    rows={breakdown.topClicked.map((item) => [
                      <code key="k" className="text-xs">{item.key}</code>,
                      formatNumber(item.clicks),
                      formatNumber(item.impressions),
                      formatNumber(item.sessions),
                    ])}
                  />
                </SectionCard>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <SectionCard
                  title="Performance by content type"
                  description="Impressions vs clicks per recommended resource type."
                >
                  <DataTable
                    head={["Type", "Impressions", "Clicks", "Sessions"]}
                    rows={breakdown.byContentType.map((item) => [
                      item.key,
                      formatNumber(item.impressions),
                      formatNumber(item.clicks),
                      formatNumber(item.sessions),
                    ])}
                  />
                </SectionCard>
                <SectionCard
                  title="Section performance"
                  description="Discovery sections viewed."
                >
                  <DataTable
                    head={["Section", "Views", "Sessions"]}
                    rows={breakdown.bySection.map((item) => [
                      item.key,
                      formatNumber(item.views),
                      formatNumber(item.sessions),
                    ])}
                  />
                </SectionCard>
              </div>

              <SectionCard
                title="Top recommendation reasons"
                description="Which explanations appear on impressions most often."
              >
                <DistributionBars
                  items={breakdown.byReason.map((item) => ({
                    key: item.key,
                    value: item.impressions,
                  }))}
                />
              </SectionCard>
            </>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
