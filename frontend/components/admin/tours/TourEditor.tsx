"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  DocVisibility,
  ProjectDocumentation,
} from "@/types/documentation";
import type { ArchitectureProfile } from "@/types/architecture";
import type { AdminProject } from "@/types/admin";
import type {
  ProjectTour,
  ProjectTourWrite,
  TourAudience,
  TourDifficulty,
  TourReferenceIssue,
  TourStep,
} from "@/types/tour";
import {
  archiveProjectTour,
  createProjectTour,
  deleteProjectTour,
  getProjectTour,
  publishProjectTour,
  unpublishProjectTour,
  updateProjectTour,
} from "@/lib/admin/tours";
import { ApiError } from "@/lib/admin/client";
import { useToast } from "@/components/admin/toast";
import { TourStepEditor } from "./TourStepEditor";
import type { TourTargetResources } from "./tour-targets";

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent";
const labelCls =
  "mb-1 block font-mono text-[10px] uppercase tracking-[0.18em] text-muted";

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
const VISIBILITIES: DocVisibility[] = ["public", "unlisted", "private"];

let stepCounter = 0;
function newStepId(): string {
  stepCounter += 1;
  return `step-${Date.now().toString(36)}-${stepCounter}`;
}

function blankStep(order: number): TourStep {
  return {
    id: newStepId(),
    title: "",
    order,
    content: [],
    target: { type: "custom-content" },
    completionMode: "manual",
    optional: false,
    visibility: "public",
  };
}

function tourToWrite(tour: {
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  coverImage?: ProjectTour["coverImage"];
  estimatedDurationMinutes?: number;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string;
  visibility: DocVisibility;
  featured: boolean;
  order: number;
  steps: TourStep[];
}): ProjectTourWrite {
  return {
    slug: tour.slug,
    title: tour.title,
    ...(tour.subtitle ? { subtitle: tour.subtitle } : {}),
    ...(tour.description ? { description: tour.description } : {}),
    ...(tour.coverImage ? { coverImage: tour.coverImage } : {}),
    ...(tour.estimatedDurationMinutes !== undefined
      ? { estimatedDurationMinutes: tour.estimatedDurationMinutes }
      : {}),
    difficulty: tour.difficulty,
    audience: tour.audience,
    ...(tour.audienceLabel ? { audienceLabel: tour.audienceLabel } : {}),
    visibility: tour.visibility,
    featured: tour.featured,
    order: tour.order,
    steps: tour.steps.map((step, index) => ({ ...step, order: index })),
  };
}

export function TourEditor({
  slug,
  project,
  documentation,
  architecture,
  tour,
  onSaved,
  onClose,
}: {
  slug: string;
  project: AdminProject;
  documentation: ProjectDocumentation | null;
  architecture: ArchitectureProfile | null;
  tour: ProjectTour | null;
  onSaved: (tour: ProjectTour) => void;
  onClose: () => void;
}) {
  const toast = useToast();
  const resources = useMemo<TourTargetResources>(
    () => ({ project, documentation, architecture }),
    [project, documentation, architecture],
  );

  const [form, setForm] = useState(() => ({
    slug: tour?.slug ?? "",
    title: tour?.title ?? "",
    subtitle: tour?.subtitle ?? "",
    description: tour?.description ?? "",
    coverImageUrl: tour?.coverImage?.url ?? "",
    coverImageAlt: tour?.coverImage?.alt ?? "",
    estimatedDurationMinutes: tour?.estimatedDurationMinutes ?? "",
    difficulty: tour?.difficulty ?? ("beginner" as TourDifficulty),
    audience: tour?.audience ?? ("general" as TourAudience),
    audienceLabel: tour?.audienceLabel ?? "",
    visibility: tour?.visibility ?? ("public" as DocVisibility),
    featured: tour?.featured ?? false,
    order: tour?.order ?? 0,
    steps: tour?.steps ?? [],
  }));
  const [issues, setIssues] = useState<TourReferenceIssue[]>([]);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const savedTourRef = useRef<ProjectTour | null>(tour);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  function updateStep(index: number, step: TourStep) {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.map((s, i) => (i === index ? step : s)),
    }));
    setDirty(true);
  }

  function moveStep(index: number, direction: -1 | 1) {
    setForm((prev) => {
      const steps = [...prev.steps];
      const target = index + direction;
      if (target < 0 || target >= steps.length) return prev;
      const [item] = steps.splice(index, 1);
      steps.splice(target, 0, item!);
      return { ...prev, steps };
    });
    setDirty(true);
  }

  function removeStep(index: number) {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== index),
    }));
    setDirty(true);
  }

  function addStep() {
    setForm((prev) => ({
      ...prev,
      steps: [...prev.steps, blankStep(prev.steps.length)],
    }));
    setDirty(true);
  }

  const writePayload = useCallback((): ProjectTourWrite | null => {
    if (!form.slug.trim() || !form.title.trim()) return null;
    const coverImage =
      form.coverImageUrl.trim() || form.coverImageAlt.trim()
        ? {
            url: form.coverImageUrl.trim(),
            alt: form.coverImageAlt.trim() || form.title.trim(),
          }
        : undefined;
    return tourToWrite({
      slug: form.slug.trim(),
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || undefined,
      description: form.description.trim() || undefined,
      coverImage,
      estimatedDurationMinutes:
        form.estimatedDurationMinutes === ""
          ? undefined
          : Number(form.estimatedDurationMinutes),
      difficulty: form.difficulty,
      audience: form.audience,
      audienceLabel:
        form.audience === "custom" && form.audienceLabel.trim()
          ? form.audienceLabel.trim()
          : undefined,
      visibility: form.visibility,
      featured: form.featured,
      order: form.order,
      steps: form.steps,
    });
  }, [form]);

  async function save(): Promise<ProjectTour | null> {
    const payload = writePayload();
    if (!payload) {
      toast.error("Slug and title are required.");
      return null;
    }
    setBusy(true);
    try {
      let result: ProjectTour;
      let detailIssues: TourReferenceIssue[] = [];
      if (tour) {
        const response = await updateProjectTour(slug, tour.id, payload);
        result = response.tour;
        detailIssues = response.issues;
      } else {
        result = await createProjectTour(slug, payload);
      }
      setIssues(detailIssues);
      savedTourRef.current = result;
      setDirty(false);
      onSaved(result);
      return result;
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to save tour.";
      toast.error(message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function saveAndPublish() {
    const saved = await save();
    if (!saved) return;
    setBusy(true);
    try {
      await publishProjectTour(slug, saved.id);
      toast.success("Tour published");
      const refreshed = await getProjectTour(slug, saved.id);
      if (refreshed) {
        setIssues(refreshed.issues);
        onSaved(refreshed.tour);
      }
      setDirty(false);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to publish tour.";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  async function lifecycle(
    action: () => Promise<ProjectTour>,
    message: string,
  ) {
    if (!tour) return;
    setBusy(true);
    try {
      await action();
      toast.success(message);
      onSaved(tour);
      onClose();
    } catch (err) {
      const message2 =
        err instanceof ApiError ? err.message : "Action failed.";
      toast.error(message2);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!tour) return;
    setBusy(true);
    try {
      await deleteProjectTour(slug, tour.id);
      toast.success("Tour deleted");
      onClose();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to delete tour.";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  const status = tour?.status ?? "draft";
  const publicHref = tour
    ? `/projects/${slug}/tours/${tour.slug}`
    : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-muted transition-colors hover:text-accent"
          >
            ← All tours
          </button>
          <h2 className="mt-2 font-display text-2xl text-foreground">
            {tour ? `Edit tour — ${tour.title}` : "New tour"}
          </h2>
          {dirty ? (
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-amber-300">
              Unsaved changes
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {status === "published" && publicHref ? (
            <>
              <Link
                href={publicHref}
                target="_blank"
                className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
              >
                Preview
              </Link>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void lifecycle(
                    () => unpublishProjectTour(slug, tour!.id),
                    "Tour unpublished",
                  )
                }
                className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-amber-300/60 hover:text-amber-200 disabled:opacity-50"
              >
                Unpublish
              </button>
            </>
          ) : null}
          {status !== "archived" && tour ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void lifecycle(
                  () => archiveProjectTour(slug, tour!.id),
                  "Tour archived",
                )
              }
              className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-amber-300/60 hover:text-amber-200 disabled:opacity-50"
            >
              Archive
            </button>
          ) : null}
          {tour ? (
            confirmDelete ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDelete()}
                className="rounded-full border border-red-400/50 px-4 py-1.5 text-xs text-red-200 transition-colors hover:bg-red-400/10 disabled:opacity-50"
              >
                Confirm delete
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
                className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-red-400/50 hover:text-red-200 disabled:opacity-50"
              >
                Delete
              </button>
            )
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => void save()}
            className="rounded-full border border-accent/50 px-4 py-1.5 text-xs text-accent transition-colors hover:bg-accent hover:text-background disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save draft"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void saveAndPublish()}
            className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {status === "published" ? "Save & keep published" : "Publish"}
          </button>
        </div>
      </div>

      {issues.length > 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-400/30 bg-amber-400/5 px-4 py-3"
        >
          <p className="text-sm font-medium text-amber-200">
            {issues.length} reference{issues.length === 1 ? "" : "s"} need
            attention
          </p>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {issues.map((issue, i) => (
              <li key={`${issue.stepId}-${i}`}>
                <span className="text-foreground">{issue.stepTitle}</span> —{" "}
                {issue.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Metadata */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h3 className="font-display text-lg text-foreground">Tour details</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="tour-slug">
              Slug
            </label>
            <input
              id="tour-slug"
              value={form.slug}
              onChange={(e) => update("slug", e.target.value)}
              placeholder="e.g. quickstart"
              className={inputCls}
              maxLength={80}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tour-title">
              Title
            </label>
            <input
              id="tour-title"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              className={inputCls}
              maxLength={200}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor="tour-subtitle">
              Subtitle
            </label>
            <input
              id="tour-subtitle"
              value={form.subtitle}
              onChange={(e) => update("subtitle", e.target.value)}
              className={inputCls}
              maxLength={300}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor="tour-description">
              Description
            </label>
            <textarea
              id="tour-description"
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              rows={3}
              className={inputCls}
              maxLength={2000}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tour-cover-url">
              Cover image URL
            </label>
            <input
              id="tour-cover-url"
              value={form.coverImageUrl}
              onChange={(e) => update("coverImageUrl", e.target.value)}
              placeholder="https://…"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tour-cover-alt">
              Cover alt text
            </label>
            <input
              id="tour-cover-alt"
              value={form.coverImageAlt}
              onChange={(e) => update("coverImageAlt", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tour-duration">
              Est. duration (minutes)
            </label>
            <input
              id="tour-duration"
              type="number"
              min={0}
              max={10000}
              value={form.estimatedDurationMinutes}
              onChange={(e) =>
                update("estimatedDurationMinutes", e.target.value)
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tour-order">
              Display order
            </label>
            <input
              id="tour-order"
              type="number"
              min={0}
              value={form.order}
              onChange={(e) => update("order", Number(e.target.value) || 0)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="tour-difficulty">
              Difficulty
            </label>
            <select
              id="tour-difficulty"
              value={form.difficulty}
              onChange={(e) =>
                update("difficulty", e.target.value as TourDifficulty)
              }
              className={inputCls}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="tour-audience">
              Audience
            </label>
            <select
              id="tour-audience"
              value={form.audience}
              onChange={(e) =>
                update("audience", e.target.value as TourAudience)
              }
              className={inputCls}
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
              <label className={labelCls} htmlFor="tour-audience-label">
                Custom audience label
              </label>
              <input
                id="tour-audience-label"
                value={form.audienceLabel}
                onChange={(e) => update("audienceLabel", e.target.value)}
                className={inputCls}
                maxLength={80}
              />
            </div>
          ) : null}
          <div>
            <label className={labelCls} htmlFor="tour-visibility">
              Visibility
            </label>
            <select
              id="tour-visibility"
              value={form.visibility}
              onChange={(e) =>
                update("visibility", e.target.value as DocVisibility)
              }
              className={inputCls}
            >
              {VISIBILITIES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-end gap-2 pb-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => update("featured", e.target.checked)}
              className="h-4 w-4 accent-[var(--color-accent)]"
            />
            Featured tour
          </label>
        </div>
      </section>

      {/* Steps */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg text-foreground">
              Steps ({form.steps.length})
            </h3>
            <p className="mt-1 text-sm text-muted">
              Ordered walkthrough. Each step can target an existing project
              resource and include structured content blocks.
            </p>
          </div>
          <button
            type="button"
            onClick={addStep}
            className="rounded-full border border-accent/50 px-4 py-1.5 text-xs text-accent transition-colors hover:bg-accent hover:text-background"
          >
            + Add step
          </button>
        </div>
        {form.steps.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
            No steps yet. Add at least one step before publishing.
          </p>
        ) : (
          <ol className="mt-4 space-y-3">
            {form.steps.map((step, index) => (
              <li key={step.id}>
                <TourStepEditor
                  step={step}
                  index={index}
                  total={form.steps.length}
                  resources={resources}
                  onChange={(next) => updateStep(index, next)}
                  onMove={(direction) => moveStep(index, direction)}
                  onRemove={() => removeStep(index)}
                />
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
