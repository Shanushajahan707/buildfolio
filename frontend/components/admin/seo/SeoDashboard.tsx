"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  InternalLinkReport,
  SeoInsights,
  SeoOverview,
  SeoProjectDetail,
  SeoProjectRow,
} from "@/types/admin";
import {
  getSeoInsights,
  getSeoInternalLinks,
  getSeoOverview,
  getSeoProject,
  listSeoProjects,
  runSeoAudit,
  type SeoListOptions,
} from "@/lib/admin/seo";
import { ApiError } from "@/lib/admin/client";
import { MetadataPreview } from "./MetadataPreview";
import { SeoIssueList } from "./SeoIssueList";
import { useToast } from "@/components/admin/toast";

type Tab = "audit" | "links" | "insights";

const SEVERITY_FILTERS: { value: SeoListOptions["severity"]; label: string }[] = [
  { value: undefined, label: "All issues" },
  { value: "critical", label: "Critical" },
  { value: "warning", label: "Warnings" },
  { value: "suggestion", label: "Suggestions" },
  { value: "none", label: "No issues" },
];

const SORTS: { value: NonNullable<SeoListOptions["sort"]>; label: string }[] = [
  { value: "score-desc", label: "Score: high → low" },
  { value: "score-asc", label: "Score: low → high" },
  { value: "issues", label: "Most issues" },
  { value: "title", label: "Title A–Z" },
];

function scoreTone(score: number): string {
  if (score >= 85) return "text-accent";
  if (score >= 65) return "text-amber-200";
  return "text-red-200";
}

function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{label}</p>
      <p className="mt-2 font-display text-3xl text-foreground">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

function ScoreBar({ score, label }: { score: number; label: string }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted">{label}</span>
        <span className={scoreTone(score)}>{score}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-raised">
        <div
          className={`h-full rounded-full ${score >= 85 ? "bg-accent" : score >= 65 ? "bg-amber-300" : "bg-red-400"}`}
          style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
        />
      </div>
    </div>
  );
}

export function SeoDashboard() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("audit");
  const [overview, setOverview] = useState<SeoOverview | null>(null);
  const [rows, setRows] = useState<SeoProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [severity, setSeverity] = useState<SeoListOptions["severity"]>(undefined);
  const [sort, setSort] = useState<NonNullable<SeoListOptions["sort"]>>("score-desc");
  const [detail, setDetail] = useState<SeoProjectDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [links, setLinks] = useState<InternalLinkReport[] | null>(null);
  const [insights, setInsights] = useState<SeoInsights | null>(null);
  const [running, setRunning] = useState(false);

  const loadAudit = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewResult, items] = await Promise.all([
        getSeoOverview(),
        listSeoProjects({ q: q || undefined, severity, sort }),
      ]);
      setOverview(overviewResult.overview);
      setRows(items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load SEO data.");
    } finally {
      setLoading(false);
    }
  }, [q, severity, sort]);

  useEffect(() => {
    const handle = setTimeout(() => void loadAudit(), 250);
    return () => clearTimeout(handle);
  }, [loadAudit]);

  useEffect(() => {
    if (tab !== "links" || links !== null) return;
    getSeoInternalLinks()
      .then((result) => setLinks(result.items))
      .catch(() => setLinks([]));
  }, [tab, links]);

  useEffect(() => {
    if (tab !== "insights" || insights !== null) return;
    getSeoInsights()
      .then(setInsights)
      .catch(() => setInsights({ available: false, range: { from: "", to: "" }, topProjects: [], topTechnologyPages: [], note: "" }));
  }, [tab, insights]);

  async function openDetail(slug: string) {
    setDetailLoading(true);
    setDetail(null);
    try {
      setDetail(await getSeoProject(slug));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to load SEO detail.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function rerunAudit() {
    setRunning(true);
    try {
      const result = await runSeoAudit();
      toast.success(`Audit refreshed — ${result.audited} projects (${result.eligible} public)`);
      await loadAudit();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Audit failed.");
    } finally {
      setRunning(false);
    }
  }

  const issueTotal = useMemo(
    () =>
      (overview?.criticalIssues ?? 0) +
      (overview?.warningIssues ?? 0) +
      (overview?.suggestionIssues ?? 0),
    [overview],
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground">SEO intelligence</h1>
          <p className="mt-1 text-sm text-muted">
            Audit metadata, content, and technical SEO across public projects.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void rerunAudit()}
          disabled={running}
          className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
        >
          {running ? "Auditing…" : "Re-run audit"}
        </button>
      </div>

      <div className="flex gap-1 rounded-full border border-border bg-surface p-1 w-fit" role="tablist">
        {(
          [
            ["audit", "Audit"],
            ["links", "Internal links"],
            ["insights", "Insights"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-full px-4 py-1.5 text-xs transition-colors ${
              tab === key ? "bg-accent text-background" : "text-muted hover:text-accent"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "audit" ? (
        <>
          {overview ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <StatCard label="Public projects" value={overview.totalProjects} />
              <StatCard
                label="Complete metadata"
                value={overview.projectsWithCompleteMetadata}
                hint={`${overview.projectsWithMissingMetadata} missing custom meta`}
              />
              <StatCard label="Critical issues" value={overview.criticalIssues} />
              <StatCard
                label="Warnings"
                value={overview.warningIssues}
                hint={`${overview.suggestionIssues} suggestions`}
              />
              <StatCard
                label="Avg SEO score"
                value={overview.averageScore}
                hint="Deterministic internal score — not a Google ranking metric"
              />
            </div>
          ) : null}

          {overview && overview.categoryAverages.length > 0 ? (
            <section className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
                Score breakdown
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {overview.categoryAverages.map((category) => (
                  <ScoreBar
                    key={category.category}
                    label={`${category.label} (${Math.round(category.weight * 100)}%)`}
                    score={category.score}
                  />
                ))}
              </div>
              <p className="mt-4 text-xs text-muted">
                {issueTotal} total findings across all audited projects.
              </p>
            </section>
          ) : null}

          <section className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Search projects…"
                className="w-full max-w-xs rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
                aria-label="Search projects"
              />
              <select
                value={severity ?? ""}
                onChange={(event) =>
                  setSeverity(
                    (event.target.value || undefined) as SeoListOptions["severity"],
                  )
                }
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-muted outline-none focus:border-accent"
                aria-label="Filter by severity"
              >
                {SEVERITY_FILTERS.map((filter) => (
                  <option key={filter.label} value={filter.value ?? ""}>
                    {filter.label}
                  </option>
                ))}
              </select>
              <select
                value={sort}
                onChange={(event) =>
                  setSort(event.target.value as NonNullable<SeoListOptions["sort"]>)
                }
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-muted outline-none focus:border-accent"
                aria-label="Sort projects"
              >
                {SORTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {loading ? (
              <p className="mt-6 font-mono text-sm text-muted" role="status">
                Auditing projects…
              </p>
            ) : error ? (
              <p role="alert" className="mt-6 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
                {error}
              </p>
            ) : rows.length === 0 ? (
              <p className="mt-6 text-sm text-muted">No projects match the current filters.</p>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                      <th className="py-2 pr-4">Project</th>
                      <th className="py-2 pr-4">SEO title</th>
                      <th className="py-2 pr-4">Description</th>
                      <th className="py-2 pr-4">Canonical</th>
                      <th className="py-2 pr-4">JSON-LD</th>
                      <th className="py-2 pr-4">Score</th>
                      <th className="py-2 pr-4">Issues</th>
                      <th className="py-2">Editor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr
                        key={row.slug}
                        className="cursor-pointer border-b border-border/60 transition-colors hover:bg-background/60"
                        onClick={() => void openDetail(row.slug)}
                      >
                        <td className="py-3 pr-4">
                          <p className="text-foreground">{row.title}</p>
                          <p className="font-mono text-xs text-muted">/{row.slug}</p>
                        </td>
                        <td className="max-w-[220px] truncate py-3 pr-4 text-muted" title={row.metaTitle}>
                          {row.metaTitle}
                          {!row.hasCustomMeta ? (
                            <span className="ml-1 font-mono text-[10px] text-muted/70">(auto)</span>
                          ) : null}
                        </td>
                        <td className="py-3 pr-4">
                          {row.metaDescription ? (
                            <span className="text-accent">✓</span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          {row.canonicalStatus === "custom" ? (
                            <span className="text-accent">custom</span>
                          ) : row.canonicalStatus === "invalid" ? (
                            <span className="text-red-300">invalid</span>
                          ) : (
                            <span className="text-muted">default</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          {row.structuredDataEnabled ? (
                            <span className="text-accent">on</span>
                          ) : (
                            <span className="text-amber-200">off</span>
                          )}
                        </td>
                        <td className={`py-3 pr-4 font-mono ${scoreTone(row.score)}`}>
                          {row.score}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs">
                          {row.critical > 0 ? <span className="text-red-300">{row.critical}c </span> : null}
                          {row.warning > 0 ? <span className="text-amber-200">{row.warning}w </span> : null}
                          {row.suggestion > 0 ? <span className="text-muted">{row.suggestion}s</span> : null}
                          {row.critical + row.warning + row.suggestion === 0 ? (
                            <span className="text-muted">clean</span>
                          ) : null}
                        </td>
                        <td className="py-3" onClick={(event) => event.stopPropagation()}>
                          <Link
                            href={`/console/projects/${row.slug}`}
                            className="text-xs text-muted transition-colors hover:text-accent"
                          >
                            Edit →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}

      {tab === "links" ? (
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-display text-xl text-foreground">Internal link suggestions</h2>
          <p className="mt-1 text-sm text-muted">
            Suggested project-to-project links based on shared technologies, categories, and
            similarity — the same signals that power “related projects” on the public site.
          </p>
          {links === null ? (
            <p className="mt-6 font-mono text-sm text-muted" role="status">
              Computing link graph…
            </p>
          ) : links.length === 0 ? (
            <p className="mt-6 text-sm text-muted">No public projects to analyze.</p>
          ) : (
            <div className="mt-5 flex flex-col gap-4">
              {links.map((report) => (
                <div
                  key={report.projectSlug}
                  className="rounded-xl border border-border bg-background p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/console/projects/${report.projectSlug}`}
                      className="font-mono text-sm text-accent hover:underline"
                    >
                      /{report.projectSlug}
                    </Link>
                    <span className="font-mono text-xs text-muted">
                      {report.incomingCount} incoming · {report.outgoing.length} suggested
                    </span>
                  </div>
                  {report.outgoing.length > 0 ? (
                    <ul className="mt-3 flex flex-col gap-2">
                      {report.outgoing.slice(0, 3).map((suggestion) => (
                        <li key={suggestion.targetSlug} className="text-sm">
                          <Link
                            href={`/console/projects/${suggestion.targetSlug}`}
                            className="text-foreground hover:text-accent"
                          >
                            {suggestion.targetTitle}
                          </Link>
                          <span className="ml-2 font-mono text-xs text-muted">
                            score {suggestion.score}
                          </span>
                          <p className="text-xs text-muted">{suggestion.reasons.join(" · ")}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-muted">No strong matches.</p>
                  )}
                  {report.incomingFrom.length > 0 ? (
                    <p className="mt-2 text-xs text-muted">
                      Linked from: {report.incomingFrom.slice(0, 6).join(", ")}
                      {report.incomingFrom.length > 6 ? "…" : ""}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {tab === "insights" ? (
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-display text-xl text-foreground">Traffic context</h2>
          {insights === null ? (
            <p className="mt-6 font-mono text-sm text-muted" role="status">
              Loading insights…
            </p>
          ) : !insights.available ? (
            <p className="mt-4 text-sm text-muted">
              First-party analytics are unavailable — the analytics repository could not be
              reached. Insights require Phase 14 analytics data.
            </p>
          ) : (
            <>
              <p className="mt-2 rounded-lg border border-border bg-background px-4 py-3 text-xs text-muted">
                {insights.note}
              </p>
              <div className="mt-5 grid gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
                    Most viewed projects (30d)
                  </h3>
                  {insights.topProjects.length === 0 ? (
                    <p className="mt-3 text-sm text-muted">No project views recorded yet.</p>
                  ) : (
                    <table className="mt-3 w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                          <th className="py-2 pr-3">Project</th>
                          <th className="py-2 pr-3">Views</th>
                          <th className="py-2">External clicks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {insights.topProjects.map((project) => (
                          <tr key={project.slug} className="border-b border-border/60">
                            <td className="py-2 pr-3">
                              <Link
                                href={`/console/projects/${project.slug}`}
                                className="text-foreground hover:text-accent"
                              >
                                {project.title ?? project.slug}
                              </Link>
                            </td>
                            <td className="py-2 pr-3 font-mono text-muted">{project.views}</td>
                            <td className="py-2 font-mono text-muted">{project.externalClicks}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <div>
                  <h3 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
                    Most visited technology pages (30d)
                  </h3>
                  {insights.topTechnologyPages.length === 0 ? (
                    <p className="mt-3 text-sm text-muted">No technology page visits recorded yet.</p>
                  ) : (
                    <ul className="mt-3 flex flex-col gap-2">
                      {insights.topTechnologyPages.map((tech) => (
                        <li key={tech.name} className="flex items-center justify-between text-sm">
                          <span className="text-foreground">{tech.name}</span>
                          <span className="font-mono text-xs text-muted">{tech.visits} visits</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      ) : null}

      {tab === "audit" ? (
        <aside
          className="rounded-2xl border border-border bg-surface p-5"
          aria-label="Project SEO detail"
        >
          <h2 className="font-display text-xl text-foreground">Project detail</h2>
          {detailLoading ? (
            <p className="mt-4 font-mono text-sm text-muted" role="status">
              Loading audit…
            </p>
          ) : !detail ? (
            <p className="mt-4 text-sm text-muted">
              Select a project row above to view its full audit, resolved metadata preview, and
              internal-link suggestions.
            </p>
          ) : (
            <div className="mt-4 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-foreground">{detail.project.title}</p>
                  <p className="font-mono text-xs text-muted">
                    /{detail.project.slug} · {detail.project.publication} · {detail.project.visibility}
                    {!detail.project.eligible ? " · not public" : ""}
                  </p>
                </div>
                <span className={`font-mono text-2xl ${scoreTone(detail.audit.score)}`}>
                  {detail.audit.score}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {detail.audit.categories.map((category) => (
                  <ScoreBar
                    key={category.category}
                    label={category.label}
                    score={category.score}
                  />
                ))}
              </div>

              <MetadataPreview
                title={detail.resolved.title}
                description={detail.resolved.description}
                canonical={detail.resolved.canonicalUrl}
                image={detail.resolved.openGraph.image}
              />

              <div>
                <h3 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
                  Issues ({detail.audit.issues.length})
                </h3>
                <div className="mt-3">
                  <SeoIssueList issues={detail.audit.issues} />
                </div>
              </div>

              <div>
                <h3 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
                  Internal links
                </h3>
                <p className="mt-2 text-sm text-muted">
                  {detail.internalLinks.incomingCount} projects relate to this one
                  {detail.internalLinks.incomingFrom.length > 0
                    ? ` (e.g. ${detail.internalLinks.incomingFrom.slice(0, 3).join(", ")})`
                    : ""}
                </p>
                {detail.internalLinks.outgoing.length > 0 ? (
                  <ul className="mt-2 flex flex-col gap-1 text-sm">
                    {detail.internalLinks.outgoing.map((suggestion) => (
                      <li key={suggestion.targetSlug}>
                        <Link
                          href={`/console/projects/${suggestion.targetSlug}`}
                          className="text-foreground hover:text-accent"
                        >
                          {suggestion.targetTitle}
                        </Link>
                        <span className="ml-2 font-mono text-xs text-muted">
                          {suggestion.reasons[0]}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="flex gap-3">
                <Link
                  href={`/console/projects/${detail.project.slug}`}
                  className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-background"
                >
                  Open SEO editor
                </Link>
                <Link
                  href={`/projects/${detail.project.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-border px-5 py-2 text-xs text-muted hover:text-accent"
                >
                  View public page ↗
                </Link>
              </div>
            </div>
          )}
        </aside>
      ) : null}
    </div>
  );
}
