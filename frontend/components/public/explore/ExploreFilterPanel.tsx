"use client";

import type {
  DiscoveryFacets,
  ProjectCategory,
  ProjectStatus,
} from "@/types/project";
import type { ExploreState } from "@/lib/explore-state";
import {
  approachOptions,
  complexityOptions,
  projectCategoryLabel,
  projectStatusLabel,
} from "./labels";

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((entry) => entry !== value)
    : [...list, value];
}

function CheckboxRow({
  checked,
  onChange,
  label,
  count,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  count?: number;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm text-muted transition-colors hover:bg-raised/60 hover:text-foreground">
      <span className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="h-4 w-4 rounded border-border bg-background accent-[#2dd4bf]"
        />
        {label}
      </span>
      {typeof count === "number" ? (
        <span className="font-mono text-xs text-muted">{count}</span>
      ) : null}
    </label>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
        {title}
      </legend>
      <div className="mt-2 space-y-0.5">{children}</div>
    </fieldset>
  );
}

const selectClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent";

export function ExploreFilterPanel({
  facets,
  state,
  onChange,
}: {
  facets: DiscoveryFacets | null;
  state: ExploreState;
  onChange: (patch: Partial<ExploreState>) => void;
}) {
  const categoryCounts = new Map(
    (facets?.categories ?? []).map((cat) => [cat.category, cat.count]),
  );
  const statusCounts = new Map(
    (facets?.statuses ?? []).map((status) => [status.status, status.count]),
  );
  const approachCounts = new Map(
    (facets?.approaches ?? []).map((entry) => [entry.approach, entry.count]),
  );
  const complexityCounts = new Map(
    (facets?.complexities ?? []).map((entry) => [entry.complexity, entry.count]),
  );

  const categoryOptions = facets?.categories?.length
    ? facets.categories.map((entry) => entry.category)
    : ([] as ProjectCategory[]);
  const statusOptions = facets?.statuses?.length
    ? facets.statuses.map((entry) => entry.status)
    : ([] as ProjectStatus[]);

  return (
    <div className="space-y-6">
      <Group title="Technologies">
        {state.technologies.length > 1 ? (
          <div
            className="mb-2 flex gap-1 rounded-lg border border-border p-1"
            role="radiogroup"
            aria-label="Technology match mode"
          >
            {(["any", "all"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={state.technologyMatch === mode}
                onClick={() => onChange({ technologyMatch: mode })}
                className={`flex-1 rounded-md px-2 py-1 text-xs transition-colors ${
                  state.technologyMatch === mode
                    ? "bg-accent/20 text-accent"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {mode === "any" ? "Any" : "All"}
              </button>
            ))}
          </div>
        ) : null}
        <div className="max-h-56 space-y-0.5 overflow-y-auto pr-1">
          {(facets?.technologies ?? []).map((tech) => (
            <CheckboxRow
              key={tech.name}
              checked={state.technologies.includes(tech.name)}
              onChange={() =>
                onChange({
                  technologies: toggle(state.technologies, tech.name),
                  page: 1,
                })
              }
              label={tech.name}
              count={tech.count}
            />
          ))}
          {!facets ? (
            <p className="px-2 py-1.5 text-xs text-muted">Loading…</p>
          ) : null}
        </div>
      </Group>

      <Group title="Categories">
        {categoryOptions.length === 0 && !facets ? (
          <p className="px-2 py-1.5 text-xs text-muted">Loading…</p>
        ) : null}
        {categoryOptions.map((category) => (
          <CheckboxRow
            key={category}
            checked={state.categories.includes(category)}
            onChange={() =>
              onChange({
                categories: toggle(state.categories, category),
                page: 1,
              })
            }
            label={projectCategoryLabel(category)}
            count={categoryCounts.get(category)}
          />
        ))}
      </Group>

      <Group title="Status">
        {statusOptions.map((status) => (
          <CheckboxRow
            key={status}
            checked={state.statuses.includes(status)}
            onChange={() =>
              onChange({
                statuses: toggle(state.statuses, status),
                page: 1,
              })
            }
            label={projectStatusLabel(status)}
            count={statusCounts.get(status)}
          />
        ))}
      </Group>

      <Group title="Details">
        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm text-muted transition-colors hover:bg-raised/60 hover:text-foreground">
          <span className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={state.featured}
              onChange={(event) =>
                onChange({ featured: event.target.checked, page: 1 })
              }
              className="h-4 w-4 rounded border-border bg-background accent-[#2dd4bf]"
            />
            Featured only
          </span>
        </label>
        <label className="mt-2 block px-2">
          <span className="mb-1 block text-xs text-muted">Approach</span>
          <select
            value={state.approach}
            onChange={(event) =>
              onChange({
                approach: (event.target.value || "") as ExploreState["approach"],
                page: 1,
              })
            }
            className={selectClass}
          >
            <option value="">Any approach</option>
            {approachOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
                {approachCounts.has(option.value)
                  ? ` (${approachCounts.get(option.value)})`
                  : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-2 block px-2">
          <span className="mb-1 block text-xs text-muted">Complexity</span>
          <select
            value={state.complexity}
            onChange={(event) =>
              onChange({
                complexity: (event.target.value ||
                  "") as ExploreState["complexity"],
                page: 1,
              })
            }
            className={selectClass}
          >
            <option value="">Any complexity</option>
            {complexityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
                {complexityCounts.has(option.value)
                  ? ` (${complexityCounts.get(option.value)})`
                  : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-2 block px-2">
          <span className="mb-1 block text-xs text-muted">Year</span>
          <select
            value={state.year ?? ""}
            onChange={(event) =>
              onChange({
                year: event.target.value ? Number(event.target.value) : null,
                page: 1,
              })
            }
            className={selectClass}
          >
            <option value="">Any year</option>
            {(facets?.years ?? []).map((entry) => (
              <option key={entry.year} value={entry.year}>
                {entry.year} ({entry.count})
              </option>
            ))}
          </select>
        </label>
      </Group>
    </div>
  );
}
