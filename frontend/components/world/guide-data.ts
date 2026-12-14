import type { PublicProjectSummary, PublicProjectTechnologyCount } from "@/types/project";
import type { PublicLearningPathSummary } from "@/types/learning-path";

export const GUIDE_NAME = "ULTRON";

export const GUIDE_WELCOME = `Welcome to Project Universe. I'm ${GUIDE_NAME}, your AI exploration guide. Every building in this world represents an idea brought to life through code. Where would you like to begin?`;

export const GUIDE_INTRO =
  "I can walk you to any project, explain what a district holds, or take you back to the Central Hub overview. Pick a suggestion below, or click any beacon in the world.";

export interface GuideSuggestion {
  id: string;
  label: string;
  detail: string;
  kind: "project" | "technology" | "path" | "district";
  /** Slug/name used to resolve a world selection in the canvas layer. */
  ref: string;
}

/**
 * Data-driven suggestions built only from real public content. Ordering:
 * featured projects first, then recent, then most-used technologies and
 * learning paths, then district shortcuts. No fabricated entries.
 */
export function buildGuideSuggestions(
  projects: PublicProjectSummary[],
  technologies: PublicProjectTechnologyCount[],
  learningPaths: PublicLearningPathSummary[],
): GuideSuggestion[] {
  const suggestions: GuideSuggestion[] = [];

  const projectPool = [...projects].sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    return (b.displayOrder ?? 0) - (a.displayOrder ?? 0);
  });
  for (const project of projectPool.slice(0, 5)) {
    suggestions.push({
      id: `project:${project.slug}`,
      label: project.title,
      detail: project.tagline || project.shortDescription || project.category,
      kind: "project",
      ref: project.slug,
    });
  }

  for (const tech of [...technologies]
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)) {
    suggestions.push({
      id: `tech:${tech.name}`,
      label: tech.name,
      detail: `${tech.category} · used in ${tech.count} project${tech.count === 1 ? "" : "s"}`,
      kind: "technology",
      ref: tech.name,
    });
  }

  for (const path of learningPaths.slice(0, 2)) {
    suggestions.push({
      id: `path:${path.slug}`,
      label: path.title,
      detail: path.subtitle ?? `${path.itemCount} learning items`,
      kind: "path",
      ref: path.slug,
    });
  }

  suggestions.push(
    {
      id: "district:overview",
      label: "Return to the Central Hub",
      detail: "Fly the camera back to the central hub",
      kind: "district",
      ref: "nexus",
    },
    {
      id: "district:projects",
      label: "Project Archipelago",
      detail: "Tour every project building",
      kind: "district",
      ref: "archipelago",
    },
    {
      id: "district:technology",
      label: "Technology Galaxy",
      detail: "Explore the frameworks behind the projects",
      kind: "district",
      ref: "technology",
    },
  );

  return suggestions;
}
