"use client";

import { useEffect, useRef, useState } from "react";
import type { DiscoveryFacets } from "@/types/project";
import { PROJECT_CATEGORY_VALUES } from "@/types/project";
import {
  ECOSYSTEM_RELATIONSHIP_TYPES,
  ECOSYSTEM_RELATIONSHIP_LABELS,
  type EcosystemRelationshipType,
} from "@/types/ecosystem";
import type { EcosystemState } from "@/lib/ecosystem-state";
import {
  approachOptions,
  complexityOptions,
  projectCategoryLabel,
} from "../explore/labels";

const selectClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent";

export function EcosystemFilters({
  facets,
  state,
  onChange,
  onClear,
}: {
  facets: DiscoveryFacets | null;
  state: EcosystemState;
  onChange: (patch: Partial<EcosystemState>) => void;
  onClear: () => void;
}) {
  const technologyNames = (facets?.technologies ?? []).map((t) => t.name);
  const activeCount = [
    state.category,
    state.technology,
    state.approach,
    state.complexity,
    state.relationship,
  ].filter((value) => value !== "").length;

  // Debounce free-text technology filtering so each keystroke doesn't fire
  // a graph request.
  const [techInput, setTechInput] = useState(state.technology);
  const techDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastEmitted = useRef(state.technology);

  useEffect(() => {
    if (state.technology === lastEmitted.current) return;
    lastEmitted.current = state.technology;
    setTechInput(state.technology);
  }, [state.technology]);

  useEffect(
    () => () => {
      if (techDebounceRef.current) clearTimeout(techDebounceRef.current);
    },
    [],
  );

  const handleTechChange = (value: string) => {
    const trimmed = value.slice(0, 100);
    setTechInput(trimmed);
    if (techDebounceRef.current) clearTimeout(techDebounceRef.current);
    techDebounceRef.current = setTimeout(() => {
      lastEmitted.current = trimmed;
      onChange({ technology: trimmed });
    }, 350);
  };

  return (
    <div className="rounded-2xl border border-border bg-surface/60 p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="block">
          <span className="mb-1 block text-xs text-muted">Category</span>
          <select
            value={state.category}
            onChange={(event) =>
              onChange({
                category: event.target.value as EcosystemState["category"],
              })
            }
            className={selectClass}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {PROJECT_CATEGORY_VALUES.map((category) => (
              <option key={category} value={category}>
                {projectCategoryLabel(category)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs text-muted">Technology</span>
          <input
            type="text"
            value={techInput}
            onChange={(event) => handleTechChange(event.target.value)}
            list="ecosystem-technologies"
            placeholder="e.g. TypeScript"
            className={selectClass}
            aria-label="Filter by technology"
          />
          <datalist id="ecosystem-technologies">
            {technologyNames.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs text-muted">Approach</span>
          <select
            value={state.approach}
            onChange={(event) =>
              onChange({
                approach: event.target.value as EcosystemState["approach"],
              })
            }
            className={selectClass}
            aria-label="Filter by development approach"
          >
            <option value="">Any approach</option>
            {approachOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs text-muted">Complexity</span>
          <select
            value={state.complexity}
            onChange={(event) =>
              onChange({
                complexity: event.target.value as EcosystemState["complexity"],
              })
            }
            className={selectClass}
            aria-label="Filter by complexity"
          >
            <option value="">Any complexity</option>
            {complexityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs text-muted">Relationship</span>
          <select
            value={state.relationship}
            onChange={(event) =>
              onChange({
                relationship: event.target
                  .value as EcosystemRelationshipType | "",
              })
            }
            className={selectClass}
            aria-label="Filter by relationship type"
          >
            <option value="">All relationships</option>
            {ECOSYSTEM_RELATIONSHIP_TYPES.map((type) => (
              <option key={type} value={type}>
                {ECOSYSTEM_RELATIONSHIP_LABELS[type]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {activeCount > 0 ? (
        <div className="mt-3 flex items-center justify-between">
          <p className="text-xs text-muted">
            {activeCount} filter{activeCount === 1 ? "" : "s"} active
          </p>
          <button
            type="button"
            onClick={onClear}
            className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            Clear all
          </button>
        </div>
      ) : null}
    </div>
  );
}
