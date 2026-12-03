"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { AdminDiagnostics, AdminProject, ProjectVisibility } from "@/types/admin";
import {
  ApiError,
  archiveProject,
  changePassword,
  getDiagnostics,
  listAdminProjects,
  publishProject,
  setProjectVisibility,
  unpublishProject,
} from "@/lib/admin/client";

const VISIBILITY_CYCLE: Record<ProjectVisibility, ProjectVisibility> = {
  private: "unlisted",
  unlisted: "public",
  public: "private",
};

function Badge({ tone, children }: { tone: "accent" | "muted" | "warn"; children: string }) {
  const tones = {
    accent: "border-accent/40 text-accent",
    muted: "border-border text-muted",
    warn: "border-amber-300/40 text-amber-200",
  } as const;
  return (
    <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${tones[tone]}`}>
      {children}
    </span>
  );
}

export default function ConsoleDashboardPage() {
  const [diagnostics, setDiagnostics] = useState<AdminDiagnostics | null>(null);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [diag, items] = await Promise.all([getDiagnostics(), listAdminProjects()]);
        if (!active) return;
        setDiagnostics(diag);
        setProjects(items);
        setError(null);
      } catch (err) {
        if (active) {
          setError(err instanceof ApiError ? err.message : "Failed to load console data.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (project) =>
        project.title.toLowerCase().includes(q) ||
        project.slug.toLowerCase().includes(q) ||
        project.category.toLowerCase().includes(q),
    );
  }, [projects, query]);

  async function runPasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordMessage(null);
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    setPasswordBusy(true);
    try {
      await changePassword(currentPassword, newPassword);
      setPasswordMessage(
        "Password updated. All sessions were signed out — sign in again with the new password.",
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(err instanceof ApiError ? err.message : "Password change failed.");
    } finally {
      setPasswordBusy(false);
    }
  }

  async function runAction(slug: string, action: () => Promise<AdminProject>) {
    setBusySlug(slug);
    setActionError(null);
    try {
      await action();
      setReloadToken((token) => token + 1);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setBusySlug(null);
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="diagnostics-heading">
        <h1 id="diagnostics-heading" className="font-display text-3xl text-foreground">
          Diagnostics
        </h1>
        {loading && !diagnostics ? (
          <p className="mt-4 font-mono text-sm text-muted">Loading diagnostics…</p>
        ) : diagnostics ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="font-mono text-xs uppercase tracking-wider text-muted">Status</p>
              <p className="mt-2">
                <Badge tone={diagnostics.status === "ok" ? "accent" : "warn"}>
                  {diagnostics.status}
                </Badge>
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="font-mono text-xs uppercase tracking-wider text-muted">Database</p>
              <p className="mt-2">
                <Badge tone={diagnostics.database === "connected" ? "accent" : "warn"}>
                  {diagnostics.database}
                </Badge>
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="font-mono text-xs uppercase tracking-wider text-muted">Environment</p>
              <p className="mt-2 font-mono text-sm text-foreground">{diagnostics.environment}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="font-mono text-xs uppercase tracking-wider text-muted">Uptime</p>
              <p className="mt-2 font-mono text-sm text-foreground">
                {Math.floor(diagnostics.uptimeSeconds / 60)}m{" "}
                {Math.floor(diagnostics.uptimeSeconds % 60)}s
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5 sm:col-span-2 lg:col-span-4">
              <p className="font-mono text-xs uppercase tracking-wider text-muted">Metrics</p>
              <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-5">
                {(
                  [
                    ["Projects", diagnostics.metrics.projectsTotal],
                    ["Published", diagnostics.metrics.projectsPublished],
                    ["Themes", diagnostics.metrics.themesPublished],
                    ["Questions", diagnostics.metrics.questionTemplatesPublished],
                    ["Admins", diagnostics.metrics.adminUsers],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-muted">{label}</dt>
                    <dd className="mt-1 font-mono text-xl text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="projects-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="projects-heading" className="font-display text-3xl text-foreground">
              Projects
            </h2>
            <p className="mt-1 text-sm text-muted">
              {projects.length} total · {filtered.length} shown
            </p>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter by title, slug, or category"
              aria-label="Filter projects"
              className="w-full max-w-xs rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent sm:w-72"
            />
            <Link
              href="/console/projects/new"
              className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90"
            >
              New project
            </Link>
          </div>
        </div>

        {error ? (
          <p role="alert" className="mt-6 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        ) : null}
        {actionError ? (
          <p role="alert" className="mt-4 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
            {actionError}
          </p>
        ) : null}

        {loading ? (
          <p className="mt-6 font-mono text-sm text-muted">Loading projects…</p>
        ) : filtered.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted">
            {projects.length === 0
              ? "No projects yet. The storytelling editor arrives in the next phase."
              : "No projects match that filter."}
          </p>
        ) : (
          <ul className="mt-6 flex flex-col gap-3">
            {filtered.map((project) => (
              <li
                key={project.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface px-5 py-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-display text-lg text-foreground">
                      {project.title}
                    </h3>
                    <Badge tone={project.publication === "published" ? "accent" : "muted"}>
                      {project.publication}
                    </Badge>
                    <Badge tone={project.visibility === "public" ? "accent" : "warn"}>
                      {project.visibility}
                    </Badge>
                  </div>
                  <p className="mt-1 font-mono text-xs text-muted">
                    /projects/{project.slug} · {project.category} · {project.status}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/console/projects/${project.slug}`}
                    className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    Edit
                  </Link>
                  {project.publication === "draft" ? (
                    <button
                      type="button"
                      disabled={busySlug === project.slug}
                      onClick={() => void runAction(project.slug, () => publishProject(project.slug))}
                      className="rounded-full border border-accent/50 px-3 py-1.5 text-xs text-accent transition-colors hover:bg-accent hover:text-background disabled:opacity-50"
                    >
                      Publish
                    </button>
                  ) : null}
                  {project.publication === "published" ? (
                    <>
                      <button
                        type="button"
                        disabled={busySlug === project.slug}
                        onClick={() => void runAction(project.slug, () => unpublishProject(project.slug))}
                        className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                      >
                        Unpublish
                      </button>
                      <button
                        type="button"
                        disabled={busySlug === project.slug}
                        onClick={() =>
                          void runAction(project.slug, () =>
                            archiveProject(project.slug),
                          )
                        }
                        className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-amber-300/60 hover:text-amber-200 disabled:opacity-50"
                      >
                        Archive
                      </button>
                    </>
                  ) : null}
                  {project.publication === "draft" ? (
                    <button
                      type="button"
                      disabled={busySlug === project.slug}
                      onClick={() =>
                        void runAction(project.slug, () =>
                          setProjectVisibility(project.slug, VISIBILITY_CYCLE[project.visibility]),
                        )
                      }
                      className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                      title={`Cycle visibility (currently ${project.visibility})`}
                    >
                      {project.visibility} → {VISIBILITY_CYCLE[project.visibility]}
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="security-heading">
        <h2 id="security-heading" className="font-display text-3xl text-foreground">
          Security
        </h2>
        <p className="mt-1 text-sm text-muted">
          Change the administrator password. All existing sessions are revoked on success.
        </p>
        <form
          onSubmit={(event) => void runPasswordChange(event)}
          className="mt-6 grid max-w-md gap-4 rounded-xl border border-border bg-surface p-5"
        >
          <label className="flex flex-col gap-1.5 text-sm text-muted">
            Current password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-foreground outline-none transition-colors focus:border-accent"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-muted">
            New password (min 12 characters)
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-foreground outline-none transition-colors focus:border-accent"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-muted">
            Confirm new password
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-foreground outline-none transition-colors focus:border-accent"
            />
          </label>
          {passwordError ? (
            <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
              {passwordError}
            </p>
          ) : null}
          {passwordMessage ? (
            <p role="status" className="rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-accent">
              {passwordMessage}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={passwordBusy}
            className="w-fit rounded-full bg-accent px-5 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {passwordBusy ? "Updating…" : "Change password"}
          </button>
        </form>
      </section>
    </div>
  );
}
