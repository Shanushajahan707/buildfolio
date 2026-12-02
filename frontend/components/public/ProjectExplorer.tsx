"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { ProjectListItem } from "@/components/projects/ProjectListItem";
import { projectCategoryLabel, projectStatusLabel } from "@/lib/project-display";
import type { ProjectCategory, ProjectStatus, PublicProjectSummary } from "@/types/project";

const categoryOptions: Array<"all" | ProjectCategory> = [
  "all",
  "personal",
  "client",
  "business",
  "experimental",
  "learning",
  "open-source",
];

const statusOptions: Array<"all" | ProjectStatus> = [
  "all",
  "idea",
  "planning",
  "development",
  "completed",
  "live",
  "maintaining",
  "archived",
  "discontinued",
];

export function ProjectExplorer({ projects }: { projects: PublicProjectSummary[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | ProjectCategory>("all");
  const [status, setStatus] = useState<"all" | ProjectStatus>("all");
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const filteredProjects = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return projects.filter((project) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        project.title.toLowerCase().includes(normalizedQuery) ||
        project.tagline.toLowerCase().includes(normalizedQuery) ||
        project.shortDescription.toLowerCase().includes(normalizedQuery) ||
        project.technologies.some((technology) =>
          technology.name.toLowerCase().includes(normalizedQuery),
        );

      const matchesCategory = category === "all" || project.category === category;
      const matchesStatus = status === "all" || project.status === status;
      const matchesFeatured = !featuredOnly || project.isFeatured;

      return matchesQuery && matchesCategory && matchesStatus && matchesFeatured;
    });
  }, [category, featuredOnly, projects, query, status]);

  function resetFilters() {
    setQuery("");
    setCategory("all");
    setStatus("all");
    setFeaturedOnly(false);
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-4 rounded-2xl border border-border bg-surface/70 p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end sm:p-5">
        <label className="block">
          <span className="mb-2 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
            <Search className="h-4 w-4" aria-hidden="true" />
            Search projects
          </span>
          <input
            id="project-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try WebRTC, rental, billing…"
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent"
          />
        </label>

        <label className="block">
          <span className="mb-2 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Category
          </span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as "all" | ProjectCategory)}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors focus:border-accent"
          >
            {categoryOptions.map((option) => (
              <option key={option} value={option}>
                {option === "all" ? "All categories" : projectCategoryLabel(option)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-2 block font-mono text-xs uppercase tracking-[0.18em] text-muted">
            Status
          </span>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as "all" | ProjectStatus)}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors focus:border-accent"
          >
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {option === "all" ? "All statuses" : projectStatusLabel(option)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="flex w-fit items-center gap-3 text-sm text-muted">
        <input
          type="checkbox"
          checked={featuredOnly}
          onChange={(event) => setFeaturedOnly(event.target.checked)}
          className="h-4 w-4 rounded border-border bg-background accent-[#2dd4bf]"
        />
        Featured only
      </label>

      <div className="flex items-center justify-between text-sm text-muted">
        <p>
          Showing <span className="text-foreground">{filteredProjects.length}</span> of{" "}
          {projects.length} projects
        </p>
        {filteredProjects.length === 0 ? (
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-full border border-border px-4 py-2 text-xs text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Reset filters
          </button>
        ) : null}
      </div>

      {filteredProjects.length > 0 ? (
        <div className="grid gap-4">
          {filteredProjects.map((project, index) => (
            <ProjectListItem
              key={project.id}
              project={project}
              index={index + 1}
              featured={project.isFeatured}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-10 text-center">
          <p className="font-display text-2xl text-foreground">No projects match.</p>
          <p className="mt-2 text-sm text-muted">
            Try a broader search or reset the filters.
          </p>
        </div>
      )}
    </div>
  );
}
