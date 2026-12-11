"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AdminProject, ProjectVisibility } from "@/types/admin";
import {
  ADMIN_PROJECT_VISIBILITIES,
} from "@/types/admin";
import {
  ApiError,
  archiveProject,
  deleteProject,
  getAdminProject,
  publishProject,
  setProjectVisibility,
  unpublishProject,
} from "@/lib/admin/client";
import { ProjectAnswersEditor } from "@/components/admin/ProjectAnswersEditor";
import {
  ProjectEditorForm,
  type ProjectEditorFormHandle,
} from "@/components/admin/ProjectEditorForm";
import {
  ProjectStoryEditor,
  type ProjectStoryEditorHandle,
} from "@/components/admin/ProjectStoryEditor";
import { useToast } from "@/components/admin/toast";

export default function EditProjectPage() {
  const toast = useToast();
  const params = useParams<{ slug: string }>();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const router = useRouter();

  const [project, setProject] = useState<AdminProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const storyEditorRef = useRef<ProjectStoryEditorHandle>(null);
  const editorFormRef = useRef<ProjectEditorFormHandle>(null);
  const [savingAll, setSavingAll] = useState(false);

  async function saveAll() {
    setSavingAll(true);
    try {
      // Story first: project PATCHes replace the whole document, so the
      // sequential order lets the form save re-read and preserve the
      // freshly saved story.
      await storyEditorRef.current?.save();
      await editorFormRef.current?.submit();
    } finally {
      setSavingAll(false);
    }
  }

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const data = await getAdminProject(slug);
        if (active) {
          setProject(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiError ? err.message : "Failed to load project.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [slug]);

  async function runAction(
    action: () => Promise<AdminProject | void>,
    successMessage: string,
    redirect = false,
  ) {
    setBusy(true);
    setActionError(null);
    try {
      const result = await action();
      if (result && typeof result === "object" && "slug" in result) {
        setProject(result as AdminProject);
      } else {
        const refreshed = await getAdminProject(slug);
        setProject(refreshed);
      }
      toast.success(successMessage);
      if (redirect) {
        router.push("/console");
      }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Action failed.";
      setActionError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="font-mono text-sm text-muted">Loading project…</p>;
  }

  if (error || !project) {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error ?? "Project not found."}
        </p>
        <Link href="/console" className="text-sm text-muted transition-colors hover:text-accent">
          ← Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/console" className="text-sm text-muted transition-colors hover:text-accent">
            ← Dashboard
          </Link>
          <h1 className="mt-2 font-display text-3xl text-foreground">{project.title}</h1>
          <p className="mt-1 font-mono text-xs text-muted">
            /projects/{project.slug} · {project.publication} · {project.visibility}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {project.publication === "draft" ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction(() => publishProject(project.slug), "Project published")}
              className="rounded-full border border-accent/50 px-4 py-1.5 text-xs text-accent transition-colors hover:bg-accent hover:text-background disabled:opacity-50"
            >
              Publish
            </button>
          ) : null}
          {project.publication === "published" ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAction(() => unpublishProject(project.slug), "Project unpublished")}
                className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
              >
                Unpublish
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAction(() => archiveProject(project.slug), "Project archived")}
                className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-amber-300/60 hover:text-amber-200 disabled:opacity-50"
              >
                Archive
              </button>
            </>
          ) : null}
          <button
            type="button"
            disabled={busy || savingAll}
            onClick={() => void saveAll()}
            className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {savingAll ? "Saving…" : "Save all"}
          </button>
          <Link
            href={`/console/projects/${project.slug}/preview`}
            className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            Preview
          </Link>
          <Link
            href={`/console/projects/${project.slug}/docs`}
            className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            Docs
          </Link>
          <Link
            href={`/console/projects/${project.slug}/architecture`}
            className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            Architecture
          </Link>
          <Link
            href={`/console/projects/${project.slug}/monitoring`}
            className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            Monitoring
          </Link>
          <Link
            href={`/console/projects/${project.slug}/tours`}
            className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            Tours
          </Link>
          <Link
            href={`/console/projects/${project.slug}/playgrounds`}
            className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            Playgrounds
          </Link>
          <button
            type="button"
            onClick={() => router.push(`/console/projects/new?from=${project.slug}`)}
            className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            Duplicate
          </button>
          <select
            value={project.visibility}
            disabled={busy}
            onChange={(event) =>
              void runAction(
                () => setProjectVisibility(project.slug, event.target.value as ProjectVisibility),
                "Visibility updated",
              )
            }
            className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-muted outline-none focus:border-accent"
            aria-label="Project visibility"
          >
            {ADMIN_PROJECT_VISIBILITIES.map((visibility) => (
              <option key={visibility} value={visibility}>
                {visibility}
              </option>
            ))}
          </select>
          {confirmDelete ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction(() => deleteProject(project.slug), "Project deleted", true)}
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
          )}
        </div>
      </div>

      {actionError ? (
        <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {actionError}
        </p>
      ) : null}

      <ProjectEditorForm
        key={project.updatedAt}
        ref={editorFormRef}
        mode="edit"
        project={project}
      />

      <ProjectStoryEditor
        key={`story-${project.updatedAt}`}
        ref={storyEditorRef}
        project={project}
      />

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-foreground">Questions &amp; answers</h2>
        <p className="mt-1 text-sm text-muted">
          Answers to published question templates. Shown on the public project page.
        </p>
        <div className="mt-5">
          <ProjectAnswersEditor slug={project.slug} />
        </div>
      </section>
    </div>
  );
}
