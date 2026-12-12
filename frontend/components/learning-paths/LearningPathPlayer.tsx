"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type {
  LearningAssessmentResult,
  PublicLearningPathDetail,
  PublicLearningPathItem,
  PublicLearningPathSection,
} from "@/types/learning-path";
import { trackEvent } from "@/lib/analytics";
import {
  clearLearningPathProgress,
  createInitialLearningProgress,
  nextLearningItem,
  readLearningPathProgress,
  summarizeLearningProgress,
  writeLearningPathProgress,
  type LearningPathProgress,
} from "@/lib/learning-paths/progress";
import { LearningItemContent } from "./LearningItemContent";

interface FlatItem {
  item: PublicLearningPathItem;
  section: PublicLearningPathSection;
  index: number;
}

function flatItems(path: PublicLearningPathDetail): FlatItem[] {
  const flat: FlatItem[] = [];
  let index = 0;
  for (const section of path.sections) {
    for (const item of section.items) {
      flat.push({ item, section, index });
      index += 1;
    }
  }
  return flat;
}

const ITEM_TYPE_LABELS: Record<string, string> = {
  project: "Project",
  "project-story": "Story",
  documentation: "Docs",
  architecture: "Architecture",
  "guided-tour": "Tour",
  playground: "Playground",
  "external-link": "Link",
  "custom-content": "Reading",
  "knowledge-check": "Quiz",
  "practical-exercise": "Exercise",
};

export function LearningPathPlayer({
  path,
}: {
  path: PublicLearningPathDetail;
}) {
  const items = useMemo(() => flatItems(path), [path]);
  const itemById = useMemo(
    () => new Map(items.map((entry) => [entry.item.id, entry])),
    [items],
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState<LearningPathProgress | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const startedRef = useRef(false);
  const viewedRef = useRef<string | null>(null);
  const completedSentRef = useRef(false);
  const abandonedSentRef = useRef(false);

  const meta = useCallback(
    (extra?: Record<string, string | number | boolean>) => ({
      learningPath: path.slug,
      ...extra,
    }),
    [path.slug],
  );

  // Hydrate stored progress once on mount.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const stored = readLearningPathProgress(path);
      if (stored) {
        setProgress(stored);
        if (!stored.completed) {
          if (stored.currentItemId && itemById.has(stored.currentItemId)) {
            const entry = itemById.get(stored.currentItemId)!;
            setCurrentIndex(entry.index);
          } else {
            const resume = nextLearningItem(path, stored);
            if (resume) {
              const entry = items.find(
                (e) => e.item.id === resume.itemId,
              );
              if (entry) setCurrentIndex(entry.index);
            }
          }
        }
      } else {
        setProgress(createInitialLearningProgress());
      }
      setHydrated(true);
      trackEvent({
        eventType: "learning_path_viewed",
        pagePath: `/learning-paths/${path.slug}/learn`,
        metadata: meta({ count: items.length }),
      });
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path.slug]);

  const current = items[currentIndex] ?? null;

  const persist = useCallback(
    (next: LearningPathProgress, itemId: string | null) => {
      writeLearningPathProgress(path.slug, {
        ...next,
        currentItemId: itemId,
        lastVisitedAt: new Date().toISOString(),
      });
    },
    [path.slug],
  );

  const startPath = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    trackEvent({
      eventType: "learning_path_started",
      pagePath: `/learning-paths/${path.slug}/learn`,
      metadata: meta({ count: items.length }),
    });
  }, [items.length, meta, path.slug]);

  // Item viewed analytics.
  useEffect(() => {
    if (!hydrated || !current || viewedRef.current === current.item.id) return;
    viewedRef.current = current.item.id;
    trackEvent({
      eventType: "learning_item_viewed",
      pagePath: `/learning-paths/${path.slug}/learn`,
      metadata: meta({
        itemId: current.item.id,
        sectionId: current.section.id,
        itemType: current.item.type,
        itemPosition: current.index,
        itemRequired: current.item.required,
      }),
    });
  }, [hydrated, current, meta, path.slug]);

  const goTo = useCallback(
    (index: number) => {
      if (!hydrated || index < 0 || index >= items.length) return;
      setCurrentIndex(index);
      setProgress((prev) => {
        const base = prev ?? createInitialLearningProgress();
        const next = { ...base, currentItemId: items[index]!.item.id };
        persist(next, items[index]!.item.id);
        return next;
      });
      setNavOpen(false);
    },
    [hydrated, items, persist],
  );

  const markComplete = useCallback(() => {
    if (!current || !progress) return;
    startPath();
    const already = progress.completedItemIds.includes(current.item.id);
    const completedItemIds = already
      ? progress.completedItemIds
      : [...progress.completedItemIds, current.item.id];
    const completedAt = already
      ? progress.completedAt
      : {
          ...progress.completedAt,
          [current.item.id]: new Date().toISOString(),
        };
    const skippedItemIds = progress.skippedItemIds.filter(
      (id) => id !== current.item.id,
    );
    const summary = summarizeLearningProgress(path, {
      ...progress,
      completedItemIds,
      skippedItemIds,
    });
    const next: LearningPathProgress = {
      ...progress,
      completedItemIds,
      skippedItemIds,
      completedAt,
      completed: summary.isComplete,
      lastVisitedAt: new Date().toISOString(),
    };
    setProgress(next);
    persist(next, current.item.id);
    if (!already) {
      trackEvent({
        eventType: "learning_item_completed",
        pagePath: `/learning-paths/${path.slug}/learn`,
        metadata: meta({
          itemId: current.item.id,
          sectionId: current.section.id,
          itemType: current.item.type,
          itemPosition: current.index,
          completionPercentage: summary.percent,
        }),
      });
    }
    if (summary.isComplete && !completedSentRef.current) {
      completedSentRef.current = true;
      trackEvent({
        eventType: "learning_path_completed",
        pagePath: `/learning-paths/${path.slug}/learn`,
        metadata: meta({ count: items.length }),
      });
    }
  }, [
    current,
    progress,
    path,
    startPath,
    persist,
    meta,
    items.length,
  ]);

  const skipItem = useCallback(() => {
    if (!current || !progress || current.item.required) return;
    const skippedItemIds = progress.skippedItemIds.includes(current.item.id)
      ? progress.skippedItemIds
      : [...progress.skippedItemIds, current.item.id];
    const completedItemIds = progress.completedItemIds.filter(
      (id) => id !== current.item.id,
    );
    const next: LearningPathProgress = {
      ...progress,
      skippedItemIds,
      completedItemIds,
      lastVisitedAt: new Date().toISOString(),
    };
    setProgress(next);
    persist(next, current.item.id);
    trackEvent({
      eventType: "learning_item_skipped",
      pagePath: `/learning-paths/${path.slug}/learn`,
      metadata: meta({
        itemId: current.item.id,
        sectionId: current.section.id,
        itemType: current.item.type,
        itemPosition: current.index,
      }),
    });
    if (currentIndex < items.length - 1) goTo(currentIndex + 1);
  }, [current, progress, currentIndex, items.length, persist, meta, path.slug, goTo]);

  const next = useCallback(() => {
    startPath();
    if (current && progress && !progress.completedItemIds.includes(current.item.id)) {
      markComplete();
    }
    if (currentIndex < items.length - 1) goTo(currentIndex + 1);
  }, [startPath, current, progress, markComplete, currentIndex, items.length, goTo]);

  const prev = useCallback(() => {
    if (currentIndex > 0) goTo(currentIndex - 1);
  }, [currentIndex, goTo]);

  const restart = useCallback(() => {
    if (!progress) return;
    trackEvent({
      eventType: "learning_path_restarted",
      pagePath: `/learning-paths/${path.slug}/learn`,
      metadata: meta({}),
    });
    const fresh = createInitialLearningProgress();
    setProgress(fresh);
    setCurrentIndex(0);
    persist(fresh, items[0]?.item.id ?? null);
    completedSentRef.current = false;
    abandonedSentRef.current = false;
    viewedRef.current = null;
  }, [progress, persist, meta, items, path.slug]);

  const resetProgress = useCallback(() => {
    clearLearningPathProgress(path.slug);
    const fresh = createInitialLearningProgress();
    setProgress(fresh);
    setCurrentIndex(0);
    setConfirmReset(false);
    persist(fresh, items[0]?.item.id ?? null);
    completedSentRef.current = false;
    abandonedSentRef.current = false;
    viewedRef.current = null;
  }, [path.slug, persist, items]);

  const onAssessmentResult = useCallback(
    (result: LearningAssessmentResult) => {
      setProgress((prev) => {
        if (!prev || !current) return prev;
        const best = Math.max(
          prev.assessmentScores[current.item.id] ?? 0,
          result.percent,
        );
        const nextProgress: LearningPathProgress = {
          ...prev,
          assessmentScores: {
            ...prev.assessmentScores,
            [current.item.id]: best,
          },
          lastVisitedAt: new Date().toISOString(),
        };
        persist(nextProgress, current.item.id);
        return nextProgress;
      });
    },
    [current, persist],
  );

  const onResourceOpen = useCallback(() => {
    if (!current) return;
    trackEvent({
      eventType: "learning_item_viewed",
      pagePath: `/learning-paths/${path.slug}/learn`,
      metadata: meta({
        itemId: current.item.id,
        sectionId: current.section.id,
        itemType: current.item.type,

      }),
    });
  }, [current, meta, path.slug]);

  // Abandoned event on pagehide/unmount (once per mount, only if started).
  useEffect(() => {
    const handler = () => {
      if (
        progress &&
        !progress.completed &&
        !abandonedSentRef.current &&
        startedRef.current
      ) {
        abandonedSentRef.current = true;
        const summary = summarizeLearningProgress(path, progress);
        trackEvent({
          eventType: "learning_path_abandoned",
          pagePath: `/learning-paths/${path.slug}/learn`,
          metadata: meta({
            ...(current ? { itemId: current.item.id } : {}),
            itemPosition: currentIndex,
            completedItems: progress.completedItemIds.length,
            completionPercentage: summary.percent,
          }),
        });
      }
    };
    window.addEventListener("pagehide", handler);
    return () => {
      window.removeEventListener("pagehide", handler);
      handler();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, currentIndex, path.slug]);

  // Keyboard navigation.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        prev();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  if (!hydrated || !current || !progress) {
    return (
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)_280px]">
        <div className="hidden rounded-2xl border border-border bg-surface/60 p-4 lg:block">
          <div className="h-4 w-24 animate-pulse rounded bg-raised" />
          <div className="mt-4 space-y-2">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-8 animate-pulse rounded bg-raised" />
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

  const summary = summarizeLearningProgress(path, progress);
  const done = new Set([
    ...progress.completedItemIds,
    ...progress.skippedItemIds,
  ]);
  const currentDone = progress.completedItemIds.includes(current.item.id);
  const isLast = currentIndex === items.length - 1;

  const navButton = (entry: FlatItem) => {
    const isCompleted = progress.completedItemIds.includes(entry.item.id);
    const isSkipped = progress.skippedItemIds.includes(entry.item.id);
    const active = entry.index === currentIndex;
    return (
      <li key={entry.item.id}>
        <button
          type="button"
          onClick={() => goTo(entry.index)}
          aria-current={active ? "step" : undefined}
          className={`flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
            active
              ? "bg-accent/10 text-foreground"
              : "text-muted hover:bg-raised/60 hover:text-foreground"
          }`}
        >
          <span
            aria-hidden="true"
            className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-[10px] ${
              isCompleted
                ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300"
                : isSkipped
                  ? "border-border text-muted line-through"
                  : active
                    ? "border-accent text-accent"
                    : "border-border text-muted"
            }`}
          >
            {isCompleted ? "✓" : isSkipped ? "–" : entry.index + 1}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">
              {entry.item.title}
            </span>
            <span className="block truncate text-[11px] text-muted">
              {ITEM_TYPE_LABELS[entry.item.type] ?? entry.item.type}
              {!entry.item.required ? " · Optional" : ""}
              {!entry.item.available ? " · Unavailable" : ""}
            </span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)_280px]">
      {/* Section + item navigation — desktop */}
      <nav aria-label="Learning path contents" className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100vh-8rem)] space-y-4 overflow-y-auto rounded-2xl border border-border bg-surface/60 p-3">
          {path.sections.map((section) => {
            const sectionItems = items.filter(
              (entry) => entry.section.id === section.id,
            );
            const sectionDone = sectionItems.filter((entry) =>
              done.has(entry.item.id),
            ).length;
            return (
              <div key={section.id}>
                <p className="px-2 pb-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                  {section.title}
                  <span className="ml-1.5 normal-case tracking-normal">
                    {sectionDone}/{sectionItems.length}
                  </span>
                </p>
                <ol className="space-y-1">
                  {sectionItems.map(navButton)}
                </ol>
              </div>
            );
          })}
        </div>
      </nav>

      {/* Mobile navigation */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setNavOpen((v) => !v)}
          aria-expanded={navOpen}
          className="flex w-full items-center justify-between rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm font-medium text-foreground"
        >
          <span>
            Item {currentIndex + 1} of {items.length} — {current.section.title}
          </span>
          <span aria-hidden="true">{navOpen ? "▴" : "▾"}</span>
        </button>
        {navOpen ? (
          <div className="mt-2 max-h-80 space-y-4 overflow-y-auto rounded-xl border border-border bg-surface/60 p-3">
            {path.sections.map((section) => (
              <div key={section.id}>
                <p className="px-2 pb-1 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                  {section.title}
                </p>
                <ol className="space-y-1">
                  {items
                    .filter((entry) => entry.section.id === section.id)
                    .map(navButton)}
                </ol>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Current item */}
      <article
        aria-live="polite"
        className="min-w-0 rounded-2xl border border-border bg-surface/70 p-6 sm:p-8"
      >
        <header>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
            {current.section.title} · Item {current.index + 1} of {items.length}
            {current.item.required ? "" : " · Optional"}
          </p>
          <h1 className="mt-3 text-2xl font-medium leading-9 text-foreground">
            {current.item.title}
          </h1>
        </header>

        {!current.item.available ? (
          <aside className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-400/5 px-5 py-4 text-sm leading-6 text-foreground/90">
            This item references content that is currently unavailable.
            {current.item.unavailableReason
              ? ` ${current.item.unavailableReason}`
              : ""}
          </aside>
        ) : (
          <LearningItemContent
            pathSlug={path.slug}
            item={current.item}
            completed={currentDone}
            onComplete={markComplete}
            onAssessmentResult={onAssessmentResult}
            onResourceOpen={onResourceOpen}
          />
        )}

        {/* Progress bar */}
        <div className="mt-8">
          <div
            role="progressbar"
            aria-valuenow={summary.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Learning path progress"
            className="h-1.5 w-full overflow-hidden rounded-full bg-raised"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${summary.percent}%` }}
            />
          </div>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            {summary.percent}% complete · {summary.requiredCompleted}/
            {summary.requiredTotal} required items
          </p>
        </div>

        {/* Controls */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={prev}
            disabled={currentIndex === 0}
            className="rounded-full border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Previous
          </button>
          <button
            type="button"
            onClick={next}
            className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90"
          >
            {isLast ? "Finish" : "Next →"}
          </button>
          {!currentDone ? (
            <button
              type="button"
              onClick={markComplete}
              className="rounded-full border border-border px-5 py-2.5 text-sm text-muted transition-colors hover:border-emerald-400/50 hover:text-emerald-300"
            >
              Mark complete
            </button>
          ) : null}
          {!current.item.required && !progress.skippedItemIds.includes(current.item.id) ? (
            <button
              type="button"
              onClick={skipItem}
              className="rounded-full border border-border px-5 py-2.5 text-sm text-muted transition-colors hover:border-amber-400/50 hover:text-amber-300"
            >
              Skip item
            </button>
          ) : null}
        </div>

        {summary.isComplete ? (
          <div className="mt-8 rounded-2xl border border-emerald-400/30 bg-emerald-400/5 px-6 py-6">
            <div className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-400/15 text-lg text-emerald-300"
              >
                ✓
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-medium text-foreground">
                  Path complete
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  You finished {path.title} — {summary.completedCount} items
                  completed
                  {summary.skippedCount > 0
                    ? `, ${summary.skippedCount} skipped`
                    : ""}
                  .
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/learning-paths/${path.slug}`}
                    className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90"
                  >
                    Back to overview
                  </Link>
                  <button
                    type="button"
                    onClick={restart}
                    className="rounded-full border border-border px-5 py-2.5 text-sm text-muted transition-colors hover:border-accent hover:text-foreground"
                  >
                    Restart path
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </article>

      {/* Context panel */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 space-y-4">
          <div className="rounded-2xl border border-border bg-surface/60 p-5">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
              About this item
            </h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Type</dt>
                <dd className="text-foreground">
                  {ITEM_TYPE_LABELS[current.item.type] ?? current.item.type}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Required</dt>
                <dd className="text-foreground">
                  {current.item.required ? "Yes" : "Optional"}
                </dd>
              </div>
              {current.item.estimatedDurationMinutes ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Est. time</dt>
                  <dd className="text-foreground">
                    ~{current.item.estimatedDurationMinutes} min
                  </dd>
                </div>
              ) : null}
              {current.item.resource.projectTitle ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Project</dt>
                  <dd className="truncate text-foreground">
                    {current.item.resource.projectTitle}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>

          <div className="rounded-2xl border border-border bg-surface/60 p-5">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
              Path progress
            </h2>
            <div className="mt-3">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-raised">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${summary.percent}%` }}
                />
              </div>
              <p className="mt-2 font-mono text-[11px] text-muted">
                {summary.completedCount + summary.skippedCount}/
                {summary.totalItems} items · {summary.percent}%
              </p>
            </div>
            <div className="mt-4 space-y-2 border-t border-border pt-4">
              <button
                type="button"
                onClick={restart}
                className="w-full rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-foreground"
              >
                Restart path
              </button>
              {confirmReset ? (
                <div className="rounded-xl border border-red-400/30 bg-red-400/5 p-3">
                  <p className="text-xs leading-5 text-foreground/90">
                    Clear all saved progress for this path?
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={resetProgress}
                      className="rounded-full bg-red-400/80 px-3 py-1.5 text-xs font-medium text-background"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-full border border-border px-3 py-1.5 text-xs text-muted"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-red-400/50 hover:text-red-300"
                >
                  Reset progress
                </button>
              )}
              <Link
                href={`/learning-paths/${path.slug}`}
                className="block w-full rounded-full border border-border px-4 py-2 text-center text-sm text-muted transition-colors hover:border-accent hover:text-foreground"
              >
                Exit to overview
              </Link>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
