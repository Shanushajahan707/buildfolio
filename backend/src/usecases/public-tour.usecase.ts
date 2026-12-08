import type { Project } from '../entities/project.entity.js';
import type {
  PublicTourDetailDto,
  PublicTourImageDto,
  PublicTourStepDto,
  PublicTourStepPreviewDto,
  PublicTourSummaryDto,
} from '../entities/public.dto.js';
import type { ProjectTour, TourStep, TourTarget } from '../entities/tour.entity.js';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import { AppError } from '../utils/app-error.js';
import { overallHealthStatus } from './public-monitoring.usecase.js';
import { validateTourTarget } from './tour-targets.usecase.js';

export interface PublicTourDeps {
  projects: ProjectRepository;
  tours: TourRepository;
  monitoring?: MonitoringRepository | undefined;
}

function toImageDto(image: ProjectTour['coverImage']): PublicTourImageDto | null {
  if (!image) return null;
  return {
    url: image.url,
    alt: image.alt,
    caption: image.caption ?? null,
    publicId: image.publicId ?? null,
  };
}

function toSummaryDto(tour: ProjectTour): PublicTourSummaryDto {
  return {
    slug: tour.slug,
    title: tour.title,
    subtitle: tour.subtitle ?? null,
    description: tour.description ?? null,
    coverImage: toImageDto(tour.coverImage),
    estimatedDurationMinutes: tour.estimatedDurationMinutes ?? null,
    difficulty: tour.difficulty,
    audience: tour.audience,
    audienceLabel: tour.audienceLabel ?? null,
    stepCount: tour.steps.filter((step) => step.visibility !== 'private').length,
    featured: tour.featured,
  };
}

function excerptFromBlocks(
  blocks: { type: string; text?: string }[],
  maxLength = 280,
): string | null {
  for (const block of blocks) {
    if ((block.type === 'paragraph' || block.type === 'text') && block.text) {
      const flat = block.text.replace(/\s+/g, ' ').trim();
      if (!flat) continue;
      return flat.length > maxLength ? `${flat.slice(0, maxLength - 1)}…` : flat;
    }
  }
  return null;
}

function findDocPage(project: Project, pageSlug: string) {
  for (const group of project.documentation?.groups ?? []) {
    const page = group.pages.find((entry) => entry.slug === pageSlug);
    if (page) return { group, page };
  }
  return null;
}

async function monitoringPreview(
  deps: PublicTourDeps,
  project: Project,
): Promise<Extract<PublicTourStepPreviewDto, { kind: 'monitoring-status' }>> {
  const fallback = {
    kind: 'monitoring-status' as const,
    monitored: false,
    overallStatus: 'unknown' as const,
    resourceCount: 0,
  };
  if (!deps.monitoring) return fallback;
  const config = await deps.monitoring.getConfig(project.id);
  if (!config?.enabled || config.visibility !== 'public') return fallback;
  const resources = await deps.monitoring.listResourcesForProject(project.id);
  const visible = resources.filter(
    (resource) => resource.enabled && resource.visibility === 'public',
  );
  return {
    kind: 'monitoring-status',
    monitored: visible.length > 0,
    overallStatus: overallHealthStatus(visible.map((resource) => resource.status)),
    resourceCount: visible.length,
  };
}

async function resolvePreview(
  deps: PublicTourDeps,
  project: Project,
  target: TourTarget,
): Promise<PublicTourStepPreviewDto | null> {
  switch (target.type) {
    case 'project-overview':
      return { kind: 'project-overview' };
    case 'custom-content':
      return { kind: 'custom-content' };
    case 'external-link':
      return { kind: 'external-link', url: target.url };
    case 'story-section':
      return { kind: 'story-section', section: target.section };
    case 'story-block': {
      const block = project.story?.blocks?.find((b) => b.id === target.blockId);
      if (!block) return null;
      return {
        kind: 'story-block',
        blockId: block.id,
        blockType: block.type,
        title: block.title ?? null,
      };
    }
    case 'documentation-page': {
      const entry = findDocPage(project, target.pageSlug);
      if (!entry) return null;
      return {
        kind: 'documentation-page',
        pageSlug: entry.page.slug,
        pageTitle: entry.page.title,
        description: entry.page.description ?? null,
        excerpt: excerptFromBlocks(entry.page.content),
      };
    }
    case 'documentation-block': {
      const entry = findDocPage(project, target.pageSlug);
      if (!entry) return null;
      const block = entry.page.content.find((b) => b.id === target.blockId);
      if (!block) return null;
      return {
        kind: 'documentation-block',
        pageSlug: entry.page.slug,
        pageTitle: entry.page.title,
        blockId: block.id,
        blockTitle: block.title ?? null,
        blockType: block.type,
      };
    }
    case 'architecture-diagram': {
      const diagram = project.architecture?.diagrams.find(
        (d) => d.slug === target.diagramSlug,
      );
      if (!diagram) return null;
      return {
        kind: 'architecture-diagram',
        diagramSlug: diagram.slug,
        title: diagram.title,
        description: diagram.description ?? null,
        diagramType: diagram.type,
      };
    }
    case 'architecture-node': {
      const diagram = project.architecture?.diagrams.find(
        (d) => d.slug === target.diagramSlug,
      );
      const node = diagram?.nodes.find((n) => n.id === target.nodeId);
      if (!diagram || !node) return null;
      const relatedEdges = diagram.edges
        .filter((edge) => edge.source === node.id || edge.target === node.id)
        .map((edge) => ({
          id: edge.id,
          direction:
            edge.source === node.id && edge.target === node.id
              ? ('both' as const)
              : edge.source === node.id
                ? ('out' as const)
                : ('in' as const),
          type: edge.type,
        }));
      return {
        kind: 'architecture-node',
        diagramSlug: diagram.slug,
        nodeId: node.id,
        label: node.label,
        description: node.description ?? null,
        technology: node.technology ?? null,
        category: node.category,
        relatedEdges,
      };
    }
    case 'architecture-flow': {
      const diagram = project.architecture?.diagrams.find(
        (d) => d.slug === target.diagramSlug,
      );
      const flow = diagram?.flows?.find((f) => f.id === target.flowId);
      if (!diagram || !flow) return null;
      return {
        kind: 'architecture-flow',
        diagramSlug: diagram.slug,
        flowId: flow.id,
        title: flow.title,
        description: flow.description ?? null,
        stepCount: flow.steps.length,
      };
    }
    case 'api-endpoint': {
      const endpoint = project.documentation?.api?.endpoints.find(
        (e) => e.id === target.endpointId,
      );
      if (!endpoint) return null;
      return {
        kind: 'api-endpoint',
        endpointId: endpoint.id,
        method: endpoint.method,
        path: endpoint.path,
        name: endpoint.name,
        description: endpoint.description ?? null,
        group: endpoint.group,
      };
    }
    case 'monitoring-status':
      return monitoringPreview(deps, project);
    default:
      return null;
  }
}

async function toStepDto(
  deps: PublicTourDeps,
  project: Project,
  step: TourStep,
): Promise<PublicTourStepDto> {
  const reason = validateTourTarget(project, step.target);
  const available = reason === null;
  const preview = available ? await resolvePreview(deps, project, step.target) : null;
  return {
    id: step.id,
    title: step.title,
    description: step.description ?? null,
    estimatedDurationMinutes: step.estimatedDurationMinutes ?? null,
    order: step.order,
    content: step.content,
    target: step.target,
    completionMode: step.completionMode,
    optional: step.optional,
    available,
    unavailableReason: reason,
    preview,
  };
}

/**
 * Public tour list for a project detail page. Only published tours with
 * `visibility: 'public'` are listed; unlisted tours are reachable by direct
 * link only.
 */
export async function listPublicProjectTours(
  deps: PublicTourDeps,
  slug: string,
): Promise<{ projectSlug: string; projectTitle: string; tours: PublicTourSummaryDto[] }> {
  const project = await deps.projects.findPublishedBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  const tours = await deps.tours.listPublicForProject(project.id);
  return {
    projectSlug: project.slug,
    projectTitle: project.title,
    tours: tours.map(toSummaryDto),
  };
}

/**
 * Single public tour. Published + non-private tours only; `unlisted` tours
 * resolve here for direct links (the frontend marks them noindex).
 */
export async function getPublicProjectTour(
  deps: PublicTourDeps,
  slug: string,
  tourSlug: string,
): Promise<PublicTourDetailDto> {
  const project = await deps.projects.findPublishedBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  const tour = await deps.tours.findBySlug(project.id, tourSlug);
  if (!tour || tour.status !== 'published' || tour.visibility === 'private') {
    throw new AppError(404, 'Tour not found', 'TOUR_NOT_FOUND');
  }
  const visibleSteps = tour.steps
    .filter((step) => step.visibility !== 'private')
    .sort((a, b) => a.order - b.order);
  const steps: PublicTourStepDto[] = [];
  for (const step of visibleSteps) {
    steps.push(await toStepDto(deps, project, step));
  }
  return {
    projectSlug: project.slug,
    projectTitle: project.title,
    slug: tour.slug,
    title: tour.title,
    subtitle: tour.subtitle ?? null,
    description: tour.description ?? null,
    coverImage: toImageDto(tour.coverImage),
    estimatedDurationMinutes: tour.estimatedDurationMinutes ?? null,
    difficulty: tour.difficulty,
    audience: tour.audience,
    audienceLabel: tour.audienceLabel ?? null,
    visibility: tour.visibility === 'unlisted' ? 'unlisted' : 'public',
    stepCount: steps.length,
    steps,
  };
}
