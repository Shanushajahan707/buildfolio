import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectStatus } from "@/lib/status-api";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import { AnalyticsSectionView } from "@/components/analytics/AnalyticsSectionView";
import {
  formatRelativeTime,
  formatResponseTime,
  formatUptime,
  HealthBadge,
  HEALTH_STATUS_META,
  RESOURCE_TYPE_LABELS,
} from "@/components/status/health";
import { UptimeChart } from "@/components/status/UptimeChart";
import type { PublicMonitoringResource } from "@/types/monitoring";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const status = await getProjectStatus(slug);
  if (!status) {
    return { title: "Status not found" };
  }
  const canonical = `${SITE_URL}/projects/${status.projectSlug}/status`;
  return {
    title: { absolute: `${status.projectTitle} status — ${SITE_NAME}` },
    description: `Live availability status for ${status.projectTitle}.`,
    alternates: { canonical },
    robots: { index: status.monitored, follow: true },
  };
}

export const instant = false;

function ResourceCard({ resource }: { resource: PublicMonitoringResource }) {
  const { day, week, month } = resource.availability;
  return (
    <AnalyticsSectionView
      eventType="monitoring_resource_viewed"
      metadata={{ section: "status", context: resource.type }}
    >
      <article className="rounded-2xl border border-border bg-surface/60 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-medium text-foreground">
              {resource.name}
            </h3>
            <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
              {RESOURCE_TYPE_LABELS[resource.type] ?? resource.type}
              {resource.group ? ` · ${resource.group}` : ""}
            </p>
          </div>
          <HealthBadge status={resource.status} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              Last checked
            </dt>
            <dd className="mt-1 text-foreground">
              {formatRelativeTime(resource.lastCheckedAt)}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              Response time
            </dt>
            <dd className="mt-1 text-foreground">
              {formatResponseTime(resource.lastResponseTimeMs)}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              24h uptime
            </dt>
            <dd className="mt-1 text-foreground">
              {formatUptime(day.uptimePercent, day.measuredDays, day.totalDays)}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              30d uptime
            </dt>
            <dd className="mt-1 text-foreground">
              {formatUptime(month.uptimePercent, month.measuredDays, month.totalDays)}
            </dd>
          </div>
        </dl>

        <div className="mt-4">
          <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            Last 30 days
          </p>
          <UptimeChart days={resource.history} />
        </div>

        <p className="mt-3 text-xs text-muted">
          {HEALTH_STATUS_META[resource.status].description}
          {week.uptimePercent !== null
            ? ` · 7-day uptime ${formatUptime(week.uptimePercent, week.measuredDays, week.totalDays)}`
            : ""}
        </p>
      </article>
    </AnalyticsSectionView>
  );
}

export async function ProjectStatus({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const status = await getProjectStatus(slug);
  if (!status) {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: status.projectTitle,
        item: `${SITE_URL}/projects/${status.projectSlug}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Status",
        item: `${SITE_URL}/projects/${status.projectSlug}/status`,
      },
    ],
  };

  return (
    <article className="mx-auto max-w-4xl px-5 pb-24 pt-32 sm:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Link
        href={`/projects/${status.projectSlug}`}
        className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-accent"
      >
        <span aria-hidden="true">←</span>
        {status.projectTitle}
      </Link>

      <AnalyticsSectionView
        eventType="monitoring_status_viewed"
        projectSlug={status.projectSlug}
      >
        <header className="mt-8">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            Status
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <h1 className="font-display text-4xl leading-[1.08] text-foreground sm:text-5xl">
              {status.projectTitle}
            </h1>
            <HealthBadge status={status.overallStatus} className="text-sm" />
          </div>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
            {HEALTH_STATUS_META[status.overallStatus].description} — measured by
            automated checks of this project&apos;s configured public services.
          </p>
          <p className="mt-3 font-mono text-xs text-muted">
            Updated {formatRelativeTime(status.generatedAt)}
          </p>
        </header>

        {!status.monitored || status.resources.length === 0 ? (
          <section className="mt-12 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
            <p className="text-lg text-foreground">No public status yet</p>
            <p className="mt-2 text-sm text-muted">
              This project does not currently publish monitored services.
            </p>
          </section>
        ) : (
          <>
            <section className="mt-10" aria-label="Monitored services">
              <ul className="space-y-4">
                {status.resources.map((resource) => (
                  <li key={resource.id}>
                    <ResourceCard resource={resource} />
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-12" aria-label="Incidents">
              <h2 className="font-display text-xl text-foreground">
                Incident history
              </h2>
              {status.incidents.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
                  No incidents recorded.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {status.incidents.map((incident) => (
                    <AnalyticsSectionView
                      key={incident.id}
                      eventType="monitoring_incident_viewed"
                      projectSlug={status.projectSlug}
                      metadata={{ section: "incidents" }}
                    >
                      <li className="rounded-xl border border-border bg-surface/50 px-4 py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-medium text-foreground">
                            {incident.title}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                            {incident.status} · {incident.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted">
                          {incident.publicDescription}
                        </p>
                        <p className="mt-1 font-mono text-[10px] text-muted">
                          Started {formatRelativeTime(incident.startedAt)}
                          {incident.resolvedAt
                            ? ` · Resolved ${formatRelativeTime(incident.resolvedAt)}`
                            : ""}
                        </p>
                      </li>
                    </AnalyticsSectionView>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </AnalyticsSectionView>
    </article>
  );
}

export default function ProjectStatusPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-5 pb-24 pt-32 sm:px-8" aria-hidden="true">
          <p className="sr-only" role="status">
            Loading status…
          </p>
          <div className="h-4 w-40 animate-pulse rounded bg-raised" />
          <div className="mt-10 h-12 w-2/3 animate-pulse rounded-2xl bg-raised" />
          <div className="mt-6 h-5 w-1/2 animate-pulse rounded bg-raised" />
        </div>
      }
    >
      <ProjectStatus params={params} />
    </Suspense>
  );
}
