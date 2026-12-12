"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { AdminProject } from "@/types/admin";
import type { ProjectPlayground } from "@/types/playground";
import { ApiError, getAdminProject } from "@/lib/admin/client";
import {
  deleteProjectPlayground,
  duplicateProjectPlayground,
  listProjectPlaygrounds,
  reorderProjectPlaygrounds,
} from "@/lib/admin/playgrounds";
import { useToast } from "@/components/admin/toast";
import { PlaygroundEditor } from "@/components/admin/playgrounds/PlaygroundEditor";
import { PLAYGROUND_TYPE_LABELS } from "@/components/playgrounds/PlaygroundCards";

const STATUS_STYLES: Record<ProjectPlayground["status"], string> = {
  draft: "border-border text-muted",
  published: "border-emerald-400/40 text-emerald-300",
  archived: "border-amber-400/40 text-amber-300",
};

export default function PlaygroundsClient() {
  const toast = useToast();
  const params = useParams<{ slug: string }>();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const [project, setProject] = useState<AdminProject | null>(null);
  const [playgrounds, setPlaygrounds] = useState<ProjectPlayground[]>([]);
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(async (projectSlug: string) => {
    setLoading(true);
    setError(null);
    try {
      const [projectData, playgroundsData] = await Promise.all([
        getAdminProject(projectSlug),
        listProjectPlaygrounds(projectSlug),
      ]);
      setProject(projectData);
      setPlaygrounds(playgroundsData.playgrounds);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to load playgrounds.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!slug) {
      queueMicrotask(() => {
        setError("Could not determine project slug.");
        setLoading(false);
      });
      return;
    }
    queueMicrotask(() => {
      void load(slug);
    });
  }, [load, slug]);

  async function movePlayground(index: number, direction: -1 | 1) {
    if (!slug) return;
    const target = index + direction;
    if (target < 0 || target >= playgrounds.length) return;
    const reordered = [...playgrounds];
    const [item] = reordered.splice(index, 1);
    reordered.splice(target, 0, item!);
    const previous = playgrounds;
    setPlaygrounds(reordered);
    try {
      const response = await reorderProjectPlaygrounds(
        slug,
        reordered.map((playground) => playground.id),
      );
      setPlaygrounds(response.playgrounds);
    } catch (err) {
      setPlaygrounds(previous);
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to reorder playgrounds.",
      );
    }
  }

  async function duplicatePlayground(playground: ProjectPlayground) {
    if (!slug) return;
    setBusyId(playground.id);
    try {
      const copy = await duplicateProjectPlayground(slug, playground.id);
      toast.success("Playground duplicated");
      setPlaygrounds((prev) =>
        [...prev, copy].sort((a, b) => a.order - b.order),
      );
      setEditingId(copy.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to duplicate playground.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function removePlayground(playground: ProjectPlayground) {
    if (!slug) return;
    setBusyId(playground.id);
    try {
      await deleteProjectPlayground(slug, playground.id);
      toast.success("Playground deleted");
      setPlaygrounds((prev) => prev.filter((p) => p.id !== playground.id));
      setConfirmDeleteId(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to delete playground.",
      );
    } finally {
      setBusyId(null);
    }
  }

  const editingPlayground =
    editingId && editingId !== "new"
      ? (playgrounds.find((p) => p.id === editingId) ?? null)
      : null;

  if (loading) {
    return <p className="font-mono text-sm text-muted">Loading playgrounds…</p>;
  }

  if (error || !slug || !project) {
    return (
      <div className="flex flex-col gap-4">
        <p
          role="alert"
          className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        >
          {error ?? "Project not found."}
        </p>
        <Link
          href="/console"
          className="text-sm text-muted transition-colors hover:text-accent"
        >
          ← Back to dashboard
        </Link>
      </div>
    );
  }

  if (editingId !== null) {
    return (
      <PlaygroundEditor
        key={editingId === "new" ? "new" : editingId}
        slug={slug}
        project={project}
        playground={editingPlayground}
        onSaved={(saved) => {
          setPlaygrounds((prev) => {
            const exists = prev.some((p) => p.id === saved.id);
            const next = exists
              ? prev.map((p) => (p.id === saved.id ? saved : p))
              : [...prev, saved];
            return next.sort((a, b) => a.order - b.order);
          });
          setEditingId(saved.id);
        }}
        onClose={() => {
          setEditingId(null);
          void load(slug);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`/console/projects/${slug}`}
            className="text-sm text-muted transition-colors hover:text-accent"
          >
            ← Edit project
          </Link>
          <h1 className="mt-2 font-display text-3xl text-foreground">
            Playgrounds
          </h1>
          <p className="mt-1 text-sm text-muted">
            Interactive demos for {project.title}. Published public
            playgrounds appear on the project page.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditingId("new")}
          className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-background transition-opacity hover:opacity-90"
        >
          + New playground
        </button>
      </div>

      {playgrounds.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-sm text-muted">
            No playgrounds yet. Create an interactive demo to let visitors
            experience this project safely.
          </p>
          <button
            type="button"
            onClick={() => setEditingId("new")}
            className="mt-4 rounded-full border border-accent/50 px-4 py-1.5 text-xs text-accent transition-colors hover:bg-accent hover:text-background"
          >
            Create first playground
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {playgrounds.map((playground, index) => (
            <li
              key={playground.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface/70 px-4 py-3"
            >
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => void movePlayground(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${playground.title} up`}
                  className="rounded-lg border border-border px-2 py-1 text-xs text-muted transition-colors hover:text-foreground disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => void movePlayground(index, 1)}
                  disabled={index === playgrounds.length - 1}
                  aria-label={`Move ${playground.title} down`}
                  className="rounded-lg border border-border px-2 py-1 text-xs text-muted transition-colors hover:text-foreground disabled:opacity-30"
                >
                  ↓
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(playground.id)}
                    className="truncate text-sm font-medium text-foreground transition-colors hover:text-accent"
                  >
                    {playground.title}
                  </button>
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${STATUS_STYLES[playground.status]}`}
                  >
                    {playground.status}
                  </span>
                  <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                    {playground.visibility}
                  </span>
                  <span className="rounded-full border border-accent/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                    {PLAYGROUND_TYPE_LABELS[playground.playgroundType]}
                  </span>
                  {playground.featured ? (
                    <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                      Featured
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 font-mono text-[11px] text-muted">
                  /{playground.slug} · {playground.modules.length} modules ·
                  order {playground.order}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {playground.status === "published" ? (
                  <Link
                    href={`/projects/${slug}/playgrounds/${playground.slug}`}
                    target="_blank"
                    className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    View
                  </Link>
                ) : null}
                <button
                  type="button"
                  disabled={busyId === playground.id}
                  onClick={() => void duplicatePlayground(playground)}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                >
                  Duplicate
                </button>
                {confirmDeleteId === playground.id ? (
                  <button
                    type="button"
                    disabled={busyId === playground.id}
                    onClick={() => void removePlayground(playground)}
                    className="rounded-full border border-red-400/50 px-3 py-1 text-xs text-red-200 transition-colors hover:bg-red-400/10 disabled:opacity-50"
                  >
                    Confirm
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === playground.id}
                    onClick={() => setConfirmDeleteId(playground.id)}
                    className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-red-400/50 hover:text-red-200 disabled:opacity-50"
                  >
                    Delete
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingId(playground.id)}
                  className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                >
                  Edit
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
