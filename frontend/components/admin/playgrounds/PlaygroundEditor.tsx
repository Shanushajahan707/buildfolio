"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { DocVisibility } from "@/types/documentation";
import type { AdminProject } from "@/types/admin";
import type {
  PlaygroundModule,
  PlaygroundStatus,
  PlaygroundType,
  ProjectPlayground,
} from "@/types/playground";
import type { TourAudience, TourDifficulty } from "@/types/tour";
import {
  archiveProjectPlayground,
  createProjectPlayground,
  deleteProjectPlayground,
  getProjectPlayground,
  publishProjectPlayground,
  unpublishProjectPlayground,
  updateProjectPlayground,
} from "@/lib/admin/playgrounds";
import { ApiError } from "@/lib/admin/client";
import { useToast } from "@/components/admin/toast";
import { ModuleEditor } from "./ModuleEditor";
import {
  PLAYGROUND_TYPE_LABELS,
} from "@/components/playgrounds/PlaygroundCards";
import { configForType } from "./module-defaults";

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
const VISIBILITIES: { value: DocVisibility; label: string }[] = [
  { value: "public", label: "Public" },
  { value: "unlisted", label: "Unlisted (direct link only)" },
  { value: "private", label: "Private" },
];
const PLAYGROUND_TYPES: { value: PlaygroundType; label: string }[] = [
  { value: "interactive-ui", label: "Interactive UI demo" },
  { value: "api-playground", label: "API playground" },
  { value: "simulated-app", label: "Simulated app" },
  { value: "data-visualization", label: "Data visualization" },
  { value: "guided-demo", label: "Guided demo" },
  { value: "external-sandbox", label: "External sandbox" },
];

let moduleCounter = 0;
function newModuleId(): string {
  moduleCounter += 1;
  return `module-${Date.now().toString(36)}-${moduleCounter}`;
}

interface FormState {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  coverImageUrl: string;
  coverImageAlt: string;
  playgroundType: PlaygroundType;
  estimatedDurationMinutes: string;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string;
  visibility: DocVisibility;
  featured: boolean;
  order: number;
  demoNotice: string;
  modules: PlaygroundModule[];
}

function formFromPlayground(playground: ProjectPlayground | null): FormState {
  return {
    slug: playground?.slug ?? "",
    title: playground?.title ?? "",
    subtitle: playground?.subtitle ?? "",
    description: playground?.description ?? "",
    coverImageUrl: playground?.coverImage?.url ?? "",
    coverImageAlt: playground?.coverImage?.alt ?? "",
    playgroundType: playground?.playgroundType ?? "interactive-ui",
    estimatedDurationMinutes:
      playground?.estimatedDurationMinutes !== undefined
        ? String(playground.estimatedDurationMinutes)
        : "",
    difficulty: playground?.difficulty ?? "beginner",
    audience: playground?.audience ?? "general",
    audienceLabel: playground?.audienceLabel ?? "",
    visibility: playground?.visibility ?? "public",
    featured: playground?.featured ?? false,
    order: playground?.order ?? 0,
    demoNotice: playground?.demoNotice ?? "",
    modules: playground?.modules ?? [],
  };
}

export function PlaygroundEditor({
  slug,
  project,
  playground,
  onSaved,
  onClose,
}: {
  slug: string;
  project: AdminProject;
  playground: ProjectPlayground | null;
  onSaved: (playground: ProjectPlayground) => void;
  onClose: () => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState<FormState>(() => formFromPlayground(playground));
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  function updateModule(index: number, module: PlaygroundModule) {
    setForm((prev) => ({
      ...prev,
      modules: prev.modules.map((m, i) => (i === index ? module : m)),
    }));
    setDirty(true);
  }

  function moveModule(index: number, direction: -1 | 1) {
    setForm((prev) => {
      const modules = [...prev.modules];
      const target = index + direction;
      if (target < 0 || target >= modules.length) return prev;
      const [item] = modules.splice(index, 1);
      modules.splice(target, 0, item!);
      return { ...prev, modules };
    });
    setDirty(true);
  }

  function removeModule(index: number) {
    setForm((prev) => ({
      ...prev,
      modules: prev.modules.filter((_, i) => i !== index),
    }));
    setDirty(true);
  }

  function addModule(type: PlaygroundModule["type"]) {
    setForm((prev) => ({
      ...prev,
      modules: [
        ...prev.modules,
        {
          id: newModuleId(),
          title: "New module",
          type,
          order: prev.modules.length,
          enabled: true,
          config: configForType(type),
        },
      ],
    }));
    setDirty(true);
  }

  const writePayload = useCallback(() => {
    if (!form.slug.trim() || !form.title.trim()) return null;
    const coverImage = form.coverImageUrl.trim()
      ? {
          url: form.coverImageUrl.trim(),
          alt: form.coverImageAlt.trim() || form.title.trim(),
        }
      : undefined;
    const modules = form.modules.map((module, index) => ({
      ...module,
      order: index,
    }));
    return {
      slug: form.slug.trim(),
      title: form.title.trim(),
      ...(form.subtitle.trim() ? { subtitle: form.subtitle.trim() } : {}),
      ...(form.description.trim()
        ? { description: form.description.trim() }
        : {}),
      ...(coverImage ? { coverImage } : {}),
      playgroundType: form.playgroundType,
      visibility: form.visibility,
      featured: form.featured,
      order: form.order,
      ...(form.estimatedDurationMinutes !== ""
        ? {
            estimatedDurationMinutes: Number(form.estimatedDurationMinutes),
          }
        : {}),
      difficulty: form.difficulty,
      audience: form.audience,
      ...(form.audience === "custom" && form.audienceLabel.trim()
        ? { audienceLabel: form.audienceLabel.trim() }
        : {}),
      ...(form.demoNotice.trim()
        ? { demoNotice: form.demoNotice.trim() }
        : {}),
      modules,
    };
  }, [form]);

  async function save(): Promise<ProjectPlayground | null> {
    const payload = writePayload();
    if (!payload) {
      toast.error("Slug and title are required.");
      return null;
    }
    setBusy(true);
    try {
      const result = playground
        ? await updateProjectPlayground(slug, playground.id, payload)
        : await createProjectPlayground(slug, payload);
      setDirty(false);
      onSaved(result);
      return result;
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to save playground.";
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
      await publishProjectPlayground(slug, saved.id);
      toast.success("Playground published");
      const refreshed = await getProjectPlayground(slug, saved.id);
      if (refreshed) onSaved(refreshed);
      setDirty(false);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to publish playground.";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  async function lifecycle(
    action: () => Promise<ProjectPlayground>,
    message: string,
  ) {
    if (!playground) return;
    setBusy(true);
    try {
      await action();
      toast.success(message);
      onClose();
    } catch (err) {
      const text =
        err instanceof ApiError ? err.message : "Action failed.";
      toast.error(text);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!playground) return;
    setBusy(true);
    try {
      await deleteProjectPlayground(slug, playground.id);
      toast.success("Playground deleted");
      onClose();
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Failed to delete playground.";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  const status: PlaygroundStatus = playground?.status ?? "draft";
  const publicHref = playground
    ? `/projects/${slug}/playgrounds/${playground.slug}`
    : null;
  const enabledModules = form.modules.filter((m) => m.enabled).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-muted transition-colors hover:text-accent"
          >
            ← All playgrounds
          </button>
          <h2 className="mt-2 font-display text-2xl text-foreground">
            {playground ? `Edit playground — ${playground.title}` : "New playground"}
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
                    () => unpublishProjectPlayground(slug, playground!.id),
                    "Playground unpublished",
                  )
                }
                className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-amber-300/60 hover:text-amber-200 disabled:opacity-50"
              >
                Unpublish
              </button>
            </>
          ) : null}
          {status !== "archived" && playground ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void lifecycle(
                  () => archiveProjectPlayground(slug, playground!.id),
                  "Playground archived",
                )
              }
              className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-amber-300/60 hover:text-amber-200 disabled:opacity-50"
            >
              Archive
            </button>
          ) : null}
          {playground ? (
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

      <p className="text-sm text-muted">
        Demo environment for {project.title}. All modules run with sample data
        in the visitor&apos;s browser — no real transactions, emails, or
        production mutations.
      </p>

      {/* Metadata */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h3 className="font-display text-lg text-foreground">Playground details</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="pg-slug">
              Slug
            </label>
            <input
              id="pg-slug"
              value={form.slug}
              onChange={(e) => update("slug", e.target.value)}
              placeholder="e.g. shop-demo"
              className={inputCls}
              maxLength={80}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="pg-title">
              Title
            </label>
            <input
              id="pg-title"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              className={inputCls}
              maxLength={200}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor="pg-subtitle">
              Subtitle
            </label>
            <input
              id="pg-subtitle"
              value={form.subtitle}
              onChange={(e) => update("subtitle", e.target.value)}
              className={inputCls}
              maxLength={300}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor="pg-description">
              Description
            </label>
            <textarea
              id="pg-description"
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              rows={3}
              className={inputCls}
              maxLength={2000}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="pg-cover-url">
              Cover image URL
            </label>
            <input
              id="pg-cover-url"
              value={form.coverImageUrl}
              onChange={(e) => update("coverImageUrl", e.target.value)}
              placeholder="https://…"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="pg-cover-alt">
              Cover alt text
            </label>
            <input
              id="pg-cover-alt"
              value={form.coverImageAlt}
              onChange={(e) => update("coverImageAlt", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="pg-type">
              Playground type
            </label>
            <select
              id="pg-type"
              value={form.playgroundType}
              onChange={(e) =>
                update("playgroundType", e.target.value as PlaygroundType)
              }
              className={inputCls}
            >
              {PLAYGROUND_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="pg-duration">
              Est. duration (minutes)
            </label>
            <input
              id="pg-duration"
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
            <label className={labelCls} htmlFor="pg-order">
              Display order
            </label>
            <input
              id="pg-order"
              type="number"
              min={0}
              value={form.order}
              onChange={(e) => update("order", Number(e.target.value) || 0)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="pg-difficulty">
              Difficulty
            </label>
            <select
              id="pg-difficulty"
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
            <label className={labelCls} htmlFor="pg-audience">
              Audience
            </label>
            <select
              id="pg-audience"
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
            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="pg-audience-label">
                Audience label
              </label>
              <input
                id="pg-audience-label"
                value={form.audienceLabel}
                onChange={(e) => update("audienceLabel", e.target.value)}
                className={inputCls}
                maxLength={120}
              />
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor="pg-demo-notice">
              Demo notice (shown in the player)
            </label>
            <input
              id="pg-demo-notice"
              value={form.demoNotice}
              onChange={(e) => update("demoNotice", e.target.value)}
              placeholder="e.g. All payments are simulated — no real charges occur."
              className={inputCls}
              maxLength={500}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="pg-visibility">
              Visibility
            </label>
            <select
              id="pg-visibility"
              value={form.visibility}
              onChange={(e) =>
                update("visibility", e.target.value as DocVisibility)
              }
              className={inputCls}
            >
              {VISIBILITIES.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end pb-1">
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => update("featured", e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
              Featured playground
            </label>
          </div>
        </div>
      </section>

      {/* Modules */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg text-foreground">
              Modules ({form.modules.length} total, {enabledModules} enabled)
            </h3>
            <p className="mt-1 text-sm text-muted">
              Modules are the interactive pieces visitors see inside the
              playground. Disabled modules are hidden from the public player.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PLAYGROUND_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => addModule(t.value)}
                className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
              >
                + {PLAYGROUND_TYPE_LABELS[t.value]}
              </button>
            ))}
          </div>
        </div>

        {form.modules.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
            No modules yet. Add a module type above to start building the
            interactive experience.
          </p>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {form.modules.map((module, index) => (
              <div key={module.id}>
                <div className="mb-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => moveModule(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move module ${module.title} up`}
                    className="rounded-lg border border-border px-2 py-0.5 text-xs text-muted transition-colors hover:text-foreground disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveModule(index, 1)}
                    disabled={index === form.modules.length - 1}
                    aria-label={`Move module ${module.title} down`}
                    className="rounded-lg border border-border px-2 py-0.5 text-xs text-muted transition-colors hover:text-foreground disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <span className="font-mono text-[11px] text-muted">
                    #{index + 1}
                  </span>
                </div>
                <ModuleEditor
                  module={module}
                  onChange={(next) => updateModule(index, next)}
                  onRemove={() => removeModule(index)}
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
