"use client";

import { useMemo } from "react";
import type {
  PlaygroundGuidedDemoConfig,
  PublicPlaygroundModule,
} from "@/types/playground";
import { useModuleState } from "@/lib/playgrounds/use-module-state";
import { moduleButtonCls, modulePanelCls } from "./shared";

interface GuidedState {
  checked: Record<string, boolean[]>;
  activeStep: number;
}

function isGuidedState(value: unknown): value is GuidedState {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.checked === "object" &&
    record.checked !== null &&
    typeof record.activeStep === "number"
  );
}

function initialGuidedState(): GuidedState {
  return { checked: {}, activeStep: 0 };
}

export function GuidedDemoModule({
  projectSlug,
  playgroundSlug,
  module,
  onInteraction,
  onCompleted,
}: {
  projectSlug: string;
  playgroundSlug: string;
  module: PublicPlaygroundModule;
  onInteraction?: (category: string) => void;
  onCompleted?: () => void;
}) {
  const config = module.config as PlaygroundGuidedDemoConfig;
  const [state, setState, reset] = useModuleState<GuidedState>(
    projectSlug,
    playgroundSlug,
    module.id,
    initialGuidedState,
    isGuidedState,
  );

  const totalItems = useMemo(
    () =>
      config.steps.reduce(
        (sum, step) => sum + (step.checklist?.length ?? 0),
        0,
      ),
    [config.steps],
  );
  const doneItems = useMemo(
    () =>
      Object.values(state.checked).reduce(
        (sum, items) => sum + items.filter(Boolean).length,
        0,
      ),
    [state.checked],
  );
  const allDone = totalItems > 0 && doneItems === totalItems;

  function toggle(stepId: string, index: number, total: number) {
    const current = state.checked[stepId] ?? Array(total).fill(false);
    const nextItems = [...current];
    nextItems[index] = !nextItems[index];
    const nextChecked = { ...state.checked, [stepId]: nextItems };
    setState((prev) => ({ ...prev, checked: nextChecked }));
    onInteraction?.("checklist_toggle");
    const newDone = Object.values(nextChecked).reduce(
      (sum, items) => sum + items.filter(Boolean).length,
      0,
    );
    if (totalItems > 0 && newDone === totalItems) {
      onCompleted?.();
    }
  }

  const activeIndex = Math.min(state.activeStep, config.steps.length - 1);
  const activeStep = config.steps[activeIndex]!;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {totalItems > 0
            ? `${doneItems} of ${totalItems} checklist items completed`
            : `${config.steps.length} guided steps`}
        </p>
        <button
          type="button"
          onClick={() => {
            reset();
            onInteraction?.("demo_reset");
          }}
          className={`${moduleButtonCls} text-xs`}
        >
          Reset demo
        </button>
      </div>

      {totalItems > 0 ? (
        <div
          role="progressbar"
          aria-valuenow={doneItems}
          aria-valuemin={0}
          aria-valuemax={totalItems}
          aria-label="Checklist progress"
          className="h-1.5 w-full overflow-hidden rounded-full bg-raised"
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${(doneItems / totalItems) * 100}%` }}
          />
        </div>
      ) : null}
      {allDone ? (
        <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/5 px-4 py-3 text-sm text-emerald-200">
          All checklist items complete — nice work exploring this demo.
        </p>
      ) : null}

      <ol className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
        <li className="lg:row-span-2">
          <nav aria-label="Demo steps" className="lg:sticky lg:top-24">
            <ol className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
              {config.steps.map((step, index) => {
                const active = index === activeIndex;
                const stepChecks = state.checked[step.id] ?? [];
                const stepTotal = step.checklist?.length ?? 0;
                const stepDone =
                  stepTotal > 0 && stepChecks.filter(Boolean).length === stepTotal;
                return (
                  <li key={step.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({ ...prev, activeStep: index }))
                      }
                      aria-current={active ? "step" : undefined}
                      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                        active
                          ? "bg-accent/10 text-foreground"
                          : "text-muted hover:bg-raised/60 hover:text-foreground"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-[10px] ${
                          stepDone
                            ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300"
                            : active
                              ? "border-accent text-accent"
                              : "border-border text-muted"
                        }`}
                      >
                        {stepDone ? "✓" : index + 1}
                      </span>
                      <span className="truncate">{step.title}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </li>
        <li className={modulePanelCls}>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
            Step {activeIndex + 1} of {config.steps.length}
          </p>
          <h4 className="mt-2 text-lg font-medium text-foreground">
            {activeStep.title}
          </h4>
          {activeStep.description ? (
            <p className="mt-2 text-sm leading-6 text-muted">
              {activeStep.description}
            </p>
          ) : null}
          {activeStep.content ? (
            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-foreground/90">
              {activeStep.content}
            </p>
          ) : null}
          {activeStep.checklist && activeStep.checklist.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {activeStep.checklist.map((item, index) => {
                const checked =
                  state.checked[activeStep.id]?.[index] ?? false;
                return (
                  <li key={index}>
                    <label className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-raised/50">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggle(activeStep.id, index, activeStep.checklist!.length)
                        }
                        className="mt-1 h-4 w-4 accent-[var(--color-accent,#2dd4bf)]"
                      />
                      <span
                        className={
                          checked ? "text-muted line-through" : "text-foreground"
                        }
                      >
                        {item}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </li>
      </ol>
    </div>
  );
}
