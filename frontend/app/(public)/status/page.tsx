import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { getStatusOverview } from "@/lib/status-api";
import {
  formatRelativeTime,
  HealthBadge,
} from "@/components/status/health";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const overview = await getStatusOverview();
  const hasProjects = (overview?.projects.length ?? 0) > 0;
  return {
    title: { absolute: `System status — ${SITE_NAME}` },
    description:
      "Live availability status for public projects and services.",
    alternates: { canonical: `${SITE_URL}/status` },
    robots: { index: hasProjects, follow: true },
  };
}

export const instant = false;

export default async function StatusPage() {
  await connection();
  const overview = await getStatusOverview();
  const projects = overview?.projects ?? [];

  return (
    <main className="mx-auto max-w-4xl px-5 pb-24 pt-32 sm:px-8">
      <header>
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
          Status
        </p>
        <h1 className="mt-3 font-display text-4xl leading-[1.08] text-foreground sm:text-5xl">
          System status
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
          Live availability of public demos, APIs, and services across
          published projects. Status is measured by automated checks against
          configured endpoints only.
        </p>
        {overview ? (
          <p className="mt-3 font-mono text-xs text-muted">
            Updated {formatRelativeTime(overview.generatedAt)}
          </p>
        ) : null}
      </header>

      {projects.length === 0 ? (
        <section className="mt-12 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <p className="text-lg text-foreground">No monitored services yet</p>
          <p className="mt-2 text-sm text-muted">
            Projects appear here once public monitoring is enabled.
          </p>
        </section>
      ) : (
        <ul className="mt-10 space-y-3">
          {projects.map((project) => (
            <li key={project.slug}>
              <Link
                href={`/projects/${project.slug}/status`}
                className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface/60 px-5 py-4 transition-colors hover:border-accent"
              >
                <div className="min-w-0">
                  <span className="block truncate text-base font-medium text-foreground transition-colors group-hover:text-accent">
                    {project.title}
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] text-muted">
                    Last checked {formatRelativeTime(project.lastCheckedAt)}
                  </span>
                </div>
                <HealthBadge status={project.overallStatus} />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-10 text-xs leading-5 text-muted">
        Status reflects automated checks of explicitly configured public
        endpoints. &ldquo;Degraded&rdquo; means a service responds but is slower than its
        threshold or returns an unexpected response. Historical uptime is
        measured, not estimated — periods without checks are excluded.
      </p>
    </main>
  );
}
