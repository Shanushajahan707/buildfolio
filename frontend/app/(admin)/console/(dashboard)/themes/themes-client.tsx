"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AdminTheme, AdminThemeStatus } from "@/types/admin";
import {
  ApiError,
  archiveTheme,
  deleteTheme,
  duplicateTheme,
  listThemes,
  publishTheme,
  setThemeActive,
  setThemeDefault,
  unpublishTheme,
} from "@/lib/admin/client";
import { useToast } from "@/components/admin/toast";

const statusClasses: Record<AdminThemeStatus, string> = {
  draft: "border-border text-muted",
  published: "border-accent/50 text-accent",
  archived: "border-border text-muted line-through",
};

export default function ThemesPage() {
  const router = useRouter();
  const toast = useToast();
  const [themes, setThemes] = useState<AdminTheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  async function load() {
    try {
      setThemes(await listThemes());
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load themes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const items = await listThemes();
        if (active) {
          setThemes(items);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiError ? err.message : "Failed to load themes.");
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
    slug: string,
    action: () => Promise<AdminTheme | void>,
    successMessage: string,
  ) {
    setBusySlug(slug);
    setError(null);
    try {
      const result = await action();
      if (result && typeof result === "object" && "slug" in result) {
        setThemes((current) =>
          current.map((theme) => (theme.slug === result.slug ? result : theme)),
        );
      }
      toast.success(successMessage);
      await load();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Action failed.";
      setError(message);
      toast.error(message);
    } finally {
      setBusySlug(null);
    }
  }

  if (loading) {
    return <p className="font-mono text-sm text-muted">Loading themes…</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground">Themes</h1>
          <p className="mt-1 text-sm text-muted">
            Color palettes applied to public pages as CSS variables. Publish a theme,
            then activate it or set it as default.
          </p>
        </div>
        <Link
          href="/console/themes/new"
          className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5"
        >
          New theme
        </Link>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      {themes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-10 text-center">
          <p className="text-sm text-muted">No themes yet.</p>
          <Link
            href="/console/themes/new"
            className="mt-3 inline-block text-sm text-accent hover:underline"
          >
            Create your first theme →
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {themes.map((theme) => (
            <li
              key={theme.slug}
              className="rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/console/themes/${theme.slug}`}
                      className="font-display text-lg text-foreground transition-colors hover:text-accent"
                    >
                      {theme.name}
                    </Link>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${statusClasses[theme.status]}`}
                    >
                      {theme.status}
                    </span>
                    {theme.isActive ? (
                      <span className="rounded-full border border-primary/50 px-2.5 py-0.5 font-mono text-[11px] text-primary">
                        active
                      </span>
                    ) : null}
                    {theme.isDefault ? (
                      <span className="rounded-full border border-accent/50 px-2.5 py-0.5 font-mono text-[11px] text-accent">
                        default
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 font-mono text-xs text-muted">
                    /themes/{theme.slug} · v{theme.version}
                    {theme.publishedAt
                      ? ` · published ${theme.publishedAt.slice(0, 10)}`
                      : ""}
                  </p>
                  {theme.description ? (
                    <p className="mt-2 max-w-xl text-sm text-muted">{theme.description}</p>
                  ) : null}
                  <div className="mt-3 flex gap-1.5" aria-hidden="true">
                    {(
                      ["background", "surface", "primary", "accent", "foreground", "muted"] as const
                    ).map((key) => (
                      <span
                        key={key}
                        className="h-5 w-8 rounded-md border border-border"
                        style={{ backgroundColor: theme.tokens.colors[key] }}
                        title={theme.tokens.colors[key]}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/console/themes/${theme.slug}`}
                    className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    Edit
                  </Link>
                  {theme.status === "draft" || theme.status === "archived" ? (
                    <button
                      type="button"
                      disabled={busySlug === theme.slug}
                      onClick={() =>
                        void runAction(theme.slug, () => publishTheme(theme.slug), "Theme published")
                      }
                      className="rounded-full border border-accent/50 px-3 py-1.5 text-xs text-accent transition-colors hover:bg-accent hover:text-background disabled:opacity-50"
                    >
                      Publish
                    </button>
                  ) : null}
                  {theme.status === "published" ? (
                    <>
                      {!theme.isActive ? (
                        <button
                          type="button"
                          disabled={busySlug === theme.slug}
                          onClick={() =>
                            void runAction(theme.slug, () => setThemeActive(theme.slug), "Theme activated")
                          }
                          className="rounded-full border border-primary/50 px-3 py-1.5 text-xs text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
                        >
                          Activate
                        </button>
                      ) : null}
                      {!theme.isDefault ? (
                        <button
                          type="button"
                          disabled={busySlug === theme.slug}
                          onClick={() =>
                            void runAction(theme.slug, () => setThemeDefault(theme.slug), "Theme set as default")
                          }
                          className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                        >
                          Set default
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={busySlug === theme.slug}
                        onClick={() =>
                          void runAction(theme.slug, () => unpublishTheme(theme.slug), "Theme unpublished")
                        }
                        className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                      >
                        Unpublish
                      </button>
                      <button
                        type="button"
                        disabled={busySlug === theme.slug}
                        onClick={() =>
                          void runAction(theme.slug, () => archiveTheme(theme.slug), "Theme archived")
                        }
                        className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-amber-300/60 hover:text-amber-200 disabled:opacity-50"
                      >
                        Archive
                      </button>
                    </>
                  ) : null}
                  <button
                    type="button"
                    disabled={busySlug === theme.slug}
                    onClick={async () => {
                      setBusySlug(theme.slug);
                      try {
                        const copy = await duplicateTheme(theme.slug);
                        router.push(`/console/themes/${copy.slug}`);
                      } catch (err) {
                        const message = err instanceof ApiError ? err.message : "Duplicate failed.";
                        setError(message);
                        toast.error(message);
                        setBusySlug(null);
                      }
                    }}
                    className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                  >
                    Duplicate
                  </button>
                  {confirmDelete === theme.slug ? (
                    <button
                      type="button"
                      disabled={busySlug === theme.slug}
                      onClick={() =>
                        void runAction(
                          theme.slug,
                          async () => {
                            await deleteTheme(theme.slug);
                            setConfirmDelete(null);
                          },
                          "Theme deleted",
                        )
                      }
                      className="rounded-full border border-red-400/50 px-3 py-1.5 text-xs text-red-200 transition-colors hover:bg-red-400/10 disabled:opacity-50"
                    >
                      Confirm delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busySlug === theme.slug}
                      onClick={() => setConfirmDelete(theme.slug)}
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
