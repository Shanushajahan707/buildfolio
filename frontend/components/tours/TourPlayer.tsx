"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { PublicTourDetail, PublicTourStep } from "@/types/tour";
import { trackEvent } from "@/lib/analytics";
import {
  clearTourProgress,
  createInitialProgress,
  readTourProgress,
  writeTourProgress,
  type TourProgress,
} from "@/lib/tours/progress";
import { TourStepContentBlocks } from "./StepContent";
import { StepPreview } from "./StepPreview";
import {
  formatTourDuration,
  TOUR_AUDIENCE_LABELS,
  TOUR_DIFFICULTY_LABELS,
} from "./TourCards";

function stepDuration(step: PublicTourStep): number {
  return step.estimatedDurationMinutes ?? 3;
}

export function TourPlayer({
  projectSlug,
  tour,
}: {
  projectSlug: string;
  tour: PublicTourDetail;
}) {
  const steps = useMemo(() => tour.steps, [tour.steps]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState<TourProgress | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const startedRef = useRef(false);
  const lastViewedRef = useRef<string | null>(null);
  const abandonedSentRef = useRef(false);
  const completedSentRef = useRef(false);
  const projectHref = `/projects/${projectSlug}`;
  const exitHref = `${projectHref}#guided-tours-heading`;

  // Hydrate stored progress once on mount (deferred — localStorage is
  // client-only, so this must not run during render).
  useEffect(() => {
    const id = window.setTimeout(() => {
      const stored = readTourProgress(projectSlug, tour.slug, steps);
      if (stored) {
        setProgress(stored);
        if (stored.completed) {
          // Finished tours restart at the beginning on revisit.
          setCurrentIndex(0);
        } else if (stored.currentStepId) {
          const index = steps.findIndex((s) => s.id === stored.currentStepId);
          if (index >= 0) setCurrentIndex(index);
        } else {
          // Resume at first incomplete step.
          const firstIncomplete = steps.findIndex(
            (s) =>
              !stored.completedStepIds.includes(s.id) &&
              !stored.skippedStepIds.includes(s.id),
          );
          if (firstIncomplete >= 0) setCurrentIndex(firstIncomplete);
        }
      } else {
        setProgress(createInitialProgress());
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectSlug, tour.slug]);

  const currentStep = steps[currentIndex] ?? null;

  const persist = useCallback(
    (next: TourProgress, stepId: string | null) => {
      writeTourProgress(projectSlug, tour.slug, {
        ...next,
        currentStepId: stepId,
        lastVisitedAt: new Date().toISOString(),
      });
    },
    [projectSlug, tour.slug],
  );

  const metadata = useCallback(
    (extra?: Record<string, string | number | boolean>) => ({
      tour: tour.slug,
      project: projectSlug,
      ...extra,
    }),
    [tour.slug, projectSlug],
  );

  // Step viewed analytics (deduped per step id per mount).
  useEffect(() => {
    if (!hydrated || !currentStep || lastViewedRef.current === currentStep.id) {
      return;
    }
    lastViewedRef.current = currentStep.id;
    trackEvent({
      eventType: "tour_step_viewed",
      projectSlug,
      metadata: metadata({
        stepId: currentStep.id,
        stepIndex: currentIndex,
        stepType: currentStep.target.type,
        targetType: currentStep.target.type,
      }),
    });
  }, [hydrated, currentStep, currentIndex, projectSlug, metadata]);

  const goTo = useCallback(
    (index: number) => {
      if (!hydrated || index < 0 || index >= steps.length) return;
      setCurrentIndex(index);
      setProgress((prev) => {
        const base = prev ?? createInitialProgress();
        const next = { ...base, currentStepId: steps[index]!.id };
        persist(next, steps[index]!.id);
        return next;
      });
      setNavOpen(false);
    },
    [hydrated, steps, persist],
  );

  const startTour = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    trackEvent({
      eventType: "tour_started",
      projectSlug,
      metadata: metadata({ stepCount: steps.length }),
    });
  }, [projectSlug, metadata, steps.length]);

  const markComplete = useCallback(() => {
    if (!currentStep || !progress) return;
    startTour();
    const already = progress.completedStepIds.includes(currentStep.id);
    const completedStepIds = already
      ? progress.completedStepIds
      : [...progress.completedStepIds, currentStep.id];
    const allDone = steps.every(
      (s) =>
        completedStepIds.includes(s.id) ||
        progress.skippedStepIds.includes(s.id) ||
        s.optional,
    );
    const next: TourProgress = {
      ...progress,
      completedStepIds,
      currentStepId: currentStep.id,
      completed: allDone,
      lastVisitedAt: new Date().toISOString(),
    };
    setProgress(next);
    persist(next, currentStep.id);
    if (!already) {
      trackEvent({
        eventType: "tour_step_completed",
        projectSlug,
        metadata: metadata({
          stepId: currentStep.id,
          stepIndex: currentIndex,
          targetType: currentStep.target.type,
        }),
      });
    }
    if (allDone && !completedSentRef.current) {
      completedSentRef.current = true;
      trackEvent({
        eventType: "tour_completed",
        projectSlug,
        metadata: metadata({ stepCount: steps.length }),
      });
    }
  }, [
    currentStep,
    progress,
    steps,
    currentIndex,
    projectSlug,
    metadata,
    persist,
    startTour,
  ]);

  const skipStep = useCallback(() => {
    if (!currentStep || !progress || !currentStep.optional) return;
    const skippedStepIds = progress.skippedStepIds.includes(currentStep.id)
      ? progress.skippedStepIds
      : [...progress.skippedStepIds, currentStep.id];
    const next: TourProgress = {
      ...progress,
      skippedStepIds,
      lastVisitedAt: new Date().toISOString(),
    };
    setProgress(next);
    persist(next, currentStep.id);
    if (currentIndex < steps.length - 1) goTo(currentIndex + 1);
  }, [currentStep, progress, currentIndex, steps.length, persist, goTo]);

  const next = useCallback(() => {
    startTour();
    if (currentStep && progress) {
      markComplete();
    }
    if (currentIndex < steps.length - 1) goTo(currentIndex + 1);
  }, [startTour, currentStep, progress, markComplete, currentIndex, steps.length, goTo]);

  const prev = useCallback(() => {
    if (currentIndex > 0) goTo(currentIndex - 1);
  }, [currentIndex, goTo]);

  const restart = useCallback(() => {
    if (!progress) return;
    trackEvent({
      eventType: "tour_restarted",
      projectSlug,
      metadata: metadata({}),
    });
    const fresh = createInitialProgress();
    setProgress(fresh);
    setCurrentIndex(0);
    persist(fresh, steps[0]?.id ?? null);
    completedSentRef.current = false;
    abandonedSentRef.current = false;
    lastViewedRef.current = null;
  }, [progress, projectSlug, metadata, persist, steps]);

  const exitTour = useCallback(() => {
    if (progress && !progress.completed && !abandonedSentRef.current) {
      abandonedSentRef.current = true;
      const completedCount = progress.completedStepIds.length;
      trackEvent({
        eventType: "tour_abandoned",
        projectSlug,
        metadata: metadata({
          ...(currentStep ? { stepId: currentStep.id } : {}),
          stepIndex: currentIndex,
          completedSteps: completedCount,
          completionPercentage: Math.round(
            (completedCount / Math.max(steps.length, 1)) * 100,
          ),
        }),
      });
    }
  }, [progress, currentStep, projectSlug, metadata, currentIndex, steps.length]);

  const resetProgress = useCallback(() => {
    clearTourProgress(projectSlug, tour.slug);
    const fresh = createInitialProgress();
    setProgress(fresh);
    setCurrentIndex(0);
    setConfirmReset(false);
    persist(fresh, steps[0]?.id ?? null);
  }, [projectSlug, tour.slug, persist, steps]);

  // Auto-completion mode: steps marked "auto" complete as soon as they are
  // viewed, without requiring an explicit mark-complete/next action.
  useEffect(() => {
    if (!hydrated || !currentStep || !progress) return;
    if (currentStep.completionMode !== "auto") return;
    if (
      progress.completedStepIds.includes(currentStep.id) ||
      progress.skippedStepIds.includes(currentStep.id)
    ) {
      return;
    }
    const timer = window.setTimeout(() => markComplete(), 0);
    return () => window.clearTimeout(timer);
  }, [hydrated, currentStep, progress, markComplete]);

  // Abandoned event on unmount/pagehide (once per mount, only if incomplete).
  useEffect(() => {
    const handler = () => {
      if (
        progress &&
        !progress.completed &&
        !abandonedSentRef.current &&
        startedRef.current
      ) {
        abandonedSentRef.current = true;
        trackEvent({
          eventType: "tour_abandoned",
          projectSlug,
          metadata: metadata({
            ...(steps[currentIndex] ? { stepId: steps[currentIndex]!.id } : {}),
            stepIndex: currentIndex,
            completedSteps: progress.completedStepIds.length,
            completionPercentage: Math.round(
              (progress.completedStepIds.length /
                Math.max(steps.length, 1)) *
                100,
            ),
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
  }, [progress, currentIndex, projectSlug, tour.slug]);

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

  if (!hydrated || !currentStep || !progress) {
    return (
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)_300px]">
        <div className="hidden rounded-2xl border border-border bg-surface/60 p-4 lg:block">
          <div className="h-4 w-24 animate-pulse rounded bg-raised" />
          <div className="mt-4 space-y-2">
            {steps.map((_, i) => (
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

  const completedCount = progress.completedStepIds.length;
  const skippedCount = progress.skippedStepIds.length;
  const progressPercent = Math.round(
    ((completedCount + skippedCount) / Math.max(steps.length, 1)) * 100,
  );
  const remainingMinutes = steps
    .slice(currentIndex + 1)
    .reduce((sum, s) => sum + stepDuration(s), 0);
  const currentDone = progress.completedStepIds.includes(currentStep.id);
  const isLast = currentIndex === steps.length - 1;
  const allDone = progress.completed;

  const stepNavItem = (step: PublicTourStep, index: number) => {
    const done = progress.completedStepIds.includes(step.id);
    const skipped = progress.skippedStepIds.includes(step.id);
    const active = index === currentIndex;
    return (
      <li key={step.id}>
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
                : skipped
                  ? "border-border text-muted line-through"
                  : active
                    ? "border-accent text-accent"
                    : "border-border text-muted"
            }`}
          >
            {done ? "✓" : skipped ? "–" : index + 1}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">
              {step.title}
            </span>
            {step.optional ? (
              <span className="block text-[11px] text-muted">Optional</span>
            ) : null}
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)_300px]">
      {/* Step navigation — desktop */}
      <nav
        aria-label="Tour steps"
        className="hidden lg:block"
      >
        <div className="sticky top-24 rounded-2xl border border-border bg-surface/60 p-3">
          <p className="px-2 pb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            {tour.title}
          </p>
          <ol className="space-y-1">{steps.map(stepNavItem)}</ol>
        </div>
      </nav>

      {/* Mobile step navigation */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setNavOpen((v) => !v)}
          aria-expanded={navOpen}
          className="flex w-full items-center justify-between rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm font-medium text-foreground"
        >
          <span>
            Step {currentIndex + 1} of {steps.length} — {currentStep.title}
          </span>
          <span aria-hidden="true">{navOpen ? "▴" : "▾"}</span>
        </button>
        {navOpen ? (
          <ol className="mt-2 max-h-72 space-y-1 overflow-y-auto rounded-xl border border-border bg-surface/60 p-2">
            {steps.map(stepNavItem)}
          </ol>
        ) : null}
      </div>

      {/* Current step */}
      <article
        aria-live="polite"
        className="min-w-0 rounded-2xl border border-border bg-surface/70 p-6 sm:p-8"
      >
        <header>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
            Step {currentIndex + 1} of {steps.length}
            {currentStep.optional ? " · Optional" : ""}
          </p>
          <h1 className="mt-3 text-2xl font-medium leading-9 text-foreground">
            {currentStep.title}
          </h1>
          {currentStep.description ? (
            <p className="mt-2 text-base leading-7 text-muted">
              {currentStep.description}
            </p>
          ) : null}
        </header>

        {currentStep.available ? (
          <div
            onClickCapture={(event) => {
              if ((event.target as HTMLElement).closest("a")) {
                trackEvent({
                  eventType: "tour_resource_opened",
                  projectSlug,
                  metadata: metadata({
                    stepId: currentStep.id,
                    stepIndex: currentIndex,
                    targetType: currentStep.target.type,
                    resourceType: "content-link",
                  }),
                });
              }
            }}
          >
            <TourStepContentBlocks step={currentStep} projectSlug={projectSlug} />
          </div>
        ) : (
          <aside className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-400/5 px-5 py-4 text-sm leading-6 text-foreground/90">
            This step references content that is currently unavailable.
            {currentStep.unavailableReason
              ? ` ${currentStep.unavailableReason}`
              : ""}
          </aside>
        )}

        {/* Progress bar */}
        <div className="mt-8">
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Tour progress"
            className="h-1.5 w-full overflow-hidden rounded-full bg-raised"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            {progressPercent}% complete
            {remainingMinutes > 0 && !allDone
              ? ` · ~${remainingMinutes} min remaining`
              : ""}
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
          {currentStep.optional ? (
            <button
              type="button"
              onClick={skipStep}
              className="rounded-full border border-border px-5 py-2.5 text-sm text-muted transition-colors hover:border-amber-400/50 hover:text-amber-300"
            >
              Skip step
            </button>
          ) : null}
        </div>

        {allDone ? (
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
                  Tour complete
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  You finished {tour.title} — {completedCount} of{" "}
                  {steps.length} steps completed
                  {skippedCount > 0 ? `, ${skippedCount} skipped` : ""}.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Link
                    href={projectHref}
                    className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90"
                  >
                    Back to project
                  </Link>
                  <button
                    type="button"
                    onClick={restart}
                    className="rounded-full border border-border px-5 py-2.5 text-sm text-muted transition-colors hover:border-foreground/40 hover:text-foreground"
                  >
                    Restart tour
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Footer actions */}
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-5 text-sm">
          <button
            type="button"
            onClick={restart}
            className="text-muted transition-colors hover:text-foreground"
          >
            Restart tour
          </button>
          <Link
            href={exitHref}
            onClick={exitTour}
            className="text-muted transition-colors hover:text-foreground"
          >
            Exit tour
          </Link>
          {confirmReset ? (
            <span className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={resetProgress}
                className="font-medium text-red-300 hover:text-red-200"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-muted hover:text-foreground"
              >
                Cancel
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-muted transition-colors hover:text-foreground"
            >
              Reset progress
            </button>
          )}
        </div>
      </article>

      {/* Context sidebar */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="space-y-4">
          {currentStep.available && currentStep.preview ? (
            <div
              onClickCapture={(event) => {
                if ((event.target as HTMLElement).closest("a")) {
                  trackEvent({
                    eventType: "tour_resource_opened",
                    projectSlug,
                    metadata: metadata({
                      stepId: currentStep.id,
                      stepIndex: currentIndex,
                      targetType: currentStep.target.type,
                      resourceType: currentStep.target.type,
                    }),
                  });
                }
              }}
            >
              <StepPreview preview={currentStep.preview} projectSlug={projectSlug} />
            </div>
          ) : currentStep.available ? null : (
            <p className="rounded-2xl border border-border bg-surface/60 p-4 text-sm text-muted">
              No preview available for this step.
            </p>
          )}
          <div className="rounded-2xl border border-border bg-surface/60 p-5 text-sm">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
              About this tour
            </h2>
            <dl className="mt-3 space-y-1.5 text-muted">
              <div className="flex justify-between gap-2">
                <dt>Difficulty</dt>
                <dd className="text-foreground/80">
                  {TOUR_DIFFICULTY_LABELS[tour.difficulty]}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Audience</dt>
                <dd className="text-foreground/80">
                  {tour.audience === "custom" && tour.audienceLabel
                    ? tour.audienceLabel
                    : TOUR_AUDIENCE_LABELS[tour.audience]}
                </dd>
              </div>
              {tour.estimatedDurationMinutes ? (
                <div className="flex justify-between gap-2">
                  <dt>Est. duration</dt>
                  <dd className="text-foreground/80">
                    {formatTourDuration(tour.estimatedDurationMinutes)}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>
      </aside>
    </div>
  );
}
