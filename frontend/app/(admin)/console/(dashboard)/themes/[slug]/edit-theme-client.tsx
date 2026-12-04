"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AdminTheme } from "@/types/admin";
import {
  ApiError,
  archiveTheme,
  deleteTheme,
  duplicateTheme,
  getTheme,
  publishTheme,
  setThemeActive,
  setThemeDefault,
  unpublishTheme,
} from "@/lib/admin/client";
import { ThemeEditorForm } from "@/components/admin/ThemeEditorForm";
import { useToast } from "@/components/admin/toast";

export default function EditThemePage() {
  const toast = useToast();
  const params = useParams<{ slug: string }>();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const router = useRouter();

  const [theme, setTheme] = useState<AdminTheme | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const data = await getTheme(slug);
        if (active) {
          setTheme(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiError ? err.message : "Failed to load theme.");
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
    action: () => Promise<AdminTheme | void>,
    successMessage: string,
    redirect = false,
  ) {
    setBusy(true);
    setActionError(null);
    try {
      const result = await action();
      if (result && typeof result === "object" && "slug" in result) {
        setTheme(result as AdminTheme);
      } else {
        setTheme(await getTheme(slug));
      }
      toast.success(successMessage);
      if (redirect) {
        router.push("/console/themes");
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
    return <p className="font-mono text-sm text-muted">Loading theme…</p>;
  }

  if (error || !theme) {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error ?? "Theme not found."}
        </p>
        <Link href="/console/themes" className="text-sm text-muted transition-colors hover:text-accent">
          ← Back to themes
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/console/themes" className="text-sm text-muted transition-colors hover:text-accent">
            ← Themes
          </Link>
          <h1 className="mt-2 font-display text-3xl text-foreground">{theme.name}</h1>
          <p className="mt-1 font-mono text-xs text-muted">
            /themes/{theme.slug} · {theme.status}
            {theme.isActive ? " · active" : ""}
            {theme.isDefault ? " · default" : ""} · v{theme.version}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {theme.status === "draft" || theme.status === "archived" ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction(() => publishTheme(theme.slug), "Theme published")}
              className="rounded-full border border-accent/50 px-4 py-1.5 text-xs text-accent transition-colors hover:bg-accent hover:text-background disabled:opacity-50"
            >
              Publish
            </button>
          ) : null}
          {theme.status === "published" ? (
            <>
              {!theme.isActive ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runAction(() => setThemeActive(theme.slug), "Theme activated")}
                  className="rounded-full border border-primary/50 px-4 py-1.5 text-xs text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
                >
                  Activate
                </button>
              ) : null}
              {!theme.isDefault ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runAction(() => setThemeDefault(theme.slug), "Theme set as default")}
                  className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                >
                  Set default
                </button>
              ) : null}
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAction(() => unpublishTheme(theme.slug), "Theme unpublished")}
                className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
              >
                Unpublish
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAction(() => archiveTheme(theme.slug), "Theme archived")}
                className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-amber-300/60 hover:text-amber-200 disabled:opacity-50"
              >
                Archive
              </button>
            </>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setActionError(null);
              try {
                const copy = await duplicateTheme(theme.slug);
                router.push(`/console/themes/${copy.slug}`);
              } catch (err) {
                const message = err instanceof ApiError ? err.message : "Duplicate failed.";
                setActionError(message);
                toast.error(message);
                setBusy(false);
              }
            }}
            className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
          >
            Duplicate
          </button>
          {confirmDelete ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runAction(() => deleteTheme(theme.slug), "Theme deleted", true)
              }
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

      <ThemeEditorForm key={theme.updatedAt} mode="edit" theme={theme} />
    </div>
  );
}
