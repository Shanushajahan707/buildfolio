"use client";

import { useMemo, useState } from "react";
import {
  DISCOVERY_DIFFICULTY_LEVELS,
  DISCOVERY_LIMITS,
  type DiscoveryContentType,
  type DiscoveryDifficultyLevel,
  type VisitorDiscoveryPreferences,
} from "@/types/discovery";
import type { DiscoveryMetadata } from "@/types/discovery";
import { projectCategoryLabel } from "@/lib/project-display";

const CONTENT_LABELS: Record<DiscoveryContentType, string> = {
  project: "Projects",
  "learning-path": "Learning paths",
  "guided-tour": "Guided tours",
  playground: "Playgrounds",
  documentation: "Documentation",
  architecture: "Architecture",
};

const APPROACH_LABELS: Record<string, string> = {
  coded: "Coded",
  "ai-assisted": "AI-assisted",
  "vibe-coded": "Vibe-coded",
  hybrid: "Hybrid",
};

const DIFFICULTY_LABELS: Record<DiscoveryDifficultyLevel, string> = {
  simple: "Simple",
  moderate: "Moderate",
  advanced: "Advanced",
  beginner: "Beginner",
  intermediate: "Intermediate",
};

function Chip({
  label,
  selected,
  onClick,
  disabled,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-40 ${
        selected
          ? "border-accent bg-accent/15 text-foreground"
          : "border-border text-muted hover:border-accent/60 hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

export function PreferenceEditor({
  metadata,
  value,
  onChange,
}: {
  metadata: DiscoveryMetadata | null;
  value: VisitorDiscoveryPreferences;
  onChange: (next: VisitorDiscoveryPreferences) => void;
}) {
  const [techQuery, setTechQuery] = useState("");
  const [topicInput, setTopicInput] = useState("");

  const technologies = useMemo(() => {
    const all = metadata?.technologies ?? [];
    const needle = techQuery.trim().toLowerCase();
    if (!needle) return all.slice(0, 24);
    return all
      .filter((tech) => tech.name.toLowerCase().includes(needle))
      .slice(0, 24);
  }, [metadata, techQuery]);

  const selectedTech = new Set(
    value.interests.technologies.map((tech) => tech.toLowerCase()),
  );
  const selectedTopics = new Set(
    value.interests.topics.map((topic) => topic.toLowerCase()),
  );

  const patch = (interests: Partial<VisitorDiscoveryPreferences["interests"]>) =>
    onChange({
      ...value,
      interests: { ...value.interests, ...interests },
    });

  const toggleTech = (name: string) => {
    const key = name.toLowerCase();
    const current = value.interests.technologies;
    if (selectedTech.has(key)) {
      patch({ technologies: current.filter((t) => t.toLowerCase() !== key) });
    } else if (current.length < DISCOVERY_LIMITS.maxTechnologies) {
      patch({ technologies: [...current, name] });
    }
  };

  const toggleIn = <T extends string>(
    list: T[],
    item: T,
    max: number,
    apply: (next: T[]) => void,
  ) => {
    if (list.includes(item)) {
      apply(list.filter((entry) => entry !== item));
    } else if (list.length < max) {
      apply([...list, item]);
    }
  };

  const addTopic = () => {
    const topic = topicInput.trim();
    if (!topic || selectedTopics.has(topic.toLowerCase())) return;
    if (value.interests.topics.length < DISCOVERY_LIMITS.maxTopics) {
      patch({ topics: [...value.interests.topics, topic] });
    }
    setTopicInput("");
  };

  const categories = metadata?.categories ?? [];
  const approaches = metadata?.developmentApproaches ?? [];
  const difficulties = (metadata?.difficulties ?? []).filter((d) =>
    (DISCOVERY_DIFFICULTY_LEVELS as readonly string[]).includes(d),
  ) as DiscoveryDifficultyLevel[];
  const contentTypes = metadata?.contentTypes ?? [];

  return (
    <div className="space-y-6">
      <div>
        <label className="block">
          <span className="mb-2 block font-mono text-xs uppercase tracking-[0.18em] text-muted">
            Technologies
          </span>
          <input
            type="search"
            value={techQuery}
            onChange={(event) => setTechQuery(event.target.value)}
            placeholder="Search technologies…"
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Select technologies">
          {technologies.map((tech) => {
            const selected = selectedTech.has(tech.name.toLowerCase());
            return (
              <Chip
                key={tech.name}
                label={tech.name}
                selected={selected}
                disabled={!selected && value.interests.technologies.length >= DISCOVERY_LIMITS.maxTechnologies}
                onClick={() => toggleTech(tech.name)}
              />
            );
          })}
          {technologies.length === 0 ? (
            <p className="text-sm text-muted">No technologies match that search.</p>
          ) : null}
        </div>
        {value.interests.technologies.length > 0 ? (
          <p className="mt-2 text-xs text-muted" aria-live="polite">
            {value.interests.technologies.length}/{DISCOVERY_LIMITS.maxTechnologies} selected
          </p>
        ) : null}
      </div>

      <div>
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
          Categories
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Select categories">
          {categories.map((entry) => (
            <Chip
              key={entry.category}
              label={projectCategoryLabel(entry.category)}
              selected={value.interests.categories.includes(entry.category)}
              onClick={() =>
                toggleIn(
                  value.interests.categories,
                  entry.category,
                  DISCOVERY_LIMITS.maxCategories,
                  (next) => patch({ categories: next }),
                )
              }
            />
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
          Development approach
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Select development approaches">
          {approaches.map((entry) => (
            <Chip
              key={entry.approach}
              label={APPROACH_LABELS[entry.approach] ?? entry.approach}
              selected={value.interests.developmentApproaches.includes(entry.approach as never)}
              onClick={() =>
                toggleIn(
                  value.interests.developmentApproaches,
                  entry.approach as never,
                  DISCOVERY_LIMITS.maxDevelopmentApproaches,
                  (next) => patch({ developmentApproaches: next }),
                )
              }
            />
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
          Difficulty
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Select difficulty levels">
          {difficulties.map((level) => (
            <Chip
              key={level}
              label={DIFFICULTY_LABELS[level]}
              selected={value.interests.difficultyLevels.includes(level)}
              onClick={() =>
                toggleIn(
                  value.interests.difficultyLevels,
                  level,
                  DISCOVERY_LIMITS.maxDifficultyLevels,
                  (next) => patch({ difficultyLevels: next }),
                )
              }
            />
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
          Topics
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={topicInput}
            onChange={(event) => setTopicInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addTopic();
              }
            }}
            placeholder="e.g. dashboards, realtime, auth"
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent"
          />
          <button
            type="button"
            onClick={addTopic}
            className="shrink-0 rounded-xl border border-border px-4 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Add
          </button>
        </div>
        {value.interests.topics.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {value.interests.topics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() =>
                  patch({
                    topics: value.interests.topics.filter((t) => t !== topic),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs text-foreground transition-colors hover:border-accent"
              >
                {topic}
                <span aria-hidden="true">×</span>
                <span className="sr-only">Remove topic</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div>
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
          Content you want to explore
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Select content types">
          {contentTypes.map((type) => (
            <Chip
              key={type}
              label={CONTENT_LABELS[type] ?? type}
              selected={value.preferredContentTypes.includes(type)}
              onClick={() =>
                toggleIn(
                  value.preferredContentTypes,
                  type,
                  DISCOVERY_LIMITS.maxContentTypes,
                  (next) => onChange({ ...value, preferredContentTypes: next }),
                )
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}
