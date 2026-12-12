"use client";

import type { AdminProject } from "@/types/admin";
import type {
  ExerciseCriterion,
  ExerciseCriterionKind,
  LearningResource,
} from "@/types/learning-path";
import { inputCls, labelCls, newItemId } from "./ResourcePicker";

const CRITERION_KINDS: { value: ExerciseCriterionKind; label: string }[] = [
  { value: "manual", label: "Manual completion" },
  { value: "resource-opened", label: "Resource opened" },
  { value: "tour-completed", label: "Guided tour completed" },
  { value: "playground-completed", label: "Playground interaction completed" },
  { value: "knowledge-check-passed", label: "Knowledge check passed" },
  { value: "reflection-answered", label: "Reflection answered" },
];

type ExerciseResource = Extract<LearningResource, { type: "practical-exercise" }>;

export function ExerciseEditor({
  resource,
  projects,
  onChange,
}: {
  resource: ExerciseResource;
  projects: AdminProject[];
  onChange: (resource: ExerciseResource) => void;
}) {
  function updateCriterion(index: number, next: ExerciseCriterion) {
    onChange({
      ...resource,
      criteria: resource.criteria.map((c, i) => (i === index ? next : c)),
    });
  }

  return (
    <div className="space-y-3">
      <div>
        <label className={labelCls}>Related project (optional)</label>
        <select
          value={resource.projectSlug ?? ""}
          onChange={(event) =>
            onChange({
              ...resource,
              projectSlug: event.target.value || undefined,
            })
          }
          className={inputCls}
          aria-label="Exercise project"
        >
          <option value="">None</option>
          {projects.map((project) => (
            <option key={project.slug} value={project.slug}>
              {project.title}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelCls}>Instructions</label>
        <textarea
          value={resource.instructions}
          onChange={(event) =>
            onChange({ ...resource, instructions: event.target.value })
          }
          rows={4}
          className={inputCls}
          placeholder="What should the visitor do?"
          aria-label="Exercise instructions"
        />
      </div>
      <div>
        <label className={labelCls}>Completion criteria</label>
        <div className="space-y-2">
          {resource.criteria.map((criterion, index) => (
            <div key={criterion.id} className="flex flex-wrap items-center gap-2">
              <input
                value={criterion.label}
                onChange={(event) =>
                  updateCriterion(index, {
                    ...criterion,
                    label: event.target.value,
                  })
                }
                className={`${inputCls} min-w-40 flex-1`}
                placeholder="Criterion label"
                aria-label={`Criterion ${index + 1} label`}
              />
              <select
                value={criterion.kind}
                onChange={(event) =>
                  updateCriterion(index, {
                    ...criterion,
                    kind: event.target.value as ExerciseCriterionKind,
                  })
                }
                className={`${inputCls} w-auto`}
                aria-label={`Criterion ${index + 1} kind`}
              >
                {CRITERION_KINDS.map((kind) => (
                  <option key={kind.value} value={kind.value}>
                    {kind.label}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={criterion.required}
                  onChange={(event) =>
                    updateCriterion(index, {
                      ...criterion,
                      required: event.target.checked,
                    })
                  }
                />
                Required
              </label>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...resource,
                    criteria: resource.criteria.filter((_, i) => i !== index),
                  })
                }
                className="text-xs text-muted hover:text-red-300"
                aria-label={`Remove criterion ${index + 1}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...resource,
              criteria: [
                ...resource.criteria,
                {
                  id: newItemId("crit"),
                  label: "",
                  kind: "manual",
                  required: true,
                },
              ],
            })
          }
          className="mt-2 rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
        >
          + Criterion
        </button>
      </div>
      <div>
        <label className={labelCls}>Reflection prompt (optional)</label>
        <input
          value={resource.reflectionPrompt ?? ""}
          onChange={(event) =>
            onChange({
              ...resource,
              reflectionPrompt: event.target.value || undefined,
            })
          }
          className={inputCls}
          placeholder="e.g. What did you learn from this exercise?"
          aria-label="Reflection prompt"
        />
      </div>
    </div>
  );
}
