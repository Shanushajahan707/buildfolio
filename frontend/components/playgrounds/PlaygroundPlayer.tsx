"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { PublicPlaygroundDetail } from "@/types/playground";
import { trackEvent } from "@/lib/analytics";
import {
  clearPlaygroundState,
  createInitialProgress,
  readPlaygroundProgress,
  writePlaygroundProgress,
  type PlaygroundProgress,
} from "@/lib/playgrounds/state";
import { PlaygroundModuleView } from "./modules";
import { PLAYGROUND_TYPE_LABELS } from "./PlaygroundCards";
import { DemoBadge, moduleButtonCls } from "./modules/shared";

export function PlaygroundPlayer({
  projectSlug,
  playground,
}: {
  projectSlug: string;
  playground: PublicPlaygroundDetail;
}) {
  const modules = useMemo(() => playground.modules, [playground.modules]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState<PlaygroundProgress | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const startedRef = useRef(false);
  const lastViewedRef = useRef<string | null>(null);
  const exitedSentRef = useRef(false);
  const projectHref = `/projects/${projectSlug}`;
  const listHref = `${projectHref}/playgrounds`;

  useEffect(() => {
    const id = window.setTimeout(() => {
      const stored = readPlaygroundProgress(
        projectSlug,
        playground.slug,
        modules,
      );
      setProgress(stored ?? createInitialProgress());
      if (stored?.currentModuleId) {
        const index = modules.findIndex(
          (m) => m.id === stored.currentModuleId,
        );
        if (index >= 0) setCurrentIndex(index);
      }
      setHydrated(true);
      trackEvent({
        eventType: "playground_viewed",
        projectSlug,
        metadata: {
          playground: playground.slug,
          playgroundType: playground.playgroundType,
          moduleCount: modules.length,
        },
      });
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectSlug, playground.slug]);

  const currentModule = modules[currentIndex] ?? null;

  const persist = useCallback(
    (next: PlaygroundProgress, moduleId: string | null) => {
      writePlaygroundProgress(projectSlug, playground.slug, {
        ...next,
        currentModuleId: moduleId,
        lastVisitedAt: new Date().toISOString(),
      });
    },
    [projectSlug, playground.slug],
  );

  const metadata = useCallback(
    (extra?: Record<string, string | number | boolean>) => ({
      playground: playground.slug,
      playgroundType: playground.playgroundType,
      project: projectSlug,
      ...extra,
    }),
    [playground.slug, playground.playgroundType, projectSlug],
  );

  useEffect(() => {
    if (!hydrated || !currentModule || lastViewedRef.current === currentModule.id) {
      return;
    }
    lastViewedRef.current = currentModule.id;
    if (!startedRef.current) {
      startedRef.current = true;
      trackEvent({
        eventType: "playground_started",
        projectSlug,
        metadata: metadata({ moduleCount: modules.length }),
      });
    }
    trackEvent({
      eventType: "playground_module_viewed",
      projectSlug,
      metadata: metadata({
        moduleId: currentModule.id,
        moduleType: currentModule.type,
        moduleIndex: currentIndex,
      }),
    });
  }, [hydrated, currentModule, currentIndex, projectSlug, metadata, modules.length]);

  const goTo = useCallback(
    (index: number) => {
      if (!hydrated || index < 0 || index >= modules.length) return;
      setCurrentIndex(index);
      setProgress((prev) => {
        const base = prev ?? createInitialProgress();
        const next = { ...base, currentModuleId: modules[index]!.id };
        persist(next, modules[index]!.id);
        return next;
      });
      setNavOpen(false);
    },
    [hydrated, modules, persist],
  );

  const markModuleComplete = useCallback(() => {
    if (!currentModule || !progress) return;
    const already = progress.completedModuleIds.includes(currentModule.id);
    const completedModuleIds = already
      ? progress.completedModuleIds
      : [...progress.completedModuleIds, currentModule.id];
    const next: PlaygroundProgress = {
      ...progress,
      completedModuleIds,
      currentModuleId: currentModule.id,
      lastVisitedAt: new Date().toISOString(),
    };
    setProgress(next);
    persist(next, currentModule.id);
    if (!already) {
      trackEvent({
        eventType: "playground_module_completed",
        projectSlug,
        metadata: metadata({
          moduleId: currentModule.id,
          moduleType: currentModule.type,
          moduleIndex: currentIndex,
          completionPercentage: Math.round(
            (completedModuleIds.length / Math.max(modules.length, 1)) * 100,
          ),
        }),
      });
    }
  }, [currentModule, progress, projectSlug, metadata, persist, currentIndex, modules.length]);

  const handleInteraction = useCallback(
    (category: string) => {
      if (!currentModule) return;
      trackEvent({
        eventType: "playground_interaction",
        projectSlug,
        metadata: metadata({
          moduleId: currentModule.id,
          moduleType: currentModule.type,
          category,
        }),
      });
    },
    [currentModule, projectSlug, metadata],
  );

  const handleModuleCompleted = useCallback(() => {
    markModuleComplete();
  }, [markModuleComplete]);

  const resetPlayground = useCallback(() => {
    clearPlaygroundState(
      projectSlug,
      playground.slug,
      modules.map((m) => m.id),
    );
    // API playground editor state uses its own key — clear it too.
    for (const moduleEntry of modules) {
      if (moduleEntry.type === "api-playground") {
        try {
          window.localStorage.removeItem(
            `pu-playground-api:${projectSlug}:${playground.slug}:${moduleEntry.id}`,
          );
        } catch {
          // Ignore.
        }
      }
    }
    const fresh = createInitialProgress();
    setProgress(fresh);
    setCurrentIndex(0);
    setConfirmReset(false);
    setResetCount((count) => count + 1);
    persist(fresh, modules[0]?.id ?? null);
    lastViewedRef.current = null;
    trackEvent({
      eventType: "playground_reset",
      projectSlug,
      metadata: metadata({ moduleCount: modules.length }),
    });
  }, [projectSlug, playground.slug, modules, persist, metadata]);

  const exitPlayground = useCallback(() => {
    if (progress && !exitedSentRef.current && startedRef.current) {
      exitedSentRef.current = true;
      trackEvent({
        eventType: "playground_exited",
        projectSlug,
        metadata: metadata({
          ...(currentModule ? { moduleId: currentModule.id } : {}),
          moduleIndex: currentIndex,
          completedModules: progress.completedModuleIds.length,
          completionPercentage: Math.round(
            (progress.completedModuleIds.length /
              Math.max(modules.length, 1)) *
              100,
          ),
        }),
      });
    }
  }, [progress, currentModule, currentIndex, modules.length, projectSlug, metadata]);

  useEffect(() => {
    const handler = () => exitPlayground();
    window.addEventListener("pagehide", handler);
    return () => {
      window.removeEventListener("pagehide", handler);
      handler();
    };
  }, [exitPlayground]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(currentIndex + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(currentIndex - 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, currentIndex]);

  const completedCount = progress?.completedModuleIds.length ?? 0;
  const progressPercent = Math.round(
    (completedCount / Math.max(modules.length, 1)) * 100,
  );

  if (!hydrated || !currentModule || !progress) {
    return (
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)_300px]">
        <div className="hidden rounded-2xl border border-border bg-surface/60 p-4 lg:block">
          <div className="h-4 w-24 animate-pulse rounded bg-raised" />
          <div className="mt-4 space-y-2">
            {modules.map((_, i) => (
              <div key={i} className="h-10 animate-pulse rounded bg-raised" />
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-surface/60 p-8">
          <div className="h-6 w-48 animate-pulse rounded bg-raised" />
          <div className="mt-4 h-4 w-full animate-pulse rounded bg-raised" />
          <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-raised" />
        </div>
      </div>
    );
  }

  const moduleNavItem = (moduleEntry: (typeof modules)[number], index: number) => {
    const done = progress.completedModuleIds.includes(moduleEntry.id);
    const active = index === currentIndex;
    return (
      <li key={moduleEntry.id}>
        <button
          type="button"
          onClick={() => goTo(index)}
          aria-current={active ? "step" : undefined}
          className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
            active
              ? "bg-accent/10 text-foreground"
              : "text-muted hover:bg-raised/60 hover:text-foreground"
          }`}
        >
          <span
            aria-hidden="true"
            className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-[10px] ${
              done
                ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300"
                : active
                  ? "border-accent text-accent"
                  : "border-border text-muted"
            }`}
          >
            {done ? "✓" : index + 1}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">
              {moduleEntry.title}
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
              {PLAYGROUND_TYPE_LABELS[moduleEntry.type]}
            </span>
          </span>
        </button>
      </li>
    );
  };

  const instructionsPanel = (className: string) => (
    <div className={className}>
      <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
        Instructions
      </h3>
      {currentModule.instructions ? (
        <p className="mt-3 whitespace-pre-line text-sm leading-6 text-foreground/90">
          {currentModule.instructions}
        </p>
      ) : playground.description ? (
        <p className="mt-3 text-sm leading-6 text-muted">
          {playground.description}
        </p>
      ) : (
        <p className="mt-3 text-sm leading-6 text-muted">
          Explore the module, then mark it complete or move to the next one.
          Everything here is simulated demo data.
        </p>
      )}
      {playground.demoNotice ? (
        <p className="mt-4 rounded-xl border border-border bg-background/60 px-3 py-2 text-xs leading-5 text-muted">
          {playground.demoNotice}
        </p>
      ) : null}
      <dl className="mt-5 space-y-1.5 border-t border-border pt-4 text-xs">
        <div className="flex justify-between">
          <dt className="text-muted">Type</dt>
          <dd className="text-foreground">
            {PLAYGROUND_TYPE_LABELS[playground.playgroundType]}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Modules</dt>
          <dd className="text-foreground">{modules.length}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">State</dt>
          <dd className="text-foreground">Saved on this device</dd>
        </div>
      </dl>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)_300px]">
      <nav aria-label="Playground modules" className="hidden lg:block">
        <div className="sticky top-24 rounded-2xl border border-border bg-surface/60 p-3">
          <p className="px-2 pb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            {playground.title}
          </p>
          <ol className="space-y-1">{modules.map(moduleNavItem)}</ol>
        </div>
      </nav>

      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setNavOpen((v) => !v)}
          aria-expanded={navOpen}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm font-medium text-foreground"
        >
          <span className="min-w-0 flex-1 truncate text-left">
            Module {currentIndex + 1} of {modules.length} — {currentModule.title}
          </span>
          <span aria-hidden="true" className="shrink-0">{navOpen ? "▴" : "▾"}</span>
        </button>
        {navOpen ? (
          <ol className="mt-2 max-h-72 space-y-1 overflow-y-auto rounded-xl border border-border bg-surface/60 p-2">
            {modules.map(moduleNavItem)}
          </ol>
        ) : null}
      </div>

      <article aria-live="polite" className="min-w-0">
        <header className="relative overflow-hidden rounded-2xl border border-border bg-surface/70 p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-accent/10 blur-3xl"
          />
          <div className="relative flex flex-wrap items-center gap-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
              Module {currentIndex + 1} of {modules.length}
            </p>
            <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
              {PLAYGROUND_TYPE_LABELS[currentModule.type]}
            </span>
          </div>
          <h2 className="relative mt-3 text-2xl font-medium leading-9 text-foreground">
            {currentModule.title}
          </h2>
          {currentModule.description ? (
            <p className="relative mt-2 text-base leading-7 text-muted">
              {currentModule.description}
            </p>
          ) : null}
          <div className="relative mt-4">
            <DemoBadge />
          </div>
        </header>

        <div className="mt-6">
          <PlaygroundModuleView
            key={`${currentModule.id}:${resetCount}`}
            projectSlug={projectSlug}
            playgroundSlug={playground.slug}
            module={currentModule}
            onInteraction={handleInteraction}
            onCompleted={handleModuleCompleted}
          />
        </div>

        <div className="mt-6 lg:hidden">
          {instructionsPanel(
            "rounded-2xl border border-border bg-surface/60 p-5",
          )}
        </div>

        <div className="mt-6">
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Playground progress"
            className="h-1.5 w-full overflow-hidden rounded-full bg-raised"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            {progressPercent}% complete · {completedCount} of {modules.length}{" "}
            modules done
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => goTo(currentIndex - 1)}
            disabled={currentIndex === 0}
            className={moduleButtonCls}
          >
            ← Previous module
          </button>
          <button
            type="button"
            onClick={() => goTo(currentIndex + 1)}
            disabled={currentIndex === modules.length - 1}
            className={moduleButtonCls}
          >
            Next module →
          </button>
          {!progress.completedModuleIds.includes(currentModule.id) ? (
            <button
              type="button"
              onClick={markModuleComplete}
              className={`${moduleButtonCls} border-emerald-400/40 text-emerald-300 hover:border-emerald-400/60`}
            >
              Mark module complete
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className={`${moduleButtonCls} ml-auto text-xs`}
          >
            Reset playground
          </button>
        </div>

        {confirmReset ? (
          <div
            role="alertdialog"
            aria-label="Reset playground"
            className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-400/5 p-5"
          >
            <p className="text-sm font-medium text-foreground">
              Reset this playground?
            </p>
            <p className="mt-1 text-sm leading-6 text-muted">
              All demo state — carts, filters, checklist progress, and saved
              positions — will be cleared. This cannot be undone.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={resetPlayground}
                className="rounded-full bg-amber-400 px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
              >
                Yes, reset everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className={moduleButtonCls}
              >
                Keep my progress
              </button>
            </div>
          </div>
        ) : null}

        <p className="mt-6 text-sm">
          <Link
            href={listHref}
            className="text-muted transition-colors hover:text-accent"
          >
            ← All playgrounds
          </Link>
          <span className="mx-3 text-border" aria-hidden="true">
            ·
          </span>
          <Link
            href={projectHref}
            onClick={exitPlayground}
            className="text-muted transition-colors hover:text-accent"
          >
            Back to {playground.projectTitle}
          </Link>
        </p>
      </article>

      <aside className="hidden lg:block">
        <div className="sticky top-24">
          {instructionsPanel(
            "rounded-2xl border border-border bg-surface/60 p-5",
          )}
        </div>
      </aside>
    </div>
  );
}
