import type { Project } from '../entities/project.entity.js';
import type { StorySectionKey } from '../entities/story.entity.js';
import type { TourStep, TourTarget } from '../entities/tour.entity.js';

export interface TourReferenceIssue {
  stepId: string;
  stepTitle: string;
  targetType: TourTarget['type'];
  message: string;
}

function docPages(project: Project) {
  return (project.documentation?.groups ?? []).flatMap((group) =>
    group.pages.map((page) => ({ group, page })),
  );
}

function publicDocPage(project: Project, pageSlug: string) {
  const entry = docPages(project).find(({ page }) => page.slug === pageSlug);
  if (!entry) return null;
  const { page } = entry;
  if (page.status !== 'published' || page.visibility === 'private') return null;
  return { group: entry.group, page };
}

export function storySectionHasContent(
  project: Project,
  section: StorySectionKey,
): boolean {
  const story = project.story;
  if (!story) return false;
  switch (section) {
    case 'journey':
      return Boolean(story.journey && Object.values(story.journey).some(Boolean));
    case 'timeline':
      return Boolean(story.timeline && story.timeline.length > 0);
    case 'architecture':
      return Boolean(
        story.architecture &&
          Object.values(story.architecture).some(
            (value) => value !== undefined && (!Array.isArray(value) || value.length > 0),
          ),
      );
    case 'blocks':
      return Boolean(story.blocks && story.blocks.length > 0);
    case 'metrics':
      return Boolean(story.metrics && story.metrics.length > 0);
    case 'versions':
      return Boolean(story.versions && story.versions.length > 0);
    default:
      return false;
  }
}

/**
 * Returns an error message when the target cannot be resolved against the
 * project's current content, or null when the reference is valid.
 * `monitoringAvailable` lets callers inject whether public monitoring data
 * exists; monitoring-status targets are informational and never hard-fail.
 */
export function validateTourTarget(
  project: Project,
  target: TourTarget,
): string | null {
  switch (target.type) {
    case 'project-overview':
    case 'monitoring-status':
    case 'custom-content':
      return null;
    case 'external-link':
      return null; // URL shape already enforced by the validator
    case 'story-section':
      return storySectionHasContent(project, target.section)
        ? null
        : `Story section "${target.section}" has no published content`;
    case 'story-block': {
      const block = project.story?.blocks?.find((b) => b.id === target.blockId);
      return block ? null : `Story block "${target.blockId}" was not found`;
    }
    case 'documentation-page': {
      if (!project.documentation?.enabled) {
        return 'Project documentation is not enabled';
      }
      return publicDocPage(project, target.pageSlug)
        ? null
        : `Documentation page "${target.pageSlug}" was not found or is not public`;
    }
    case 'documentation-block': {
      if (!project.documentation?.enabled) {
        return 'Project documentation is not enabled';
      }
      const entry = publicDocPage(project, target.pageSlug);
      if (!entry) {
        return `Documentation page "${target.pageSlug}" was not found or is not public`;
      }
      return entry.page.content.some((block) => block.id === target.blockId)
        ? null
        : `Documentation block "${target.blockId}" was not found on page "${target.pageSlug}"`;
    }
    case 'architecture-diagram': {
      const profile = project.architecture;
      if (!profile?.enabled) return 'Project architecture is not enabled';
      const diagram = profile.diagrams.find((d) => d.slug === target.diagramSlug);
      if (!diagram || diagram.visibility === 'private') {
        return `Architecture diagram "${target.diagramSlug}" was not found or is private`;
      }
      return null;
    }
    case 'architecture-node': {
      const profile = project.architecture;
      if (!profile?.enabled) return 'Project architecture is not enabled';
      const diagram = profile.diagrams.find((d) => d.slug === target.diagramSlug);
      if (!diagram || diagram.visibility === 'private') {
        return `Architecture diagram "${target.diagramSlug}" was not found or is private`;
      }
      const node = diagram.nodes.find((n) => n.id === target.nodeId);
      if (!node || node.visibility === 'private') {
        return `Architecture node "${target.nodeId}" was not found or is private`;
      }
      return null;
    }
    case 'architecture-flow': {
      const profile = project.architecture;
      if (!profile?.enabled) return 'Project architecture is not enabled';
      const diagram = profile.diagrams.find((d) => d.slug === target.diagramSlug);
      if (!diagram || diagram.visibility === 'private') {
        return `Architecture diagram "${target.diagramSlug}" was not found or is private`;
      }
      return diagram.flows?.some((flow) => flow.id === target.flowId)
        ? null
        : `Architecture flow "${target.flowId}" was not found on diagram "${target.diagramSlug}"`;
    }
    case 'api-endpoint': {
      const api = project.documentation?.api;
      if (!api?.enabled) return 'Project API documentation is not enabled';
      return api.endpoints.some((endpoint) => endpoint.id === target.endpointId)
        ? null
        : `API endpoint "${target.endpointId}" was not found`;
    }
    default:
      return `Unsupported tour target "${(target as { type: string }).type}"`;
  }
}

/**
 * Collects every unresolved step target. Used to block publishing and to
 * surface repair hints in the admin editor. Drafts may contain incomplete
 * references; only published tours must be clean.
 */
export function collectTourReferenceIssues(
  project: Project,
  steps: Pick<TourStep, 'id' | 'title' | 'target'>[],
): TourReferenceIssue[] {
  const issues: TourReferenceIssue[] = [];
  for (const step of steps) {
    const message = validateTourTarget(project, step.target);
    if (message) {
      issues.push({
        stepId: step.id,
        stepTitle: step.title,
        targetType: step.target.type,
        message,
      });
    }
  }
  return issues;
}
