"use client";

import { useCallback, useState } from "react";
import type { PublicLearningPathItem } from "@/types/learning-path";

/**
 * Practical exercise panel. Completion is explicit — the learner ticks off
 * criteria (or marks the exercise done manually) rather than the UI
 * auto-completing on page load.
 */
export function ExercisePanel({
  item,
  completed,
  onComplete,
}: {
  pathSlug: string;
  item: PublicLearningPathItem;
  completed: boolean;
  onComplete: () => void;
}) {
  const resource = item.resource;
  const instructions =
    resource.kind === "practical-exercise" ? resource.instructions : null;
  const criteria =
    resource.kind === "practical-exercise" ? (resource.criteria ?? []) : [];
  const reflectionPrompt =
    resource.kind === "practical-exercise"
      ? (resource.reflectionPrompt ?? null)
      : null;
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [reflection, setReflection] = useState("");

  const requiredCriteria = criteria.filter((c) => c.required);
  const criteriaDone = (criterionId: string) => Boolean(checked[criterionId]);
  const allRequiredDone =
    requiredCriteria.length === 0 ||
    requiredCriteria.every((c) => criteriaDone(c.id));
  const reflectionDone =
    !reflectionPrompt || reflection.trim().length > 0;
  const canComplete = allRequiredDone && reflectionDone;

  const toggleCriterion = useCallback((criterionId: string) => {
    setChecked((prev) => ({ ...prev, [criterionId]: !prev[criterionId] }));
  }, []);

  if (resource.kind !== "practical-exercise") return null;

  return (
    <div className="space-y-6">
      {instructions ? (
        <div className="rounded-2xl border border-border bg-surface/50 p-5">
          <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            Instructions
          </h3>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-foreground/90">
            {instructions}
          </p>
        </div>
      ) : null}

      {criteria.length > 0 ? (
        <fieldset className="rounded-2xl border border-border bg-surface/50 p-5">
          <legend className="px-1 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            Completion criteria
          </legend>
          <ul className="mt-3 space-y-3">
            {criteria.map((criterion) => (
              <li key={criterion.id}>
                <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-foreground/90">
                  <input
                    type="checkbox"
                    checked={criteriaDone(criterion.id)}
                    onChange={() => toggleCriterion(criterion.id)}
                    className="mt-1 accent-[var(--color-accent,#7dd3fc)]"
                  />
                  <span>
                    {criterion.label}
                    {criterion.required ? (
                      <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-muted">
                        Required
                      </span>
                    ) : (
                      <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-muted">
                        Optional
                      </span>
                    )}
                    {criterion.kind !== "manual" ? (
                      <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-accent/80">
                        {criterion.kind.replace(/-/g, " ")}
                      </span>
                    ) : null}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      ) : null}

      {reflectionPrompt ? (
        <div className="rounded-2xl border border-border bg-surface/50 p-5">
          <label
            htmlFor={`reflection-${item.id}`}
            className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted"
          >
            Reflection
          </label>
          <p className="mt-2 text-sm leading-6 text-foreground/90">
            {reflectionPrompt}
          </p>
          <textarea
            id={`reflection-${item.id}`}
            value={reflection}
            onChange={(event) => setReflection(event.target.value)}
            rows={4}
            placeholder="Write a short reflection…"
            className="mt-3 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>
      ) : null}

      {!completed ? (
        <button
          type="button"
          onClick={onComplete}
          disabled={!canComplete}
          title={
            !canComplete
              ? "Complete the required criteria and reflection first"
              : undefined
          }
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Mark exercise complete
        </button>
      ) : (
        <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/5 px-4 py-3 text-sm text-emerald-200">
          Exercise completed.
        </p>
      )}
    </div>
  );
}
