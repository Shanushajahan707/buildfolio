"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, RefreshCw, Wrench } from "lucide-react";
import {
  downloadAnalyticsCsv,
  getAnalyticsDiscovery,
  getAnalyticsEngagement,
  getAnalyticsEvents,
  getAnalyticsOverview,
  getAnalyticsProjects,
  getAnalyticsTraffic,
  runAnalyticsMaintenance,
  type AnalyticsDiscovery,
  type AnalyticsEngagement,
  type AnalyticsEventList,
  type AnalyticsMaintenanceResult,
  type AnalyticsOverview,
  type AnalyticsProjects,
  type AnalyticsQuery,
  type AnalyticsRange,
  type AnalyticsTraffic,
} from "@/lib/admin/analytics";
import { listAdminProjects } from "@/lib/admin/client";
import { useToast } from "@/components/admin/toast";
import {
  DailyTrafficChart,
  DataTable,
  DistributionBars,
  EmptyState,
  formatDuration,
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
  { value: "custom", label: "Custom" },
];

const selectClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent";

interface DashboardData {
  overview: AnalyticsOverview;
  traffic: AnalyticsTraffic;
  projects: AnalyticsProjects;
  discovery: AnalyticsDiscovery;
  engagement: AnalyticsEngagement;
  events: AnalyticsEventList;
}

export function AnalyticsDashboard() {
  const toast = useToast();
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [projectSlug, setProjectSlug] = useState("");
  const [eventType, setEventType] = useState("");
  const [eventsPage, setEventsPage] = useState(1);
  const [projectOptions, setProjectOptions] = useState<Array<{ slug: string; title: string }>>([]);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [maintenanceBusy, setMaintenanceBusy] = useState(false);
  const [maintenanceResult, setMaintenanceResult] = useState<AnalyticsMaintenanceResult | null>(null);

  const customRangeValid =
    range !== "custom" || (customFrom !== "" && customTo !== "" && customFrom <= customTo);

  const baseQuery = useMemo<AnalyticsQuery>(() => {
    const query: AnalyticsQuery = { range };
    if (range === "custom") {
      query.from = customFrom;
      query.to = customTo;
    }
    if (projectSlug) query.project = projectSlug;
    return query;
  }, [range, customFrom, customTo, projectSlug]);

  useEffect(() => {
    if (!customRangeValid) {
      return;
    }
    let active = true;
    const run = async () => {
      try {
        const [overview, traffic, projects, discovery, engagement, events] =
          await Promise.all([
            getAnalyticsOverview(baseQuery),
            getAnalyticsTraffic(baseQuery),
            getAnalyticsProjects(baseQuery),
            getAnalyticsDiscovery(baseQuery),
            getAnalyticsEngagement(baseQuery),
            getAnalyticsEvents({
              ...baseQuery,
              page: eventsPage,
              limit: 20,
              ...(eventType ? { eventType } : {}),
            }),
          ]);
        if (active) {
          setData({ overview, traffic, projects, discovery, engagement, events });
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load analytics.");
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
  }, [baseQuery, customRangeValid, eventsPage, eventType, refreshKey]);

  const refresh = useCallback(() => {
    setPending(true);
    setRefreshKey((key) => key + 1);
  }, []);

  useEffect(() => {
    void listAdminProjects({ limit: 200 })
      .then((projects) =>
        setProjectOptions(
          projects.map((project) => ({ slug: project.slug, title: project.title })),
        ),
      )
      .catch(() => setProjectOptions([]));
  }, []);

  async function handleExport() {
    setExporting(true);
    try {
      await downloadAnalyticsCsv(baseQuery);
      toast.success("Analytics export downloaded.");
    } catch {
      toast.error("Export failed. Try again.");
    } finally {
      setExporting(false);
    }
  }

  async function handleMaintenance() {
    setMaintenanceBusy(true);
    try {
      const result = await runAnalyticsMaintenance();
      setMaintenanceResult(result);
      toast.success(
        `Aggregates refreshed (${result.documentsUpserted} docs), ${formatNumber(result.rawEventsPurged)} old events purged.`,
      );
      refresh();
    } catch {
      toast.error("Maintenance run failed.");
    } finally {
      setMaintenanceBusy(false);
    }
  }

  const eventTypeOptions = useMemo(() => {
    const types = new Set<string>();
    for (const entry of data?.overview.byEventType ?? []) types.add(entry.eventType);
    for (const item of data?.events.items ?? []) types.add(item.eventType);
    return [...types].sort();
  }, [data]);

  const totalEventPages = data
    ? Math.max(1, Math.ceil(data.events.total / data.events.limit))
    : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground">Analytics</h1>
          <p className="mt-1 text-sm text-muted">
            First-party visitor insights. Sessions are pseudonymous and raw events are
            retained for a limited period.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/console/analytics/discovery"
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Discovery analytics
          </Link>
          <Link
            href="/console/analytics/tours"
            className="inline-flex items-center gap-2 rounded-full border border-accent/50 px-4 py-2 text-sm text-accent transition-colors hover:bg-accent hover:text-background"
          >
            Tour analytics
          </Link>
          <button
            type="button"
            onClick={refresh}
            disabled={loading || pending}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading || pending ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting || loading}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {exporting ? "Exporting…" : "Export CSV"}
          </button>
          <button
            type="button"
            onClick={() => void handleMaintenance()}
            disabled={maintenanceBusy}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
            title="Rebuild daily aggregates and purge expired raw events"
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            {maintenanceBusy ? "Running…" : "Run maintenance"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-surface/70 p-4">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Range
          <select
            className={selectClass}
            value={range}
            onChange={(event) => {
              setRange(event.target.value as AnalyticsRange);
              setEventsPage(1);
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
                  setEventsPage(1);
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
                  setEventsPage(1);
                }}
              />
            </label>
          </>
        ) : null}
        <label className="flex flex-col gap-1 text-xs text-muted">
          Project
          <select
            className={selectClass}
            value={projectSlug}
            onChange={(event) => {
              setProjectSlug(event.target.value);
              setEventsPage(1);
            }}
          >
            <option value="">All projects</option>
            {projectOptions.map((project) => (
              <option key={project.slug} value={project.slug}>
                {project.title}
              </option>
            ))}
          </select>
        </label>
        {data ? (
          <p className="ml-auto font-mono text-xs text-muted">
            {data.overview.range.from.slice(0, 10)} → {data.overview.range.to.slice(0, 10)} (UTC)
            {data.overview.aggregatesThrough
              ? ` · aggregates through ${data.overview.aggregatesThrough}`
              : ""}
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading analytics">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-2xl border border-border bg-surface/50"
            />
          ))}
        </div>
      ) : null}

      {data ? (
        <>
          <section aria-label="Overview" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              label="Page views"
              value={formatNumber(data.overview.totals.pageViews.current)}
              delta={data.overview.totals.pageViews}
            />
            <StatCard
              label="Unique sessions"
              value={formatNumber(data.overview.totals.uniqueSessions.current)}
              delta={data.overview.totals.uniqueSessions}
            />
            <StatCard
              label="Project views"
              value={formatNumber(data.overview.totals.projectViews.current)}
              delta={data.overview.totals.projectViews}
            />
            <StatCard
              label="External link clicks"
              value={formatNumber(data.overview.totals.externalLinkClicks.current)}
              delta={data.overview.totals.externalLinkClicks}
            />
            <StatCard
              label="Compare interactions"
              value={formatNumber(data.overview.totals.compareInteractions.current)}
              delta={data.overview.totals.compareInteractions}
            />
            <StatCard
              label="Search submissions"
              value={formatNumber(data.overview.totals.searchSubmissions.current)}
              delta={data.overview.totals.searchSubmissions}
            />
          </section>

          <SectionCard
            title="Daily traffic"
            description="Page views per day across the selected range."
          >
            <DailyTrafficChart
              points={data.overview.daily.map((day) => ({
                label: day.date.slice(5),
                value: day.pageViews,
                secondary: day.uniqueSessions,
              }))}
            />
          </SectionCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard title="Traffic sources" description="Referrer domains by sessions.">
              <DistributionBars
                items={data.traffic.sources.map((source) => ({
                  key: source.domain,
                  value: source.sessions,
                }))}
              />
            </SectionCard>
            <SectionCard title="Devices" description="Sessions by device category.">
              <DistributionBars
                items={data.traffic.devices.map((device) => ({
                  key: device.category,
                  value: device.sessions,
                }))}
                labelFor={(key) => key.charAt(0).toUpperCase() + key.slice(1)}
              />
            </SectionCard>
            <SectionCard title="Browsers" description="Sessions by browser category.">
              <DistributionBars
                items={data.traffic.browsers.map((browser) => ({
                  key: browser.category,
                  value: browser.sessions,
                }))}
                labelFor={(key) => key.charAt(0).toUpperCase() + key.slice(1)}
              />
            </SectionCard>
            <SectionCard title="Top landing pages" description="Where sessions start.">
              <DistributionBars
                items={data.traffic.landingPages.map((page) => ({
                  key: page.path,
                  value: page.sessions,
                }))}
              />
            </SectionCard>
          </div>

          <SectionCard
            title="Session quality"
            description="Measured from pseudonymous first-party sessions."
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Sessions" value={formatNumber(data.traffic.sessions.total)} />
              <StatCard
                label="New sessions"
                value={formatNumber(data.traffic.sessions.newSessions)}
              />
              <StatCard
                label="Returning"
                value={formatNumber(data.traffic.sessions.returningSessions)}
              />
              <StatCard
                label="Avg. duration"
                value={formatDuration(data.traffic.sessions.avgDurationSeconds)}
              />
            </div>
          </SectionCard>

          <SectionCard
            title="Project performance"
            description="Views, sessions, and interactions per project. Sorted by views."
          >
            <DataTable
              head={[
                "Project",
                "Views",
                "Sessions",
                "Interactions",
                "GitHub",
                "Demo",
                "Compare +",
                "Story",
                "Related",
              ]}
              rows={data.projects.items.map((project) => [
                <span key="t" className="font-medium">
                  {project.projectTitle ?? project.projectSlug}
                  <span className="block font-mono text-xs text-muted">
                    {project.projectSlug}
                  </span>
                </span>,
                formatNumber(project.views),
                formatNumber(project.uniqueSessions),
                formatNumber(project.interactions),
                formatNumber(project.githubClicks),
                formatNumber(project.demoClicks),
                formatNumber(project.compareAdds),
                formatNumber(project.storyViews),
                formatNumber(project.relatedClicks),
              ])}
            />
          </SectionCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Search insights"
              description="Submitted queries, lowercased and capped."
            >
              <DataTable
                head={["Query", "Searches", "Zero-result", "Selections"]}
                rows={data.discovery.searches.terms.map((term) => [
                  <code key="q" className="text-xs">{term.query}</code>,
                  formatNumber(term.submissions),
                  formatNumber(term.zeroResultSubmissions),
                  formatNumber(term.selections),
                ])}
              />
            </SectionCard>
            <div className="space-y-6">
              <SectionCard title="Popular technologies" description="Filter selections.">
                <DistributionBars
                  items={data.discovery.technologies.filters.map((tech) => ({
                    key: tech.value,
                    value: tech.count,
                  }))}
                />
              </SectionCard>
              <SectionCard title="Popular categories" description="Category filter selections.">
                <DistributionBars
                  items={data.discovery.categories.map((category) => ({
                    key: category.value,
                    value: category.count,
                  }))}
                />
              </SectionCard>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard title="Most compared projects" description="Compare additions.">
              <DistributionBars
                items={data.discovery.comparedProjects.map((project) => ({
                  key: project.projectSlug,
                  value: project.adds,
                }))}
              />
            </SectionCard>
            <SectionCard title="External link engagement" description="Clicks on outbound links.">
              <DistributionBars
                items={[
                  { key: "GitHub", value: data.engagement.externalLinks.github },
                  { key: "Demo / live", value: data.engagement.externalLinks.demo },
                  { key: "External", value: data.engagement.externalLinks.external },
                  { key: "Contact", value: data.engagement.externalLinks.contact },
                  { key: "CV", value: data.engagement.externalLinks.cv },
                ]}
              />
            </SectionCard>
          </div>

          <SectionCard
            title="Engagement"
            description="In-page interactions measured via scroll visibility and clicks."
          >
            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-foreground">Related project clicks</h3>
                <div className="mt-3">
                  <DataTable
                    head={["Target", "Source", "Clicks"]}
                    rows={data.engagement.relatedProjectClicks.map((click) => [
                      <span key="t" className="font-mono text-xs">{click.targetSlug}</span>,
                      <span key="s" className="font-mono text-xs text-muted">
                        {click.sourceSlug ?? "—"}
                      </span>,
                      formatNumber(click.count),
                    ])}
                  />
                </div>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <StatCard
                    label="Story section views"
                    value={formatNumber(data.engagement.storySectionViews)}
                  />
                  <StatCard
                    label="Details opened"
                    value={formatNumber(data.engagement.projectDetailsOpened)}
                  />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-foreground">Card clicks by context</h3>
                  <div className="mt-3">
                    <DistributionBars
                      items={data.engagement.cardClicksByContext.map((entry) => ({
                        key: entry.context,
                        value: entry.count,
                      }))}
                    />
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Raw events"
            description="Recent events in the selected range. Session IDs are never exposed."
            action={
              <label className="flex items-center gap-2 text-xs text-muted">
                Event type
                <select
                  className={selectClass}
                  value={eventType}
                  onChange={(event) => {
                    setEventType(event.target.value);
                    setEventsPage(1);
                  }}
                >
                  <option value="">All types</option>
                  {eventTypeOptions.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
            }
          >
            <DataTable
              head={["Time (UTC)", "Event", "Project", "Path", "Device", "New session"]}
              rows={data.events.items.map((event) => [
                <span key="t" className="font-mono text-xs">
                  {event.createdAt.slice(0, 19).replace("T", " ")}
                </span>,
                <code key="e" className="text-xs">{event.eventType}</code>,
                <span key="p" className="font-mono text-xs">
                  {event.projectSlug ?? "—"}
                </span>,
                <span key="path" className="font-mono text-xs text-muted">
                  {event.pagePath}
                </span>,
                <span key="d" className="text-xs capitalize">
                  {event.deviceCategory}
                </span>,
                event.sessionIsNew ? "Yes" : "No",
              ])}
            />
            <div className="mt-4 flex items-center justify-between text-sm text-muted">
              <span>
                {formatNumber(data.events.total)} events · page {data.events.page} of{" "}
                {totalEventPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={eventsPage <= 1 || loading}
                  onClick={() => setEventsPage((page) => Math.max(1, page - 1))}
                  className="rounded-full border border-border px-3 py-1 text-xs transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={eventsPage >= totalEventPages || loading}
                  onClick={() => setEventsPage((page) => page + 1)}
                  className="rounded-full border border-border px-3 py-1 text-xs transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </SectionCard>

          {maintenanceResult ? (
            <p className="rounded-xl border border-border bg-surface/50 px-4 py-3 font-mono text-xs text-muted">
              Last maintenance {maintenanceResult.ranAt.slice(0, 19).replace("T", " ")} UTC —{" "}
              {maintenanceResult.daysAggregated.length} day(s) aggregated,{" "}
              {maintenanceResult.documentsUpserted} aggregate docs upserted,{" "}
              {maintenanceResult.rawEventsPurged} raw events purged (retention:{" "}
              {maintenanceResult.retentionDays}d).
            </p>
          ) : null}
        </>
      ) : null}

      {data &&
      data.overview.totals.pageViews.current === 0 &&
      data.traffic.sessions.total === 0 ? (
        <EmptyState message="No analytics data yet. Events will appear here once visitors browse the site." />
      ) : null}
    </div>
  );
}
