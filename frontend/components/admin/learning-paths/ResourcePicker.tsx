"use client";

import { useEffect, useMemo, useState } from "react";
import type { AdminProject } from "@/types/admin";
import type {
  LearningResource,
  LearningItemType,
} from "@/types/learning-path";
import type { ProjectDocumentation } from "@/types/documentation";
import type { ArchitectureProfile } from "@/types/architecture";
import type { StorySectionKey } from "@/types/project";
import {
  getProjectDocumentation,
} from "@/lib/admin/documentation";
import { getProjectArchitecture } from "@/lib/admin/architecture";
import { listProjectTours } from "@/lib/admin/tours";
import { listProjectPlaygrounds } from "@/lib/admin/playgrounds";
import {
  docPageOptions,
  diagramOptions,
  STORY_SECTION_OPTIONS,
  type TargetOption,
} from "@/components/admin/tours/tour-targets";
import { KnowledgeCheckEditor } from "./KnowledgeCheckEditor";
import { ExerciseEditor } from "./ExerciseEditor";
import { ContentBlocksEditor } from "./ContentBlocksEditor";

export const LEARNING_ITEM_TYPE_OPTIONS: { value: LearningItemType; label: string }[] = [
  { value: "project", label: "Project" },
  { value: "project-story", label: "Project story" },
  { value: "documentation", label: "Documentation page" },
  { value: "architecture", label: "Architecture" },
  { value: "guided-tour", label: "Guided tour" },
  { value: "playground", label: "Playground" },
  { value: "external-link", label: "External link" },
  { value: "custom-content", label: "Custom content" },
  { value: "knowledge-check", label: "Knowledge check" },
  { value: "practical-exercise", label: "Practical exercise" },
];

export const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent";
export const labelCls =
  "mb-1 block font-mono text-[10px] uppercase tracking-[0.18em] text-muted";

export function newItemId(prefix = "item"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export function defaultResource(type: LearningItemType): LearningResource {
  switch (type) {
    case "project":
      return { type, projectSlug: "" };
    case "project-story":
      return { type, projectSlug: "" };
    case "documentation":
      return { type, projectSlug: "", pageSlug: "" };
    case "architecture":
      return { type, projectSlug: "" };
    case "guided-tour":
      return { type, projectSlug: "", tourSlug: "" };
    case "playground":
      return { type, projectSlug: "", playgroundSlug: "" };
    case "external-link":
      return { type, url: "" };
    case "custom-content":
      return { type, content: [] };
    case "knowledge-check":
      return {
        type,
        questions: [
          {
            id: newItemId("q"),
            prompt: "",
            kind: "single-choice",
            options: [
              { id: newItemId("opt"), label: "" },
              { id: newItemId("opt"), label: "" },
            ],
            correctOptionIds: [],
            acceptedAnswers: [],
            points: 1,
          },
        ],
        passScorePercent: 70,
      };
    case "practical-exercise":
      return {
        type,
        instructions: "",
        criteria: [
          { id: newItemId("crit"), label: "", kind: "manual", required: true },
        ],
      };
  }
}

interface ProjectResources {
  documentation: ProjectDocumentation | null;
  architecture: ArchitectureProfile | null;
  tours: TargetOption[];
  playgrounds: TargetOption[];
}

function projectSlugOf(resource: LearningResource): string {
  return "projectSlug" in resource ? (resource.projectSlug ?? "") : "";
}

function Select({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  options: TargetOption[];
  placeholder?: string;
  ariaLabel: string;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={ariaLabel}
      className={inputCls}
    >
      {placeholder ? <option value="">{placeholder}</option> : null}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
          {option.description ? ` — ${option.description}` : ""}
        </option>
      ))}
    </select>
  );
}

export function ResourcePicker({
  resource,
  projects,
  onChange,
}: {
  resource: LearningResource;
  projects: AdminProject[];
  onChange: (resource: LearningResource) => void;
}) {
  const projectSlug = projectSlugOf(resource);
  const [loaded, setLoaded] = useState<{
    slug: string;
    data: ProjectResources;
  } | null>(null);

  useEffect(() => {
    if (!projectSlug) return;
    let active = true;
    void Promise.all([
      getProjectDocumentation(projectSlug).catch(() => ({
        documentation: null,
      })),
      getProjectArchitecture(projectSlug).catch(() => ({
        architecture: null,
      })),
      listProjectTours(projectSlug).catch(() => ({ tours: [] })),
      listProjectPlaygrounds(projectSlug).catch(() => ({
        playgrounds: [],
      })),
    ]).then(([docs, arch, tourList, playgroundList]) => {
      if (!active) return;
      setLoaded({
        slug: projectSlug,
        data: {
          documentation: docs.documentation,
          architecture: arch.architecture,
          tours: tourList.tours.map((tour) => ({
            value: tour.slug,
            label: tour.title,
            description: tour.status,
          })),
          playgrounds: playgroundList.playgrounds.map((playground) => ({
            value: playground.slug,
            label: playground.title,
            description: playground.status,
          })),
        },
      });
    });
    return () => {
      active = false;
    };
  }, [projectSlug]);

  const resources =
    loaded && loaded.slug === projectSlug ? loaded.data : null;
  const loading = Boolean(projectSlug) && resources === null;

  const projectOptions = useMemo<TargetOption[]>(
    () =>
      projects.map((project) => ({
        value: project.slug,
        label: project.title,
        description: project.slug,
      })),
    [projects],
  );

  function setProject(nextSlug: string) {
    if (resource.type === "external-link" || resource.type === "custom-content") {
      return;
    }
    if (resource.type === "knowledge-check") return;
    if (resource.type === "practical-exercise") {
      onChange({ ...resource, projectSlug: nextSlug || undefined });
      return;
    }
    onChange({ ...resource, projectSlug: nextSlug } as LearningResource);
  }

  const needsProject =
    resource.type !== "external-link" &&
    resource.type !== "custom-content" &&
    resource.type !== "knowledge-check";

  return (
    <div className="space-y-3 rounded-xl border border-border bg-background/60 p-3">
      <p className={labelCls}>Resource</p>
      {needsProject ? (
        <div>
          <label className={labelCls} htmlFor="lp-resource-project">
            Project
          </label>
          <Select
            value={projectSlug}
            onChange={setProject}
            options={projectOptions}
            placeholder="Select a project…"
            ariaLabel="Project"
          />
          {loading ? (
            <p className="mt-1 text-xs text-muted">Loading project resources…</p>
          ) : null}
        </div>
      ) : null}

      {resource.type === "project-story" ? (
        <div>
          <label className={labelCls}>Story section</label>
          <Select
            value={resource.section ?? ""}
            onChange={(value) =>
              onChange({
                ...resource,
                section: (value || undefined) as StorySectionKey | undefined,
              })
            }
            options={[
              { value: "", label: "Whole story" },
              ...STORY_SECTION_OPTIONS,
            ]}
            ariaLabel="Story section"
          />
        </div>
      ) : null}

      {resource.type === "documentation" ? (
        <div>
          <label className={labelCls}>Documentation page</label>
          <Select
            value={resource.pageSlug}
            onChange={(value) =>
              onChange({ ...resource, pageSlug: value })
            }
            options={docPageOptions(resources?.documentation ?? null)}
            placeholder={
              projectSlug
                ? "Select a page…"
                : "Select a project first"
            }
            ariaLabel="Documentation page"
          />
        </div>
      ) : null}

      {resource.type === "architecture" ? (
        <div>
          <label className={labelCls}>Diagram</label>
          <Select
            value={resource.diagramSlug ?? ""}
            onChange={(value) =>
              onChange({
                ...resource,
                diagramSlug: value || undefined,
              })
            }
            options={[
              { value: "", label: "Architecture overview" },
              ...diagramOptions(resources?.architecture ?? null),
            ]}
            ariaLabel="Architecture diagram"
          />
        </div>
      ) : null}

      {resource.type === "guided-tour" ? (
        <div>
          <label className={labelCls}>Guided tour</label>
          <Select
            value={resource.tourSlug}
            onChange={(value) =>
              onChange({ ...resource, tourSlug: value })
            }
            options={resources?.tours ?? []}
            placeholder={
              projectSlug ? "Select a tour…" : "Select a project first"
            }
            ariaLabel="Guided tour"
          />
        </div>
      ) : null}

      {resource.type === "playground" ? (
        <div>
          <label className={labelCls}>Playground</label>
          <Select
            value={resource.playgroundSlug}
            onChange={(value) =>
              onChange({ ...resource, playgroundSlug: value })
            }
            options={resources?.playgrounds ?? []}
            placeholder={
              projectSlug ? "Select a playground…" : "Select a project first"
            }
            ariaLabel="Playground"
          />
        </div>
      ) : null}

      {resource.type === "external-link" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>URL</label>
            <input
              value={resource.url}
              onChange={(event) =>
                onChange({ ...resource, url: event.target.value })
              }
              className={inputCls}
              placeholder="https://…"
              aria-label="External URL"
            />
          </div>
          <div>
            <label className={labelCls}>Label (optional)</label>
            <input
              value={resource.label ?? ""}
              onChange={(event) =>
                onChange({
                  ...resource,
                  label: event.target.value || undefined,
                })
              }
              className={inputCls}
              placeholder="Link label"
              aria-label="Link label"
            />
          </div>
        </div>
      ) : null}

      {resource.type === "custom-content" ? (
        <ContentBlocksEditor
          content={resource.content}
          onChange={(content) => onChange({ type: "custom-content", content })}
        />
      ) : null}

      {resource.type === "knowledge-check" ? (
        <KnowledgeCheckEditor
          questions={resource.questions}
          passScorePercent={resource.passScorePercent}
          onChange={(questions, passScorePercent) =>
            onChange({ type: "knowledge-check", questions, passScorePercent })
          }
        />
      ) : null}

      {resource.type === "practical-exercise" ? (
        <ExerciseEditor
          resource={resource}
          projects={projects}
          onChange={(next) => onChange(next)}
        />
      ) : null}
    </div>
  );
}
