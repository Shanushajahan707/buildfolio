"use client";

import Link from "next/link";
import { useRecommendationImpression } from "@/lib/analytics/recommendations";
import { trackRecommendationClick } from "@/lib/analytics/recommendations";
import { projectCategoryLabel, projectStatusLabel } from "@/lib/project-display";
import type { RecommendedProject } from "@/types/discovery";
import { ReasonChips } from "./ReasonChips";
import { CompareCardButton } from "@/components/public/compare/CompareCardButton";

export function RecommendedProjectCard({
  project,
  position,
  recommendationType = "personalized",
  section = "recommended",
  sourceResourceType,
  sourceResourceSlug,
}: {
  project: RecommendedProject;
  position: number;
  recommendationType?: "personalized" | "general" | "related" | "continue";
  section?: string;
  sourceResourceType?: string;
  sourceResourceSlug?: string;
}) {
  const impressionRef = useRecommendationImpression("project", project.slug, {
    recommendationType,
    section,
    position,
    reasonCode: project.reasons[0]?.code,
    sourceResourceType,
    sourceResourceSlug,
  });

  return (
    <article
      ref={impressionRef}
      className="group relative overflow-hidden rounded-2xl border border-border bg-surface/80 p-5 transition-colors hover:border-accent/40"
    >
      <div
        className="absolute inset-y-0 left-0 w-1"
        style={{ backgroundColor: project.accentColor }}
        aria-hidden="true"
      />
      <div className="pl-4">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
          <span>{String(position).padStart(2, "0")}</span>
          <span className="h-px w-8 bg-border" aria-hidden="true" />
          <span>{projectCategoryLabel(project.category)}</span>
          <span aria-hidden="true">·</span>
          <span>{projectStatusLabel(project.status)}</span>
        </div>
        <h3 className="mt-3 text-lg font-semibold tracking-tight text-foreground">
          <Link
            href={project.href}
            onClick={() =>
              trackRecommendationClick("project", project.slug, {
                recommendationType,
                section,
                position,
                reasonCode: project.reasons[0]?.code,
                sourceResourceType,
                sourceResourceSlug,
              })
            }
            className="transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
          >
            {project.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-6 text-muted">{project.tagline}</p>
        <div className="mt-4">
          <ReasonChips reasons={project.reasons} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {project.technologies.slice(0, 4).map((technology) => (
            <span
              key={technology.name}
              className="rounded-full border border-border bg-raised px-2.5 py-1 text-[11px] text-muted"
            >
              {technology.name}
            </span>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <CompareCardButton
            slug={project.slug}
            title={project.title}
            sourceComponent="recommended-project-card"
          />
        </div>
      </div>
    </article>
  );
}
