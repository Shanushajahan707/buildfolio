"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Link2, Search, X } from "lucide-react";
import { ProjectListItem } from "@/components/projects/ProjectListItem";
import { TrackProjectClick } from "@/components/analytics/TrackProjectClick";
import { trackProjectExternalLink } from "@/components/analytics/TrackedExternalLink";
import { trackEvent } from "@/lib/analytics";
import { trackSearchSubmission } from "@/lib/analytics/discovery";
import {
  fetchCompareProjects,
  fetchProjectOptions,
} from "@/lib/public-api-client";
import {
  COMPARE_MAX_PROJECTS,
  isValidProjectSlug,
  normalizeCompareSlugs,
  readCompareSelection,
  writeCompareSelection,
} from "@/lib/compare";
import { projectCategoryLabel, projectStatusLabel } from "@/lib/project-display";
import type { CompareProject, PublicProjectSummary } from "@/types/project";
import {
  approachLabel,
  complexityLabel,
} from "@/components/public/explore/labels";

const PICKER_DEBOUNCE_MS = 300;

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : date.toISOString().slice(0, 10);
}

function Cell({ children }: { children: React.ReactNode }) {
  return <td className="border-b border-border px-4 py-3 align-top text-sm text-muted">{children}</td>;
}

export function CompareExplorer() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const paramSlugs = useMemo(
    () =>
      normalizeCompareSlugs(
        (searchParams.get("projects") ?? "").split(","),
      ),
    [searchParams],
  );

  const [selection, setSelection] = useState<string[]>(paramSlugs);
  const [compareData, setCompareData] = useState<{
    key: string;
    items: CompareProject[];
  } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const [options, setOptions] = useState<PublicProjectSummary[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      if (paramSlugs.length === 0) {
        const stored = normalizeCompareSlugs(readCompareSelection());
        if (stored.length > 0) {
          setSelection(stored);
        }
      }
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    writeCompareSelection(selection);
    const query = selection.length > 0 ? `?projects=${selection.join(",")}` : "";
    router.replace(`${pathname}${query}`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection]);

  const selectionKey = selection.join(",");
  const projects =
    compareData && compareData.key === selectionKey ? compareData.items : null;
  const failed = failedKey === selectionKey && selection.length >= 2;
  const loading = selection.length >= 2 && !projects && !failed;

  useEffect(() => {
    if (selection.length < 2 || projects || failed) {
      return;
    }
    let cancelled = false;
    void fetchCompareProjects(selection).then((items) => {
      if (cancelled) {
        return;
      }
      if (items && items.length > 0) {
        setCompareData({ key: selectionKey, items });
      } else {
        setFailedKey(selectionKey);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selection, selectionKey, projects, failed]);

  const optionsCountRef = useRef(0);
  const lastPickerSearchRef = useRef<string | null>(null);

  useEffect(() => {
    optionsCountRef.current = options.length;
  }, [options.length]);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      setOptionsLoading(true);
      void fetchProjectOptions(pickerQuery).then((items) => {
        setOptions(items);
        setOptionsLoading(false);
      });
      const trimmed = pickerQuery.trim();
      if (trimmed && lastPickerSearchRef.current !== trimmed) {
        lastPickerSearchRef.current = trimmed;
        trackSearchSubmission({
          query: trimmed,
          resultCount: optionsCountRef.current,
          context: "compare-picker",
        });
      }
    }, PICKER_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [pickerQuery]);

  const addProject = useCallback(
    (slug: string) => {
      if (!isValidProjectSlug(slug)) return;
      trackEvent({
        eventType: "compare_add",
        projectSlug: slug,
        metadata: { context: "compare" },
      });
      setSelection((current) =>
        normalizeCompareSlugs([...current, slug]),
      );
    },
    [],
  );

  const removeProject = useCallback((slug: string) => {
    trackEvent({
      eventType: "compare_remove",
      projectSlug: slug,
      metadata: { context: "compare" },
    });
    setSelection((current) => current.filter((entry) => entry !== slug));
  }, []);

  const shareUrl = useCallback(async () => {
    const url = `${window.location.origin}${pathname}?projects=${selection.join(",")}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this comparison link", url);
    }
  }, [pathname, selection]);

  const availableOptions = options.filter(
    (option) => !selection.includes(option.slug),
  );
  const compareFull = selection.length >= COMPARE_MAX_PROJECTS;

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-border bg-surface/70 p-5">
        <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
          Add projects
        </h2>
        <p className="mt-1 text-sm text-muted">
          Compare up to {COMPARE_MAX_PROJECTS} public projects side by side.
        </p>
        <label className="mt-4 block">
          <span className="mb-2 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
            <Search className="h-4 w-4" aria-hidden="true" />
            Find a project
          </span>
          <input
            type="search"
            value={pickerQuery}
            onChange={(event) => setPickerQuery(event.target.value)}
            placeholder="Search by title, technology, category…"
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent"
          />
        </label>
        <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto">
          {availableOptions.slice(0, 12).map((option) => (
            <li
              key={option.id}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-raised/60"
            >
              <span className="min-w-0">
                <span className="block truncate text-foreground">
                  {option.title}
                </span>
                <span className="block truncate text-xs text-muted">
                  {option.tagline}
                </span>
              </span>
              <button
                type="button"
                onClick={() => addProject(option.slug)}
                disabled={compareFull}
                className="shrink-0 rounded-full border border-border px-3 py-1 text-xs text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
              >
                Add
              </button>
            </li>
          ))}
          {optionsLoading ? (
            <li className="px-2 py-1.5 text-xs text-muted">Searching…</li>
          ) : null}
          {!optionsLoading && availableOptions.length === 0 ? (
            <li className="px-2 py-1.5 text-xs text-muted">
              {selection.length >= COMPARE_MAX_PROJECTS
                ? "Comparison is full — remove a project first."
                : "No matching projects."}
            </li>
          ) : null}
        </ul>
      </div>

      {selection.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">
            Comparing {selection.length}/{COMPARE_MAX_PROJECTS}:
          </span>
          {selection.map((slug) => {
            const project = projects?.find((entry) => entry.slug === slug);
            return (
              <span
                key={slug}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-foreground"
              >
                {project?.title ?? slug}
                <button
                  type="button"
                  onClick={() => removeProject(slug)}
                  aria-label={`Remove ${project?.title ?? slug}`}
                  className="text-muted transition-colors hover:text-accent"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            );
          })}
          <button
            type="button"
            onClick={() => {
              for (const slug of selection) {
                trackEvent({
                  eventType: "compare_remove",
                  projectSlug: slug,
                  metadata: { context: "compare", direction: "cleared" },
                });
              }
              setSelection([]);
            }}
            className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            Clear
          </button>
          {selection.length >= 2 ? (
            <button
              type="button"
              onClick={() => void shareUrl()}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 px-4 py-1.5 text-xs text-accent transition-colors hover:bg-accent/10"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? "Link copied" : "Copy comparison link"}
            </button>
          ) : null}
        </div>
      ) : null}

      {selection.length < 2 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-10 text-center">
          <p className="font-display text-2xl text-foreground">
            Pick at least two projects
          </p>
          <p className="mt-2 text-sm text-muted">
            Search above or open a project and choose “Add to compare”.
          </p>
          <Link
            href="/explore"
            className="mt-5 inline-flex rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Browse projects
          </Link>
        </div>
      ) : loading ? (
        <div className="space-y-4" aria-hidden="true">
          {[0, 1].map((row) => (
            <div
              key={row}
              className="h-16 animate-pulse rounded-2xl border border-border bg-surface/60"
            />
          ))}
          <p className="sr-only" role="status">
            Loading comparison…
          </p>
        </div>
      ) : failed ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-10 text-center">
          <p className="font-display text-2xl text-foreground">
            Could not load the comparison.
          </p>
          <p className="mt-2 text-sm text-muted">
            Some projects may no longer be public — adjust your selection.
          </p>
        </div>
      ) : projects && projects.length >= 2 ? (
        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="bg-surface/80">
                <th className="w-40 border-b border-border px-4 py-4 text-left font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                  Field
                </th>
                {projects.map((project) => (
                  <th
                    key={project.id}
                    className="border-b border-border px-4 py-4 text-left align-top"
                  >
                    <Link
                      href={`/projects/${project.slug}`}
                      className="font-display text-lg text-foreground transition-colors hover:text-accent"
                    >
                      {project.title}
                    </Link>
                    <p className="mt-1 text-xs font-normal text-muted">
                      {project.tagline}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <CellRow label="Category">
                {projects.map((p) => (
                  <Cell key={p.id}>{projectCategoryLabel(p.category)}</Cell>
                ))}
              </CellRow>
              <CellRow label="Status">
                {projects.map((p) => (
                  <Cell key={p.id}>{projectStatusLabel(p.status)}</Cell>
                ))}
              </CellRow>
              <CellRow label="Technologies">
                {projects.map((p) => (
                  <Cell key={p.id}>
                    <span className="flex flex-wrap gap-1.5">
                      {p.technologies.length > 0
                        ? p.technologies.map((tech) => (
                            <span
                              key={tech.name}
                              className="rounded-full border border-border bg-raised px-2.5 py-0.5 text-xs"
                            >
                              {tech.name}
                            </span>
                          ))
                        : "—"}
                    </span>
                  </Cell>
                ))}
              </CellRow>
              <CellRow label="Approach">
                {projects.map((p) => (
                  <Cell key={p.id}>
                    {p.approach ? approachLabel(p.approach) : "—"}
                  </Cell>
                ))}
              </CellRow>
              <CellRow label="Complexity">
                {projects.map((p) => (
                  <Cell key={p.id}>
                    {p.complexity ? complexityLabel(p.complexity) : "—"}
                  </Cell>
                ))}
              </CellRow>
              <CellRow label="Published">
                {projects.map((p) => (
                  <Cell key={p.id}>{formatDate(p.publishedAt)}</Cell>
                ))}
              </CellRow>
              <CellRow label="Updated">
                {projects.map((p) => (
                  <Cell key={p.id}>{formatDate(p.updatedAt)}</Cell>
                ))}
              </CellRow>
              <CellRow label="Links">
                {projects.map((p) => (
                  <Cell key={p.id}>
                    {p.links.length > 0 ? (
                      <span className="flex flex-wrap gap-2">
                        {p.links.map((link) => (
                          <a
                            key={link.url}
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-accent hover:underline"
                            onClick={() =>
                              trackProjectExternalLink(p.slug, link.url, link.kind)
                            }
                          >
                            {link.label}
                          </a>
                        ))}
                      </span>
                    ) : (
                      "—"
                    )}
                  </Cell>
                ))}
              </CellRow>
              <CellRow label="Description">
                {projects.map((p) => (
                  <Cell key={p.id}>{p.shortDescription || "—"}</Cell>
                ))}
              </CellRow>
            </tbody>
          </table>
        </div>
      ) : projects && projects.length === 1 ? (
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Only one of the selected projects is still public. Add another to
            compare.
          </p>
          <TrackProjectClick context="compare">
            <ProjectListItem project={projects[0]} index={1} />
          </TrackProjectClick>
        </div>
      ) : null}
    </div>
  );
}

function CellRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <tr>
      <th
        scope="row"
        className="border-b border-border bg-surface/40 px-4 py-3 text-left align-top font-mono text-[11px] uppercase tracking-[0.16em] text-muted"
      >
        {label}
      </th>
      {children}
    </tr>
  );
}
