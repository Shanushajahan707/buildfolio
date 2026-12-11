"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { AdminProject } from "@/types/admin";
import type { ProjectDocumentation } from "@/types/documentation";
import type { ArchitectureProfile } from "@/types/architecture";
import type { ProjectTour } from "@/types/tour";
import {
  ApiError,
  getAdminProject,
} from "@/lib/admin/client";
import { getProjectDocumentation } from "@/lib/admin/documentation";
import { getProjectArchitecture } from "@/lib/admin/architecture";
import {
  createProjectTour,
  deleteProjectTour,
  getProjectTour,
  listProjectTours,
  reorderProjectTours,
  tourWriteFromTour,
} from "@/lib/admin/tours";
import { useToast } from "@/components/admin/toast";
import { TourEditor } from "@/components/admin/tours/TourEditor";

const STATUS_STYLES: Record<ProjectTour["status"], string> = {
  draft: "border-border text-muted",
  published: "border-emerald-400/40 text-emerald-300",
  archived: "border-amber-400/40 text-amber-300",
};

export default function ToursClient() {
  const toast = useToast();
  const params = useParams<{ slug: string }>();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const [project, setProject] = useState<AdminProject | null>(null);
  const [documentation, setDocumentation] =
    useState<ProjectDocumentation | null>(null);
  const [architecture, setArchitecture] =
    useState<ArchitectureProfile | null>(null);
  const [tours, setTours] = useState<ProjectTour[]>([]);
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(async (projectSlug: string) => {
    setLoading(true);
    setError(null);
    try {
      const [projectData, docsData, archData, toursData] =
        await Promise.all([
          getAdminProject(projectSlug),
          getProjectDocumentation(projectSlug).catch(() => ({
            documentation: null,
          })),
          getProjectArchitecture(projectSlug).catch(() => ({
            architecture: null,
          })),
          listProjectTours(projectSlug),
        ]);
      setProject(projectData);
      setDocumentation(docsData.documentation ?? null);
      setArchitecture(archData.architecture ?? null);
      setTours(toursData.tours);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load tours.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!slug) {
      // Defer state updates out of the synchronous effect body.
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

  async function moveTour(index: number, direction: -1 | 1) {
    if (!slug) return;
    const target = index + direction;
    if (target < 0 || target >= tours.length) return;
    const reordered = [...tours];
    const [item] = reordered.splice(index, 1);
    reordered.splice(target, 0, item!);
    const previous = tours;
    setTours(reordered);
    try {
      const response = await reorderProjectTours(
        slug,
        reordered.map((tour) => tour.id),
      );
      setTours(response.tours);
    } catch (err) {
      setTours(previous);
      toast.error(
        err instanceof ApiError ? err.message : "Failed to reorder tours.",
      );
    }
  }

  async function duplicateTour(tour: ProjectTour) {
    if (!slug) return;
    setBusyId(tour.id);
    try {
      const detail = await getProjectTour(slug, tour.id);
      const base = tourWriteFromTour(detail.tour);
      const copy = await createProjectTour(slug, {
        ...base,
        slug: `${base.slug}-copy`,
        title: `${base.title} (copy)`,
        featured: false,
        steps: base.steps.map((step) => ({
          ...step,
          id: `${step.id}-copy-${Date.now().toString(36)}`,
        })),
      });
      toast.success("Tour duplicated");
      setTours((prev) => [...prev, copy].sort((a, b) => a.order - b.order));
      setEditingId(copy.id);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to duplicate tour.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function removeTour(tour: ProjectTour) {
    if (!slug) return;
    setBusyId(tour.id);
    try {
      await deleteProjectTour(slug, tour.id);
      toast.success("Tour deleted");
      setTours((prev) => prev.filter((t) => t.id !== tour.id));
      setConfirmDeleteId(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete tour.",
      );
    } finally {
      setBusyId(null);
    }
  }

  const editingTour =
    editingId && editingId !== "new"
      ? (tours.find((t) => t.id === editingId) ?? null)
      : null;

  if (loading) {
    return <p className="font-mono text-sm text-muted">Loading tours…</p>;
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
      <TourEditor
        key={editingId === "new" ? "new" : editingId}
        slug={slug}
        project={project}
        documentation={documentation}
        architecture={architecture}
        tour={editingTour}
        onSaved={(saved) => {
          setTours((prev) => {
            const exists = prev.some((t) => t.id === saved.id);
            const next = exists
              ? prev.map((t) => (t.id === saved.id ? saved : t))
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
            Guided tours
          </h1>
          <p className="mt-1 text-sm text-muted">
            Step-by-step walkthroughs for {project.title}. Published public
            tours appear on the project page.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditingId("new")}
          className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-background transition-opacity hover:opacity-90"
        >
          + New tour
        </button>
      </div>

      {tours.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-sm text-muted">
            No tours yet. Create a guided walkthrough to help visitors explore
            this project.
          </p>
          <button
            type="button"
            onClick={() => setEditingId("new")}
            className="mt-4 rounded-full border border-accent/50 px-4 py-1.5 text-xs text-accent transition-colors hover:bg-accent hover:text-background"
          >
            Create first tour
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {tours.map((tour, index) => (
            <li
              key={tour.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface/70 px-4 py-3"
            >
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => void moveTour(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${tour.title} up`}
                  className="rounded-lg border border-border px-2 py-1 text-xs text-muted transition-colors hover:text-foreground disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => void moveTour(index, 1)}
                  disabled={index === tours.length - 1}
                  aria-label={`Move ${tour.title} down`}
                  className="rounded-lg border border-border px-2 py-1 text-xs text-muted transition-colors hover:text-foreground disabled:opacity-30"
                >
                  ↓
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(tour.id)}
                    className="truncate text-sm font-medium text-foreground transition-colors hover:text-accent"
                  >
                    {tour.title}
                  </button>
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${STATUS_STYLES[tour.status]}`}
                  >
                    {tour.status}
                  </span>
                  <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                    {tour.visibility}
                  </span>
                  {tour.featured ? (
                    <span className="rounded-full border border-accent/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                      Featured
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 font-mono text-[11px] text-muted">
                  /{tour.slug} · {tour.steps.length} steps · order {tour.order}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {tour.status === "published" ? (
                  <Link
                    href={`/projects/${slug}/tours/${tour.slug}`}
                    target="_blank"
                    className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    View
                  </Link>
                ) : null}
                <Link
                  href={`/console/projects/${slug}/tours/${tour.slug}/analytics`}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                >
                  Analytics
                </Link>
                <button
                  type="button"
                  disabled={busyId === tour.id}
                  onClick={() => void duplicateTour(tour)}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                >
                  Duplicate
                </button>
                {confirmDeleteId === tour.id ? (
                  <button
                    type="button"
                    disabled={busyId === tour.id}
                    onClick={() => void removeTour(tour)}
                    className="rounded-full border border-red-400/50 px-3 py-1 text-xs text-red-200 transition-colors hover:bg-red-400/10 disabled:opacity-50"
                  >
                    Confirm
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === tour.id}
                    onClick={() => setConfirmDeleteId(tour.id)}
                    className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-red-400/50 hover:text-red-200 disabled:opacity-50"
                  >
                    Delete
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingId(tour.id)}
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
