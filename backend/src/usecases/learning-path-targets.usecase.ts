import type { Project } from '../entities/project.entity.js';
import type {
  LearningPath,
  LearningPathItem,
  LearningResource,
} from '../entities/learning-path.entity.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import { storySectionHasContent } from './tour-targets.usecase.js';

export interface LearningPathReferenceIssue {
  itemId: string;
  itemTitle: string;
  itemType: LearningPathItem['type'];
  sectionId: string;
  sectionTitle: string;
  message: string;
}

export interface LearningPathTargetDeps {
  projects: ProjectRepository;
  tours: TourRepository;
  playgrounds: PlaygroundRepository;
}

function publicDocPage(project: Project, pageSlug: string) {
  const entry = (project.documentation?.groups ?? [])
    .flatMap((group) => group.pages.map((page) => ({ group, page })))
    .find(({ page }) => page.slug === pageSlug);
  if (!entry) return null;
  const { page } = entry;
  if (page.status !== 'published' || page.visibility === 'private') return null;
  return { group: entry.group, page };
}

/**
 * Returns an error message when the resource reference cannot be resolved
 * against live project data, or null when it is valid. Draft paths may hold
 * incomplete references; only published paths must be clean.
 */
export async function validateLearningResource(
  deps: LearningPathTargetDeps,
  resource: LearningResource,
  projectCache: Map<string, Project | null>,
): Promise<string | null> {
  switch (resource.type) {
    case 'external-link':
    case 'custom-content':
      return null;
    case 'knowledge-check':
      return resource.questions.length > 0
        ? null
        : 'Knowledge check requires at least one question';
    case 'practical-exercise':
      return null;
    case 'project':
    case 'project-story':
    case 'documentation':
    case 'architecture':
    case 'guided-tour':
    case 'playground': {
      const project = await requireCachedProject(deps, resource.projectSlug, projectCache);
      if (!project) {
        return `Project "${resource.projectSlug}" was not found or is not published`;
      }
      switch (resource.type) {
        case 'project':
          return null;
        case 'project-story': {
          if (!resource.section) return null;
          return storySectionHasContent(project, resource.section)
            ? null
            : `Story section "${resource.section}" has no published content`;
        }
        case 'documentation': {
          if (!project.documentation?.enabled) {
            return 'Project documentation is not enabled';
          }
          return publicDocPage(project, resource.pageSlug)
            ? null
            : `Documentation page "${resource.pageSlug}" was not found or is not public`;
        }
        case 'architecture': {
          const profile = project.architecture;
          if (!profile?.enabled) return 'Project architecture is not enabled';
          if (!resource.diagramSlug) return null;
          const diagram = profile.diagrams.find(
            (d) => d.slug === resource.diagramSlug,
          );
          if (!diagram || diagram.visibility === 'private') {
            return `Architecture diagram "${resource.diagramSlug}" was not found or is private`;
          }
          return null;
        }
        case 'guided-tour': {
          const tour = await deps.tours.findBySlug(project.id, resource.tourSlug);
          if (
            !tour ||
            tour.status !== 'published' ||
            tour.visibility === 'private'
          ) {
            return `Guided tour "${resource.tourSlug}" was not found, is not published, or is private`;
          }
          return null;
        }
        case 'playground': {
          const playground = await deps.playgrounds.findBySlug(
            project.id,
            resource.playgroundSlug,
          );
          if (
            !playground ||
            playground.status !== 'published' ||
            playground.visibility === 'private'
          ) {
            return `Playground "${resource.playgroundSlug}" was not found, is not published, or is private`;
          }
          return null;
        }
        default:
          return null;
      }
    }
    default:
      return `Unsupported learning resource "${(resource as { type: string }).type}"`;
  }
}

async function requireCachedProject(
  deps: LearningPathTargetDeps,
  slug: string,
  cache: Map<string, Project | null>,
): Promise<Project | null> {
  if (!cache.has(slug)) {
    const project = await deps.projects.findPublishedBySlug(slug);
    cache.set(slug, project);
  }
  return cache.get(slug) ?? null;
}

/**
 * Collects every unresolved item reference across all sections. Used to
 * block publishing and to surface repair hints in the admin editor.
 */
export async function collectLearningPathIssues(
  deps: LearningPathTargetDeps,
  path: Pick<LearningPath, 'sections'>,
): Promise<LearningPathReferenceIssue[]> {
  const issues: LearningPathReferenceIssue[] = [];
  const projectCache = new Map<string, Project | null>();
  for (const section of path.sections) {
    for (const item of section.items) {
      const message = await validateLearningResource(
        deps,
        item.resource,
        projectCache,
      );
      if (message) {
        issues.push({
          itemId: item.id,
          itemTitle: item.title,
          itemType: item.type,
          sectionId: section.id,
          sectionTitle: section.title,
          message,
        });
      }
    }
  }
  return issues;
}
