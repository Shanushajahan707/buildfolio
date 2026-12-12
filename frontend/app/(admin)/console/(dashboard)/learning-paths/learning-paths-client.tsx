"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type {
  LearningPath,
  LearningPathStatus,
} from "@/types/learning-path";
import {
  archiveLearningPath,
  createLearningPath,
  deleteLearningPath,
  duplicateLearningPath,
  listLearningPaths,
  publishLearningPath,
  reorderLearningPaths,
  unpublishLearningPath,
} from "@/lib/admin/learningPaths";
import { ApiError } from "@/lib/admin/client";
import { useToast } from "@/components/admin/toast";

const statusClasses: Record<LearningPathStatus, string> = {
  draft: "border-border text-muted",
  published: "border-accent/50 text-accent",
  archived: "border-border text-muted line-through",
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function itemCount(path: LearningPath): number {
  return path.sections.reduce((sum, s) => sum + s.items.length, 0);
}

export default function LearningPathsClient() {
  const router = useRouter();
  const toast = useToast();
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");

  async function load() {
    try {
      const body = await listLearningPaths();
      setPaths(body.learningPaths);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load learning paths.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const body = await listLearningPaths();
        if (active) {
          setPaths(body.learningPaths);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Failed to load learning paths.",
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
  }, []);

  async function runAction(
    id: string,
    action: () => Promise<LearningPath | void>,
    successMessage: string,
  ) {
    setBusyId(id);
    setError(null);
    try {
      const result = await action();
      if (result && typeof result === "object" && "id" in result) {
        setPaths((current) =>
          current.map((path) => (path.id === result.id ? result : path)),
        );
      }
      toast.success(successMessage);
      await load();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Action failed.";
      setError(message);
      toast.error(message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreate() {
    const slug = slugify(newSlug || newTitle);
    const title = newTitle.trim();
    if (!slug || !title) {
      setError("Title is required.");
      return;
    }
    setBusyId("__new__");
    setError(null);
    try {
      const created = await createLearningPath({
        slug,
        title,
        difficulty: "beginner",
        audience: "general",
        visibility: "private",
        featured: false,
        order: paths.length,
        tags: [],
        prerequisites: [],
        objectives: [],
        outcomes: [],
        sections: [],
      });
      toast.success("Learning path created");
      router.push(`/console/learning-paths/${created.id}`);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Create failed.";
      setError(message);
      toast.error(message);
      setBusyId(null);
    }
  }

  async function move(path: LearningPath, direction: -1 | 1) {
    const index = paths.findIndex((entry) => entry.id === path.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= paths.length) return;
    const next = [...paths];
    [next[index], next[target]] = [next[target]!, next[index]!];
    const orderedIds = next.map((entry) => entry.id);
    setBusyId(path.id);
    setError(null);
    try {
      const body = await reorderLearningPaths(orderedIds);
      setPaths(body.learningPaths);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Reorder failed.";
      setError(message);
      toast.error(message);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <p className="font-mono text-sm text-muted">Loading learning paths…</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground">
            Learning paths
          </h1>
          <p className="mt-1 text-sm text-muted">
            Curated sequences of projects, stories, docs, tours, playgrounds,
            and assessments that guide visitors through the portfolio.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-surface p-4">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Title
          <input
            value={newTitle}
            onChange={(event) => {
              setNewTitle(event.target.value);
              if (!newSlug) setNewSlug(slugify(event.target.value));
            }}
            className="w-64 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            placeholder="e.g. Full-Stack Application Development"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Slug
          <input
            value={newSlug}
            onChange={(event) => setNewSlug(slugify(event.target.value))}
            className="w-56 rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm text-foreground"
            placeholder="full-stack-development"
          />
        </label>
        <button
          type="button"
          disabled={busyId === "__new__" || !newTitle.trim()}
          onClick={() => void handleCreate()}
          className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5 disabled:opacity-50"
        >
          {busyId === "__new__" ? "Creating…" : "New learning path"}
        </button>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </p>
      ) : null}

      {paths.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-10 text-center">
          <p className="text-sm text-muted">No learning paths yet.</p>
          <p className="mt-1 text-xs text-muted">
            Create one above, then add sections and learning items.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {paths.map((path, index) => (
            <li
              key={path.id}
              className="rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex flex-col gap-1 pt-1">
                    <button
                      type="button"
                      aria-label="Move up"
                      disabled={busyId === path.id || index === 0}
                      onClick={() => void move(path, -1)}
                      className="rounded border border-border px-1.5 py-0.5 text-xs text-muted hover:border-accent hover:text-accent disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label="Move down"
                      disabled={
                        busyId === path.id || index === paths.length - 1
                      }
                      onClick={() => void move(path, 1)}
                      className="rounded border border-border px-1.5 py-0.5 text-xs text-muted hover:border-accent hover:text-accent disabled:opacity-30"
                    >
                      ↓
                    </button>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/console/learning-paths/${path.id}`}
                        className="font-display text-lg text-foreground transition-colors hover:text-accent"
                      >
                        {path.title}
                      </Link>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${statusClasses[path.status]}`}
                      >
                        {path.status}
                      </span>
                      <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted">
                        {path.visibility}
                      </span>
                      {path.featured ? (
                        <span className="rounded-full border border-primary/50 px-2.5 py-0.5 font-mono text-[11px] text-primary">
                          featured
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 font-mono text-xs text-muted">
                      /learning-paths/{path.slug} · {path.sections.length}{" "}
                      sections · {itemCount(path)} items
                      {path.category ? ` · ${path.category}` : ""}
                      {path.publishedAt
                        ? ` · published ${path.publishedAt.slice(0, 10)}`
                        : ""}
                    </p>
                    {path.description ? (
                      <p className="mt-2 max-w-xl text-sm text-muted">
                        {path.description}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/console/learning-paths/${path.id}`}
                    className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    Edit
                  </Link>
                  {path.status !== "published" ? (
                    <button
                      type="button"
                      disabled={busyId === path.id}
                      onClick={() =>
                        void runAction(
                          path.id,
                          () => publishLearningPath(path.id),
                          "Learning path published",
                        )
                      }
                      className="rounded-full border border-accent/50 px-3 py-1.5 text-xs text-accent transition-colors hover:bg-accent hover:text-background disabled:opacity-50"
                    >
                      Publish
                    </button>
                  ) : (
                    <>
                      <Link
                        href={`/learning-paths/${path.slug}`}
                        target="_blank"
                        className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                      >
                        Preview
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === path.id}
                        onClick={() =>
                          void runAction(
                            path.id,
                            () => unpublishLearningPath(path.id),
                            "Learning path unpublished",
                          )
                        }
                        className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                      >
                        Unpublish
                      </button>
                      <button
                        type="button"
                        disabled={busyId === path.id}
                        onClick={() =>
                          void runAction(
                            path.id,
                            () => archiveLearningPath(path.id),
                            "Learning path archived",
                          )
                        }
                        className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-amber-300/60 hover:text-amber-200 disabled:opacity-50"
                      >
                        Archive
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={busyId === path.id}
                    onClick={async () => {
                      setBusyId(path.id);
                      try {
                        const copy = await duplicateLearningPath(path.id);
                        router.push(`/console/learning-paths/${copy.id}`);
                      } catch (err) {
                        const message =
                          err instanceof ApiError
                            ? err.message
                            : "Duplicate failed.";
                        setError(message);
                        toast.error(message);
                        setBusyId(null);
                      }
                    }}
                    className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                  >
                    Duplicate
                  </button>
                  {confirmDelete === path.id ? (
                    <button
                      type="button"
                      disabled={busyId === path.id}
                      onClick={() =>
                        void runAction(
                          path.id,
                          async () => {
                            await deleteLearningPath(path.id);
                            setConfirmDelete(null);
                            setPaths((current) =>
                              current.filter((entry) => entry.id !== path.id),
                            );
                          },
                          "Learning path deleted",
                        )
                      }
                      className="rounded-full border border-red-400/50 px-3 py-1.5 text-xs text-red-200 transition-colors hover:bg-red-400/10 disabled:opacity-50"
                    >
                      Confirm delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === path.id}
                      onClick={() => setConfirmDelete(path.id)}
                      className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-red-400/50 hover:text-red-200 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
