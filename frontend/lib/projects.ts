import { temporaryProjects } from "@/lib/project-fixtures";
import type { PublicProject, PublicProjectSummary } from "@/types/project";

function toSummary(project: PublicProject): PublicProjectSummary {
  return {
    id: project.id,
    slug: project.slug,
    title: project.title,
    tagline: project.tagline,
    shortDescription: project.shortDescription,
    category: project.category,
    status: project.status,
    technologies: project.technologies,
    accentColor: project.accentColor,
    isFeatured: project.isFeatured,
    displayOrder: project.displayOrder,
    publishedAt: project.publishedAt,
  };
}

export function getPublicProjects(): PublicProjectSummary[] {
  return temporaryProjects.map(toSummary).sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getFeaturedProjects(limit = 4): PublicProjectSummary[] {
  return getPublicProjects().filter((project) => project.isFeatured).slice(0, limit);
}

export function getProjectBySlug(slug: string): PublicProject | null {
  return temporaryProjects.find((project) => project.slug === slug) ?? null;
}
