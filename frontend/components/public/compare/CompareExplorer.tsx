"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  GitCompareArrows,
  Link2,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { TrackProjectClick } from "@/components/analytics/TrackProjectClick";
import { trackEvent } from "@/lib/analytics";
import { trackSearchSubmission } from "@/lib/analytics/discovery";
import { fetchProjectComparison } from "@/lib/comparison-api-client";
import { fetchProjectOptions } from "@/lib/public-api-client";
import {
  COMPARE_MAX_PROJECTS,
  COMPARE_MIN_PROJECTS,
  addCompareSlug,
  buildCompareHref,
  parseCompareSlugsParam,
  readCompareSelection,
  removeCompareSlug,
  replaceCompareSlug,
  writeCompareSelection,
} from "@/lib/compare";
import {
  COMPARISON_CATEGORY_LABELS,
  COMPARISON_CATEGORY_ORDER,
  type ComparisonCell,
  type ComparisonField,
  type ComparisonProjectHeader,
  type ComparisonValueStatus,
  type ProjectComparison,
} from "@/types/comparison";
import type {
  PublicProjectSummary,
  ProjectApproach,
  ProjectCategory,
  ProjectComplexity,
  ProjectStatus,
} from "@/types/project";
import {
  approachLabel,
  complexityLabel,
} from "@/components/public/explore/labels";
import { projectCategoryLabel, projectStatusLabel } from "@/lib/project-display";

const PICKER_DEBOUNCE_MS = 300;
const MAX_CELL_ITEMS = 8;

const STATUS_LABELS: Record<ComparisonValueStatus, string> = {
  available: "",
  "not-documented": "Not documented",
  "not-applicable": "Not applicable",
  unavailable: "Unavailable",
};

/** Rows hidden in "differences only" mode: every cell documented/applicable AND equal. */
function isUniformField(field: ComparisonField, slugs: string[]): boolean {
  const cells = slugs.map((slug) => field.values[slug]);
  if (cells.some((entry) => !entry)) {
    return false;
  }
  const first = cells[0]!;
  if (first.status === "not-documented" || first.status === "unavailable") {
    return false;
  }
  return cells.every(
    (entry) =>
      entry !== undefined &&
      entry.status === first.status &&
      JSON.stringify(entry.value) === JSON.stringify(first.value),
  );
}

function formatCellValue(value: ComparisonCell["value"], key: string): string {
  if (value === null) return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.join(", ");
  if ((key === "published-at" || key === "updated-at") && value) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toISOString().slice(0, 10);
    }
  }
  return value;
}

function FieldValue({
  cell,
  fieldKey,
}: {
  cell: ComparisonCell | undefined;
  fieldKey: string;
}) {
  if (!cell || cell.status !== "available" || cell.value === null) {
    const status: ComparisonValueStatus = cell?.status ?? "not-documented";
    return (
      <span className="text-xs italic text-muted">
        {STATUS_LABELS[status]}
        <span className="sr-only"> ({status.replace("-", " ")})</span>
      </span>
    );
  }

  const value = cell.value;
  if (Array.isArray(value)) {
    const visible = value.slice(0, MAX_CELL_ITEMS);
    const hidden = value.length - visible.length;
    return (
      <span className="flex flex-wrap gap-1.5">
        {visible.map((item) => (
          <span
            key={item}
            className="rounded-full border border-border bg-raised px-2.5 py-0.5 text-xs text-foreground"
          >
            {item}
          </span>
        ))}
        {hidden > 0 ? (
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
            +{hidden}
          </span>
        ) : null}
      </span>
    );
  }

  if (fieldKey === "development-approach" && typeof value === "string") {
    return <span>{approachLabel(value as ProjectApproach)}</span>;
  }
  if (fieldKey === "complexity" && typeof value === "string") {
    return <span>{complexityLabel(value as ProjectComplexity)}</span>;
  }
  if (fieldKey === "category" && typeof value === "string") {
    return <span>{projectCategoryLabel(value as ProjectCategory)}</span>;
  }
  if (fieldKey === "status" && typeof value === "string") {
    return <span>{projectStatusLabel(value as ProjectStatus)}</span>;
  }
  return <span className="whitespace-pre-wrap">{formatCellValue(value, fieldKey)}</span>;
}

function ProjectHeaderCell({
  project,
  onRemove,
  onReplace,
  canRemove,
}: {
  project: ComparisonProjectHeader;
  onRemove: () => void;
  onReplace: () => void;
  canRemove: boolean;
}) {
  return (
    <th className="border-b border-border px-4 py-4 text-left align-top">
      <div
        className="h-1 w-16 rounded-full"
        style={{ backgroundColor: project.accentColor }}
        aria-hidden="true"
      />
      <Link
        href={project.href}
        onClick={() =>
          trackEvent({
            eventType: "comparison_project_opened",
            projectSlug: project.slug,
            metadata: { sourceComponent: "compare-header" },
          })
        }
        className="mt-3 inline-block font-display text-lg text-foreground transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
      >
        {project.title}
      </Link>
      <p className="mt-1 max-w-xs text-xs font-normal leading-5 text-muted">
        {project.tagline}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {project.technologies.slice(0, 4).map((tech) => (
          <span
            key={tech.name}
            className="rounded-full border border-border bg-raised px-2 py-0.5 text-[11px] text-muted"
          >
            {tech.name}
          </span>
        ))}
        {project.technologies.length > 4 ? (
          <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted">
            +{project.technologies.length - 4}
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onReplace}
          className="rounded-full border border-border px-3 py-1 text-[11px] text-muted transition-colors hover:border-accent hover:text-accent"
        >
          Replace
        </button>
        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Remove ${project.title} from comparison`}
          className="rounded-full border border-border p-1.5 text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </th>
  );
}

export function CompareExplorer() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // URL is the source of truth for the active comparison.
  const selection = useMemo(
    () => parseCompareSlugsParam(searchParams.get("projects")),
    [searchParams],
  );

  const [comparison, setComparison] = useState<{
    key: string;
    data: ProjectComparison;
  } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [diffOnly, setDiffOnly] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [options, setOptions] = useState<PublicProjectSummary[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [replacingSlug, setReplacingSlug] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [announced, setAnnounced] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewedKeysRef = useRef<Set<string>>(new Set());

  const selectionKey = selection.join(",");
  const data =
    comparison && comparison.key === selectionKey ? comparison.data : null;
  const failed = failedKey === selectionKey && selection.length >= COMPARE_MIN_PROJECTS;
  const loading = selection.length >= COMPARE_MIN_PROJECTS && !data && !failed;

  const navigate = useCallback(
    (next: string[], method: "push" | "replace" = "push") => {
      writeCompareSelection(next);
      const href = buildCompareHref(next, pathname);
      if (method === "push") {
        router.push(href, { scroll: false });
      } else {
        router.replace(href, { scroll: false });
      }
    },
    [pathname, router],
  );

  // Seed the URL from localStorage once when no projects param is present.
  useEffect(() => {
    if (searchParams.has("projects")) return;
    const stored = readCompareSelection();
    if (stored.length > 0) {
      navigate(stored, "replace");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch comparison data whenever the selection is comparable.
  useEffect(() => {
    if (selection.length < COMPARE_MIN_PROJECTS || data || failed) {
      return;
    }
    let cancelled = false;
    void fetchProjectComparison(selection).then((result) => {
      if (cancelled) return;
      if (result && result.projects.length > 0) {
        setComparison({ key: selectionKey, data: result });
      } else {
        setFailedKey(selectionKey);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selection, selectionKey, data, failed]);

  // Fire comparison_viewed once per distinct selection.
  useEffect(() => {
    if (!data || data.projects.length < COMPARE_MIN_PROJECTS) return;
    if (viewedKeysRef.current.has(selectionKey)) return;
    viewedKeysRef.current.add(selectionKey);
    trackEvent({
      eventType: "comparison_viewed",
      pagePath: "/compare",
      metadata: {
        projectCount: data.projects.length,
        comparisonCount: selection.length,
        sourceComponent: "compare-workspace",
      },
    });
  }, [data, selectionKey, selection.length]);

  // Project picker with debounce.
  const optionsCountRef = useRef(0);
  const lastPickerSearchRef = useRef<string | null>(null);
  useEffect(() => {
    optionsCountRef.current = options.length;
  }, [options.length]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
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
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [pickerQuery]);

  const announce = useCallback((message: string) => {
    setAnnounced(message);
  }, []);

  const applySelection = useCallback(
    (next: string[], eventSlug?: string, action?: "add" | "remove") => {
      navigate(next);
      if (eventSlug && action) {
        trackEvent({
          eventType: action === "add" ? "compare_add" : "compare_remove",
          projectSlug: eventSlug,
          metadata: { context: "compare", sourceComponent: "compare-workspace" },
        });
      }
    },
    [navigate],
  );

  const handleAdd = useCallback(
    (slug: string) => {
      if (replacingSlug) {
        const next = replaceCompareSlug(selection, replacingSlug, slug);
        if (next.changed) {
          applySelection(next.slugs);
          announce(`Replaced project in comparison.`);
        }
        setReplacingSlug(null);
        return;
      }
      const next = addCompareSlug(selection, slug);
      if (!next.changed) {
        announce(
          next.rejected === "full"
            ? `Comparison is full (max ${COMPARE_MAX_PROJECTS} projects).`
            : next.rejected === "duplicate"
              ? "That project is already in the comparison."
              : "Invalid project.",
        );
        return;
      }
      applySelection(next.slugs, slug, "add");
      announce(`Added project to comparison (${next.slugs.length}/${COMPARE_MAX_PROJECTS}).`);
    },
    [selection, replacingSlug, applySelection, announce],
  );

  const handleRemove = useCallback(
    (slug: string) => {
      const next = removeCompareSlug(selection, slug);
      if (next.changed) {
        applySelection(next.slugs, slug, "remove");
        announce(`Removed project from comparison (${next.slugs.length} selected).`);
      }
      if (replacingSlug === slug) setReplacingSlug(null);
    },
    [selection, replacingSlug, applySelection, announce],
  );

  const handleClear = useCallback(() => {
    for (const slug of selection) {
      trackEvent({
        eventType: "compare_remove",
        projectSlug: slug,
        metadata: { context: "compare", direction: "cleared" },
      });
    }
    navigate([]);
    setReplacingSlug(null);
    announce("Comparison cleared.");
  }, [selection, navigate, announce]);

  const handleShare = useCallback(async () => {
    const url = `${window.location.origin}${buildCompareHref(selection, pathname)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      trackEvent({
        eventType: "comparison_shared",
        pagePath: "/compare",
        metadata: {
          projectCount: selection.length,
          sourceComponent: "compare-workspace",
        },
      });
    } catch {
      window.prompt("Copy this comparison link", url);
    }
  }, [selection, pathname]);

  const toggleDiff = useCallback(() => {
    setDiffOnly((current) => {
      trackEvent({
        eventType: "comparison_filter_toggled",
        pagePath: "/compare",
        metadata: {
          differenceFilterEnabled: !current,
          projectCount: selection.length,
          sourceComponent: "compare-workspace",
        },
      });
      return !current;
    });
  }, [selection.length]);

  const compareFull = selection.length >= COMPARE_MAX_PROJECTS;
  const availableOptions = options.filter(
    (option) => !selection.includes(option.slug),
  );
  const suggestedOptions = availableOptions.slice(0, 8);

  const resolvedSlugs = useMemo(
    () => data?.projects.map((p) => p.slug) ?? selection,
    [data, selection],
  );
  const visibleFields = useMemo(() => {
    if (!data) return [];
    return data.fields.filter(
      (field) => !diffOnly || !isUniformField(field, resolvedSlugs),
    );
  }, [data, diffOnly, resolvedSlugs]);

  const fieldsByCategory = useMemo(() => {
    const map = new Map<string, ComparisonField[]>();
    for (const field of visibleFields) {
      const list = map.get(field.category) ?? [];
      list.push(field);
      map.set(field.category, list);
    }
    return map;
  }, [visibleFields]);

  const comparedCount = data?.projects.length ?? 0;
  const canCompare = comparedCount >= COMPARE_MIN_PROJECTS;

  return (
    <div className="space-y-8">
      <p className="sr-only" role="status" aria-live="polite">
        {announced}
      </p>

      {/* Selection controls */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted">
          Comparing {selection.length}/{COMPARE_MAX_PROJECTS} projects
          {selection.length === 1 ? " — add at least one more" : ""}
        </span>
        {selection.length > 0 ? (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        ) : null}
        {canCompare ? (
          <>
            <button
              type="button"
              onClick={toggleDiff}
              aria-pressed={diffOnly}
              className={`rounded-full border px-4 py-1.5 text-xs transition-colors ${
                diffOnly
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-muted hover:border-accent hover:text-accent"
              }`}
            >
              {diffOnly ? "Show all details" : "Show differences only"}
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 px-4 py-1.5 text-xs text-accent transition-colors hover:bg-accent/10"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? "Link copied" : "Copy comparison link"}
            </button>
          </>
        ) : null}
      </div>

      {/* Selected chips */}
      {selection.length > 0 ? (
        <ul className="flex flex-wrap items-center gap-2" aria-label="Selected projects">
          {selection.map((slug) => {
            const project =
              data?.projects.find((entry) => entry.slug === slug) ??
              options.find((entry) => entry.slug === slug);
            const missing = data ? data.missingSlugs.includes(slug) : false;
            return (
              <li
                key={slug}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs ${
                  missing
                    ? "border-dashed border-border text-muted"
                    : "border-border bg-surface text-foreground"
                }`}
              >
                {project?.title ?? slug}
                {missing ? <span className="text-muted">(not public)</span> : null}
                <button
                  type="button"
                  onClick={() => handleRemove(slug)}
                  aria-label={`Remove ${project?.title ?? slug}`}
                  className="text-muted transition-colors hover:text-accent"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {replacingSlug ? (
        <p className="rounded-xl border border-accent/40 bg-accent/5 px-4 py-2 text-sm text-accent">
          Pick a project to replace the current selection.
          <button
            type="button"
            onClick={() => setReplacingSlug(null)}
            className="ml-3 underline underline-offset-2"
          >
            Cancel
          </button>
        </p>
      ) : null}

      {/* Project picker */}
      <div className="rounded-2xl border border-border bg-surface/70 p-5">
        <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
          {replacingSlug ? "Replace project" : "Add projects"}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Compare {COMPARE_MIN_PROJECTS}–{COMPARE_MAX_PROJECTS} public projects side by side.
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
          {suggestedOptions.map((option) => {
            const disabled =
              !replacingSlug &&
              (compareFull || selection.includes(option.slug));
            return (
              <li
                key={option.id}
                className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-raised/60"
              >
                <span className="min-w-0">
                  <span className="block truncate text-foreground">{option.title}</span>
                  <span className="block truncate text-xs text-muted">{option.tagline}</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleAdd(option.slug)}
                  disabled={disabled}
                  className="shrink-0 rounded-full border border-border px-3 py-1 text-xs text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
                >
                  {replacingSlug ? "Replace" : "Add"}
                </button>
              </li>
            );
          })}
          {optionsLoading ? (
            <li className="px-2 py-1.5 text-xs text-muted">Searching…</li>
          ) : null}
          {!optionsLoading && suggestedOptions.length === 0 ? (
            <li className="px-2 py-1.5 text-xs text-muted">
              {compareFull && !replacingSlug
                ? "Comparison is full — remove a project first."
                : "No matching projects."}
            </li>
          ) : null}
        </ul>
      </div>

      {/* States */}
      {selection.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-10 text-center">
          <GitCompareArrows className="mx-auto h-8 w-8 text-muted" aria-hidden="true" />
          <p className="mt-4 font-display text-2xl text-foreground">
            Compare Project Universe projects
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Pick two to four projects to see their technologies, architecture,
            development approach, features and resources side by side.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/discover"
              className="inline-flex items-center gap-2 rounded-full border border-accent/50 px-5 py-2.5 text-sm text-accent transition-colors hover:bg-accent/10"
            >
              Discover projects
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
            >
              Browse all projects
            </Link>
          </div>
        </div>
      ) : selection.length === 1 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-10 text-center">
          <p className="font-display text-2xl text-foreground">
            One project selected
          </p>
          <p className="mt-2 text-sm text-muted">
            Add at least one more project above — or open a project and choose
            “Add to compare”.
          </p>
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
      ) : data ? (
        <>
          {data.missingSlugs.length > 0 ? (
            <p className="rounded-xl border border-border bg-surface/60 px-4 py-2 text-sm text-muted">
              {data.missingSlugs.length === 1
                ? "1 selected project is no longer public and was skipped."
                : `${data.missingSlugs.length} selected projects are no longer public and were skipped.`}
            </p>
          ) : null}

          {data.projects.length === 1 ? (
            <div className="space-y-4">
              <p className="text-sm text-muted">
                Only one of the selected projects is still public. Add another
                to compare.
              </p>
              <TrackProjectClick context="compare">
                <ComparisonProjectCard project={data.projects[0]!} />
              </TrackProjectClick>
            </div>
          ) : canCompare ? (
            <>
              {/* Shared technologies */}
              {data.sharedTechnologies.length > 0 ? (
                <section
                  aria-label="Shared technologies"
                  className="rounded-2xl border border-border bg-surface/70 p-5"
                >
                  <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
                    Shared technologies
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Used by more than one project in this comparison.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {data.sharedTechnologies.map((name) => (
                      <span
                        key={name}
                        className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs text-accent"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* Comparison table */}
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[760px] border-collapse">
                  <thead>
                    <tr className="bg-surface/80">
                      <th className="sticky left-0 z-10 w-44 border-b border-border bg-surface/95 px-4 py-4 text-left font-mono text-[11px] uppercase tracking-[0.18em] text-muted backdrop-blur-sm">
                        Field
                      </th>
                      {data.projects.map((project) => (
                        <ProjectHeaderCell
                          key={project.slug}
                          project={project}
                          canRemove
                          onRemove={() => handleRemove(project.slug)}
                          onReplace={() => {
                            setReplacingSlug(project.slug);
                            setPickerQuery("");
                          }}
                        />
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARISON_CATEGORY_ORDER.map((category) => {
                      const fields = fieldsByCategory.get(category) ?? [];
                      if (fields.length === 0) return null;
                      return (
                        <CategoryRows
                          key={category}
                          category={category}
                          fields={fields}
                          slugs={resolvedSlugs}
                        />
                      );
                    })}
                    {visibleFields.length === 0 ? (
                      <tr>
                        <td
                          colSpan={data.projects.length + 1}
                          className="border-b border-border px-4 py-8 text-center text-sm text-muted"
                        >
                          No documented differences — every compared value is
                          identical across these projects.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted">
                Scroll horizontally on smaller screens to see all project
                columns.
              </p>
            </>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function CategoryRows({
  category,
  fields,
  slugs,
}: {
  category: keyof typeof COMPARISON_CATEGORY_LABELS;
  fields: ComparisonField[];
  slugs: string[];
}) {
  return (
    <>
      <tr>
        <th
          colSpan={slugs.length + 1}
          className="border-b border-border bg-raised/50 px-4 py-2 text-left font-mono text-[11px] uppercase tracking-[0.2em] text-primary"
        >
          {COMPARISON_CATEGORY_LABELS[category]}
        </th>
      </tr>
      {fields.map((field) => (
        <tr key={field.key}>
          <th
            scope="row"
            className="sticky left-0 z-10 border-b border-border bg-surface/95 px-4 py-3 text-left align-top font-mono text-[11px] uppercase tracking-[0.16em] text-muted backdrop-blur-sm"
          >
            {field.label}
          </th>
          {slugs.map((slug) => (
            <td
              key={slug}
              className="border-b border-border px-4 py-3 align-top text-sm text-muted"
            >
              <FieldValue cell={field.values[slug]} fieldKey={field.key} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function ComparisonProjectCard({ project }: { project: ComparisonProjectHeader }) {
  return (
    <div className="rounded-2xl border border-border bg-surface/80 p-5">
      <div className="flex items-center gap-3">
        <span
          className="h-8 w-1.5 rounded-full"
          style={{ backgroundColor: project.accentColor }}
          aria-hidden="true"
        />
        <div>
          <Link
            href={project.href}
            className="font-display text-xl text-foreground transition-colors hover:text-accent"
          >
            {project.title}
          </Link>
          <p className="text-sm text-muted">{project.tagline}</p>
        </div>
      </div>
    </div>
  );
}
