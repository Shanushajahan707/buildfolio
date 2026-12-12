"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AdminProject } from "@/types/admin";
import type { DocVisibility } from "@/types/documentation";
import type {
  LearningItemType,
  LearningPath,
  LearningPathItem,
  LearningPathReferenceIssue,
  LearningPathSection,
  LearningPathWrite,
} from "@/types/learning-path";
import type { TourAudience, TourDifficulty } from "@/types/tour";
import {
  archiveLearningPath,
  deleteLearningPath,
  duplicateLearningPath,
  getLearningPathById,
  publishLearningPath,
  unpublishLearningPath,
  updateLearningPath,
} from "@/lib/admin/learningPaths";
import { listAdminProjects } from "@/lib/admin/client";
import { ApiError } from "@/lib/admin/client";
import { useToast } from "@/components/admin/toast";
import {
  defaultResource,
  inputCls,
  labelCls,
  LEARNING_ITEM_TYPE_OPTIONS,
  newItemId,
  ResourcePicker,
} from "./ResourcePicker";

const DIFFICULTIES: { value: TourDifficulty; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const AUDIENCES: { value: TourAudience; label: string }[] = [
  { value: "general", label: "General" },
  { value: "developer", label: "Developer" },
  { value: "technical", label: "Technical" },
  { value: "recruiter", label: "Recruiter" },
  { value: "custom", label: "Custom" },
];

const VISIBILITIES: { value: DocVisibility; label: string }[] = [
  { value: "public", label: "Public (listed)" },
  { value: "unlisted", label: "Unlisted (direct link only)" },
  { value: "private", label: "Private (admin only)" },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function linesToList(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function listToLines(value: string[]): string {
  return value.join("\n");
}

function newSection(): LearningPathSection {
  return {
    id: newItemId("section"),
    title: "",
    order: 0,
    items: [],
  };
}

function newItem(type: LearningItemType = "custom-content"): LearningPathItem {
  return {
    id: newItemId("item"),
    title: "",
    type,
    order: 0,
    required: true,
    resource: defaultResource(type),
  };
}

function normalizeOrders(path: LearningPathWrite): LearningPathWrite {
  return {
    ...path,
    sections: path.sections.map((section, sIndex) => ({
      ...section,
      order: sIndex,
      items: section.items.map((item, iIndex) => ({
        ...item,
        order: iIndex,
      })),
    })),
  };
}

function LearningPathItemEditor({
  item,
  projects,
  onChange,
  onRemove,
}: {
  item: LearningPathItem;
  projects: AdminProject[];
  onChange: (item: LearningPathItem) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-border bg-background/60">
      <div className="flex items-center gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex-1 truncate text-left text-sm text-foreground"
        >
          <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-primary">
            {item.type}
          </span>
          {item.title || "Untitled item"}
          {!item.required ? (
            <span className="ml-2 rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
              Optional
            </span>
          ) : null}
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="text-xs text-muted transition-colors hover:text-red-300"
          aria-label="Remove item"
        >
          Remove
        </button>
      </div>
      {open ? (
        <div className="space-y-3 border-t border-border px-3 py-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Title</label>
              <input
                value={item.title}
                onChange={(event) =>
                  onChange({ ...item, title: event.target.value })
                }
                className={inputCls}
                aria-label="Item title"
              />
            </div>
            <div>
              <label className={labelCls}>Type</label>
              <select
                value={item.type}
                onChange={(event) => {
                  const type = event.target.value as LearningItemType;
                  onChange({
                    ...item,
                    type,
                    resource: defaultResource(type),
                  });
                }}
                className={inputCls}
                aria-label="Item type"
              >
                {LEARNING_ITEM_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Description (optional)</label>
            <textarea
              value={item.description ?? ""}
              onChange={(event) =>
                onChange({
                  ...item,
                  description: event.target.value || undefined,
                })
              }
              rows={2}
              className={inputCls}
              aria-label="Item description"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={item.required}
                onChange={(event) =>
                  onChange({ ...item, required: event.target.checked })
                }
              />
              Required
            </label>
            <div>
              <label className={labelCls}>Est. minutes</label>
              <input
                type="number"
                min={0}
                max={1440}
                value={item.estimatedDurationMinutes ?? ""}
                onChange={(event) =>
                  onChange({
                    ...item,
                    estimatedDurationMinutes:
                      event.target.value === ""
                        ? undefined
                        : Number(event.target.value),
                  })
                }
                className={inputCls}
                aria-label="Item estimated minutes"
              />
            </div>
            <div>
              <label className={labelCls}>Completion criteria (one per line)</label>
              <textarea
                value={listToLines(item.completionCriteria ?? [])}
                onChange={(event) =>
                  onChange({
                    ...item,
                    completionCriteria: linesToList(event.target.value),
                  })
                }
                rows={2}
                className={inputCls}
                aria-label="Item completion criteria"
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Instructions (optional)</label>
            <textarea
              value={item.instructions ?? ""}
              onChange={(event) =>
                onChange({
                  ...item,
                  instructions: event.target.value || undefined,
                })
              }
              rows={2}
              className={inputCls}
              aria-label="Item instructions"
            />
          </div>
          <ResourcePicker
            resource={item.resource}
            projects={projects}
            onChange={(resource) => onChange({ ...item, resource })}
          />
        </div>
      ) : null}
    </div>
  );
}

export function LearningPathEditor({ pathId }: { pathId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [path, setPath] = useState<LearningPath | null>(null);
  const [form, setForm] = useState<LearningPathWrite | null>(null);
  const [issues, setIssues] = useState<LearningPathReferenceIssue[]>([]);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [metaOpen, setMetaOpen] = useState(true);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [detail, projectList] = await Promise.all([
          getLearningPathById(pathId),
          listAdminProjects({ limit: 200 }),
        ]);
        if (!active) return;
        setPath(detail.learningPath);
        setIssues(detail.issues);
        setProjects(projectList);
        const { id: _id, createdAt: _c, updatedAt: _u, publishedAt: _p, ...rest } =
          detail.learningPath;
        void _id;
        void _c;
        void _u;
        void _p;
        setForm({
          slug: rest.slug,
          title: rest.title,
          ...(rest.subtitle ? { subtitle: rest.subtitle } : {}),
          ...(rest.description ? { description: rest.description } : {}),
          ...(rest.coverImage ? { coverImage: rest.coverImage } : {}),
          ...(rest.category ? { category: rest.category } : {}),
          difficulty: rest.difficulty,
          audience: rest.audience,
          ...(rest.audienceLabel ? { audienceLabel: rest.audienceLabel } : {}),
          ...(rest.estimatedDurationMinutes !== undefined
            ? { estimatedDurationMinutes: rest.estimatedDurationMinutes }
            : {}),
          visibility: rest.visibility,
          featured: rest.featured,
          order: rest.order,
          tags: rest.tags,
          prerequisites: rest.prerequisites,
          objectives: rest.objectives,
          outcomes: rest.outcomes,
          sections: rest.sections,
          ...(rest.seo ? { seo: { ...rest.seo } } : {}),
        });
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Failed to load learning path.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [pathId]);

  function patchForm(patch: Partial<LearningPathWrite>) {
    setForm((current) => (current ? { ...current, ...patch } : current));
  }

  function updateSection(index: number, next: LearningPathSection) {
    setForm((current) =>
      current
        ? {
            ...current,
            sections: current.sections.map((s, i) => (i === index ? next : s)),
          }
        : current,
    );
  }

  function moveSection(index: number, direction: -1 | 1) {
    setForm((current) => {
      if (!current) return current;
      const target = index + direction;
      if (target < 0 || target >= current.sections.length) return current;
      const sections = [...current.sections];
      [sections[index], sections[target]] = [
        sections[target]!,
        sections[index]!,
      ];
      return { ...current, sections };
    });
  }

  function updateItem(sectionIndex: number, itemIndex: number, next: LearningPathItem) {
    setForm((current) =>
      current
        ? {
            ...current,
            sections: current.sections.map((section, sIndex) =>
              sIndex === sectionIndex
                ? {
                    ...section,
                    items: section.items.map((item, iIndex) =>
                      iIndex === itemIndex ? next : item,
                    ),
                  }
                : section,
            ),
          }
        : current,
    );
  }

  function moveItem(sectionIndex: number, itemIndex: number, direction: -1 | 1) {
    setForm((current) => {
      if (!current) return current;
      const section = current.sections[sectionIndex];
      if (!section) return current;
      const target = itemIndex + direction;
      if (target < 0 || target >= section.items.length) return current;
      const items = [...section.items];
      [items[itemIndex], items[target]] = [items[target]!, items[itemIndex]!];
      return {
        ...current,
        sections: current.sections.map((s, i) =>
          i === sectionIndex ? { ...s, items } : s,
        ),
      };
    });
  }

  async function save(): Promise<LearningPath | null> {
    if (!form) return null;
    setSaving(true);
    setError(null);
    try {
      const result = await updateLearningPath(pathId, normalizeOrders(form));
      setPath(result.learningPath);
      setIssues(result.issues);
      toast.success("Learning path saved");
      return result.learningPath;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Save failed.";
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function runStatusAction(
    action: () => Promise<LearningPath>,
    successMessage: string,
  ) {
    setSaving(true);
    setError(null);
    try {
      const updated = await action();
      setPath(updated);
      toast.success(successMessage);
      const detail = await getLearningPathById(pathId);
      setIssues(detail.issues);
    } catch (err) {
      const apiError = err instanceof ApiError ? err : null;
      const message = apiError?.message ?? "Action failed.";
      setError(message);
      toast.error(message);
      if (apiError?.details && typeof apiError.details === "object") {
        const detailIssues = (apiError.details as { issues?: unknown })
          .issues;
        if (Array.isArray(detailIssues)) {
          setIssues(detailIssues as LearningPathReferenceIssue[]);
        }
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form || !path) {
    return (
      <p className="font-mono text-sm text-muted">
        {error ?? "Loading learning path…"}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/console/learning-paths"
            className="text-xs text-muted transition-colors hover:text-accent"
          >
            ← Learning paths
          </Link>
          <h1 className="mt-1 font-display text-3xl text-foreground">
            {path.title}
          </h1>
          <p className="mt-1 font-mono text-xs text-muted">
            /learning-paths/{path.slug} · {path.status} · {path.visibility}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {path.status === "published" ? (
            <>
              <Link
                href={`/learning-paths/${path.slug}`}
                target="_blank"
                className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-accent"
              >
                Preview
              </Link>
              <Link
                href={`/learning-paths/${path.slug}/learn`}
                target="_blank"
                className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-accent"
              >
                Preview player
              </Link>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void runStatusAction(
                    () => unpublishLearningPath(path.id),
                    "Learning path unpublished",
                  )
                }
                className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
              >
                Unpublish
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void runStatusAction(
                  () => publishLearningPath(path.id),
                  "Learning path published",
                )
              }
              className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5 disabled:opacity-50"
            >
              Publish
            </button>
          )}
          {path.status !== "archived" ? (
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void runStatusAction(
                  () => archiveLearningPath(path.id),
                  "Learning path archived",
                )
              }
              className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-amber-300/60 hover:text-amber-200 disabled:opacity-50"
            >
              Archive
            </button>
          ) : null}
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                const copy = await duplicateLearningPath(path.id);
                router.push(`/console/learning-paths/${copy.id}`);
              } catch (err) {
                const message =
                  err instanceof ApiError ? err.message : "Duplicate failed.";
                setError(message);
                toast.error(message);
                setSaving(false);
              }
            }}
            className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
          >
            Duplicate
          </button>
          {confirmDelete ? (
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await deleteLearningPath(path.id);
                  toast.success("Learning path deleted");
                  router.push("/console/learning-paths");
                } catch (err) {
                  const message =
                    err instanceof ApiError ? err.message : "Delete failed.";
                  setError(message);
                  toast.error(message);
                  setSaving(false);
                  setConfirmDelete(false);
                }
              }}
              className="rounded-full border border-red-400/50 px-4 py-2 text-sm text-red-200 transition-colors hover:bg-red-400/10 disabled:opacity-50"
            >
              Confirm delete
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmDelete(true)}
              className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-red-400/50 hover:text-red-200 disabled:opacity-50"
            >
              Delete
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => void save()}
            className="rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </p>
      ) : null}

      {issues.length > 0 ? (
        <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4">
          <p className="text-sm font-semibold text-amber-200">
            Unresolved resource references ({issues.length})
          </p>
          <p className="mt-1 text-xs text-amber-100/80">
            Publishing is blocked until every reference points at an existing,
            published, visible resource.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-100">
            {issues.map((issue, index) => (
              <li key={`${issue.itemId}-${index}`}>
                <span className="font-mono">
                  {issue.sectionTitle} → {issue.itemTitle}:
                </span>{" "}
                {issue.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="rounded-2xl border border-border bg-surface p-5">
        <button
          type="button"
          onClick={() => setMetaOpen((v) => !v)}
          aria-expanded={metaOpen}
          className="flex w-full items-center justify-between text-left"
        >
          <h2 className="font-display text-xl text-foreground">Metadata</h2>
          <span aria-hidden="true" className="text-muted">
            {metaOpen ? "▴" : "▾"}
          </span>
        </button>
        {metaOpen ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Title</label>
              <input
                value={form.title}
                onChange={(event) => patchForm({ title: event.target.value })}
                className={inputCls}
                aria-label="Path title"
              />
            </div>
            <div>
              <label className={labelCls}>Slug</label>
              <input
                value={form.slug}
                onChange={(event) =>
                  patchForm({ slug: slugify(event.target.value) })
                }
                className={`${inputCls} font-mono`}
                aria-label="Path slug"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Subtitle</label>
              <input
                value={form.subtitle ?? ""}
                onChange={(event) =>
                  patchForm({ subtitle: event.target.value || undefined })
                }
                className={inputCls}
                aria-label="Path subtitle"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Description</label>
              <textarea
                value={form.description ?? ""}
                onChange={(event) =>
                  patchForm({
                    description: event.target.value || undefined,
                  })
                }
                rows={3}
                className={inputCls}
                aria-label="Path description"
              />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <input
                value={form.category ?? ""}
                onChange={(event) =>
                  patchForm({ category: event.target.value || undefined })
                }
                className={inputCls}
                placeholder="e.g. Full-stack, Frontend"
                aria-label="Path category"
              />
            </div>
            <div>
              <label className={labelCls}>Estimated duration (minutes)</label>
              <input
                type="number"
                min={0}
                max={1440}
                value={form.estimatedDurationMinutes ?? ""}
                onChange={(event) =>
                  patchForm({
                    estimatedDurationMinutes:
                      event.target.value === ""
                        ? undefined
                        : Number(event.target.value),
                  })
                }
                className={inputCls}
                aria-label="Estimated duration"
              />
            </div>
            <div>
              <label className={labelCls}>Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(event) =>
                  patchForm({
                    difficulty: event.target.value as TourDifficulty,
                  })
                }
                className={inputCls}
                aria-label="Difficulty"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Audience</label>
              <select
                value={form.audience}
                onChange={(event) =>
                  patchForm({ audience: event.target.value as TourAudience })
                }
                className={inputCls}
                aria-label="Audience"
              >
                {AUDIENCES.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            {form.audience === "custom" ? (
              <div>
                <label className={labelCls}>Audience label</label>
                <input
                  value={form.audienceLabel ?? ""}
                  onChange={(event) =>
                    patchForm({
                      audienceLabel: event.target.value || undefined,
                    })
                  }
                  className={inputCls}
                  aria-label="Audience label"
                />
              </div>
            ) : null}
            <div>
              <label className={labelCls}>Visibility</label>
              <select
                value={form.visibility}
                onChange={(event) =>
                  patchForm({ visibility: event.target.value as DocVisibility })
                }
                className={inputCls}
                aria-label="Visibility"
              >
                {VISIBILITIES.map((v) => (
                  <option key={v.value} value={v.value}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(event) =>
                  patchForm({ featured: event.target.checked })
                }
              />
              Featured
            </label>
            <div className="sm:col-span-2">
              <label className={labelCls}>Tags (one per line)</label>
              <textarea
                value={listToLines(form.tags)}
                onChange={(event) =>
                  patchForm({ tags: linesToList(event.target.value) })
                }
                rows={2}
                className={inputCls}
                aria-label="Tags"
              />
            </div>
            <div>
              <label className={labelCls}>Prerequisites (one per line)</label>
              <textarea
                value={listToLines(form.prerequisites)}
                onChange={(event) =>
                  patchForm({
                    prerequisites: linesToList(event.target.value),
                  })
                }
                rows={3}
                className={inputCls}
                aria-label="Prerequisites"
              />
            </div>
            <div>
              <label className={labelCls}>Learning objectives (one per line)</label>
              <textarea
                value={listToLines(form.objectives)}
                onChange={(event) =>
                  patchForm({ objectives: linesToList(event.target.value) })
                }
                rows={3}
                className={inputCls}
                aria-label="Learning objectives"
              />
            </div>
            <div>
              <label className={labelCls}>Expected outcomes (one per line)</label>
              <textarea
                value={listToLines(form.outcomes)}
                onChange={(event) =>
                  patchForm({ outcomes: linesToList(event.target.value) })
                }
                rows={3}
                className={inputCls}
                aria-label="Expected outcomes"
              />
            </div>
            <div>
              <label className={labelCls}>SEO title (optional)</label>
              <input
                value={form.seo?.title ?? ""}
                onChange={(event) =>
                  patchForm({
                    seo: {
                      ...(form.seo ?? {}),
                      title: event.target.value || undefined,
                    },
                  })
                }
                className={inputCls}
                aria-label="SEO title"
              />
            </div>
            <div>
              <label className={labelCls}>SEO description (optional)</label>
              <input
                value={form.seo?.description ?? ""}
                onChange={(event) =>
                  patchForm({
                    seo: {
                      ...(form.seo ?? {}),
                      description: event.target.value || undefined,
                    },
                  })
                }
                className={inputCls}
                aria-label="SEO description"
              />
            </div>
          </div>
        ) : null}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl text-foreground">Sections</h2>
          <button
            type="button"
            onClick={() =>
              patchForm({ sections: [...form.sections, newSection()] })
            }
            className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            + Section
          </button>
        </div>

        {form.sections.map((section, sectionIndex) => (
          <div
            key={section.id}
            className="rounded-2xl border border-border bg-surface p-5"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-full border border-border font-mono text-xs text-muted">
                {sectionIndex + 1}
              </span>
              <input
                value={section.title}
                onChange={(event) =>
                  updateSection(sectionIndex, {
                    ...section,
                    title: event.target.value,
                  })
                }
                className={`${inputCls} max-w-md flex-1`}
                placeholder="Section title"
                aria-label={`Section ${sectionIndex + 1} title`}
              />
              <button
                type="button"
                onClick={() => moveSection(sectionIndex, -1)}
                disabled={sectionIndex === 0}
                aria-label="Move section up"
                className="rounded-lg border border-border px-2 py-1 text-xs text-muted hover:text-foreground disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => moveSection(sectionIndex, 1)}
                disabled={sectionIndex === form.sections.length - 1}
                aria-label="Move section down"
                className="rounded-lg border border-border px-2 py-1 text-xs text-muted hover:text-foreground disabled:opacity-30"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() =>
                  patchForm({
                    sections: form.sections.filter((_, i) => i !== sectionIndex),
                  })
                }
                className="text-xs text-muted transition-colors hover:text-red-300"
              >
                Remove section
              </button>
            </div>
            <input
              value={section.description ?? ""}
              onChange={(event) =>
                updateSection(sectionIndex, {
                  ...section,
                  description: event.target.value || undefined,
                })
              }
              className={`${inputCls} mt-2`}
              placeholder="Section description (optional)"
              aria-label={`Section ${sectionIndex + 1} description`}
            />

            <div className="mt-4 flex flex-col gap-2">
              {section.items.map((item, itemIndex) => (
                <div key={item.id} className="flex items-stretch gap-2">
                  <div className="flex flex-col justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(sectionIndex, itemIndex, -1)}
                      disabled={itemIndex === 0}
                      aria-label="Move item up"
                      className="rounded border border-border px-1.5 py-0.5 text-xs text-muted hover:text-foreground disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(sectionIndex, itemIndex, 1)}
                      disabled={itemIndex === section.items.length - 1}
                      aria-label="Move item down"
                      className="rounded border border-border px-1.5 py-0.5 text-xs text-muted hover:text-foreground disabled:opacity-30"
                    >
                      ↓
                    </button>
                  </div>
                  <div className="min-w-0 flex-1">
                    <LearningPathItemEditor
                      item={item}
                      projects={projects}
                      onChange={(next) =>
                        updateItem(sectionIndex, itemIndex, next)
                      }
                      onRemove={() =>
                        updateSection(sectionIndex, {
                          ...section,
                          items: section.items.filter((_, i) => i !== itemIndex),
                        })
                      }
                    />
                  </div>
                </div>
              ))}
              <div>
                <select
                  value=""
                  onChange={(event) => {
                    if (!event.target.value) return;
                    updateSection(sectionIndex, {
                      ...section,
                      items: [
                        ...section.items,
                        newItem(event.target.value as LearningItemType),
                      ],
                    });
                  }}
                  className={`${inputCls} max-w-xs`}
                  aria-label={`Add item to section ${sectionIndex + 1}`}
                >
                  <option value="">+ Add learning item…</option>
                  {LEARNING_ITEM_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
