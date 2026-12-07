import type {
  PublicArchitectureDiagramDto,
  PublicArchitectureDiagramPageDto,
  PublicArchitectureDiagramSummaryDto,
  PublicArchitectureEdgeDto,
  PublicArchitectureFlowDto,
  PublicArchitectureIndexDto,
  PublicArchitectureNodeDto,
  PublicArchitectureOverviewDto,
} from '../entities/public.dto.js';
import type {
  ArchitectureDiagram,
  ArchitectureEdge,
  ArchitectureNode,
  ArchitectureProfile,
} from '../entities/architecture.entity.js';
import type { DocumentationPage, ProjectDocumentation } from '../entities/documentation.entity.js';
import type { Project } from '../entities/project.entity.js';
import type { PublicRepositories } from '../repositories/index.js';
import { AppError } from '../utils/app-error.js';

function sortOrdered<T extends { order?: number | undefined }>(items: T[]): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort(
      (a, b) =>
        (a.item.order ?? a.index) - (b.item.order ?? b.index) ||
        a.index - b.index,
    )
    .map(({ item }) => item);
}

function isArchitectureAccessible(profile: ArchitectureProfile): boolean {
  return profile.enabled && profile.visibility !== 'private';
}

function isDiagramPublic(diagram: ArchitectureDiagram): boolean {
  return diagram.visibility !== 'private';
}

function requireProject(project: Project | null): {
  project: Project;
  profile: ArchitectureProfile;
} {
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  const profile = project.architecture;
  if (!profile || !isArchitectureAccessible(profile)) {
    throw new AppError(404, 'Architecture not found', 'ARCHITECTURE_NOT_FOUND');
  }
  return { project, profile };
}

async function requirePublicProject(
  repos: PublicRepositories,
  slug: string,
): Promise<{ project: Project; profile: ArchitectureProfile }> {
  const project = await repos.projects.findPublishedBySlug(slug);
  return requireProject(project);
}

function publicDiagrams(profile: ArchitectureProfile): ArchitectureDiagram[] {
  return sortOrdered(profile.diagrams.filter(isDiagramPublic));
}

function toOverview(profile: ArchitectureProfile): PublicArchitectureOverviewDto {
  return {
    title: profile.title ?? null,
    summary: profile.summary ?? null,
    description: profile.description ?? null,
    style: profile.style ?? null,
    complexity: profile.complexity ?? null,
    lastUpdated: profile.lastUpdated ?? null,
    visibility: profile.visibility,
  };
}

function toDiagramSummary(
  diagram: ArchitectureDiagram,
): PublicArchitectureDiagramSummaryDto {
  return {
    id: diagram.id,
    slug: diagram.slug,
    title: diagram.title,
    description: diagram.description ?? null,
    type: diagram.type,
    order: diagram.order ?? null,
    visibility: diagram.visibility,
    nodeCount: diagram.nodes.filter((node) => node.visibility !== 'private').length,
    edgeCount: diagram.edges.length,
    flowCount: diagram.flows?.length ?? 0,
  };
}

export async function getPublicArchitectureIndex(
  repos: PublicRepositories,
  slug: string,
): Promise<PublicArchitectureIndexDto> {
  const { project, profile } = await requirePublicProject(repos, slug);
  return {
    projectSlug: project.slug,
    projectTitle: project.title,
    overview: toOverview(profile),
    diagrams: publicDiagrams(profile).map(toDiagramSummary),
  };
}

function isPagePublic(page: DocumentationPage): boolean {
  return page.status === 'published' && page.visibility !== 'private';
}

function publicPageSlugs(docs: ProjectDocumentation | null | undefined): Set<string> {
  if (!docs || !docs.enabled || docs.visibility === 'private') {
    return new Set();
  }
  return new Set(
    docs.groups
      .flatMap((group) => group.pages)
      .filter(isPagePublic)
      .map((page) => page.slug),
  );
}

function publicEndpointIds(docs: ProjectDocumentation | null | undefined): Set<string> {
  if (!docs?.enabled || docs.visibility === 'private' || !docs.api?.enabled) {
    return new Set();
  }
  return new Set(docs.api.endpoints.map((endpoint) => endpoint.id));
}

function toPublicNode(
  node: ArchitectureNode,
  pageSlugs: Set<string>,
  endpointIds: Set<string>,
): PublicArchitectureNodeDto {
  return {
    id: node.id,
    label: node.label,
    description: node.description ?? null,
    category: node.category,
    technology: node.technology ?? null,
    icon: node.icon ?? null,
    image: node.image
      ? {
          url: node.image.url,
          alt: node.image.alt,
          caption: node.image.caption ?? null,
          publicId: node.image.publicId ?? null,
        }
      : null,
    position: { x: node.position.x, y: node.position.y },
    metadata: node.metadata ?? null,
    docPageSlug:
      node.docPageSlug && pageSlugs.has(node.docPageSlug) ? node.docPageSlug : null,
    apiEndpointId:
      node.apiEndpointId && endpointIds.has(node.apiEndpointId)
        ? node.apiEndpointId
        : null,
    fields: node.fields ?? null,
    visibility: node.visibility,
  };
}

function toPublicEdge(edge: ArchitectureEdge): PublicArchitectureEdgeDto {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label ?? null,
    type: edge.type,
    direction: edge.direction,
    animated: edge.animated === true,
    description: edge.description ?? null,
    cardinality: edge.cardinality ?? null,
  };
}

function toPublicDiagram(
  diagram: ArchitectureDiagram,
  docs: ProjectDocumentation | null | undefined,
): PublicArchitectureDiagramDto {
  const pageSlugs = publicPageSlugs(docs);
  const endpointIds = publicEndpointIds(docs);
  const visibleNodeIds = new Set(
    diagram.nodes
      .filter((node) => node.visibility !== 'private')
      .map((node) => node.id),
  );
  const visibleEdges = diagram.edges.filter(
    (edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target),
  );
  const visibleEdgeIds = new Set(visibleEdges.map((edge) => edge.id));

  return {
    id: diagram.id,
    slug: diagram.slug,
    title: diagram.title,
    description: diagram.description ?? null,
    type: diagram.type,
    order: diagram.order ?? null,
    visibility: diagram.visibility,
    nodes: diagram.nodes
      .filter((node) => node.visibility !== 'private')
      .map((node) => toPublicNode(node, pageSlugs, endpointIds)),
    edges: visibleEdges.map(toPublicEdge),
    legend: (diagram.legend ?? []).map((item) => ({
      id: item.id,
      label: item.label,
      color: item.color ?? null,
      description: item.description ?? null,
    })),
    annotations: (diagram.annotations ?? [])
      .filter(
        (annotation) =>
          !annotation.nodeId || visibleNodeIds.has(annotation.nodeId),
      )
      .map((annotation) => ({
        id: annotation.id,
        text: annotation.text,
        nodeId: annotation.nodeId ?? null,
      })),
    flows: (diagram.flows ?? []).map((flow): PublicArchitectureFlowDto => {
      const steps = flow.steps
        .filter((step) => visibleNodeIds.has(step.nodeId))
        .map((step) => ({
          nodeId: step.nodeId,
          edgeId:
            step.edgeId && visibleEdgeIds.has(step.edgeId) ? step.edgeId : null,
          explanation: step.explanation,
        }));
      return {
        id: flow.id,
        title: flow.title,
        description: flow.description ?? null,
        steps,
      };
    }),
  };
}

export async function getPublicArchitectureDiagram(
  repos: PublicRepositories,
  slug: string,
  diagramSlug: string,
): Promise<PublicArchitectureDiagramPageDto> {
  const { project, profile } = await requirePublicProject(repos, slug);
  const diagrams = publicDiagrams(profile);
  const index = diagrams.findIndex((diagram) => diagram.slug === diagramSlug);
  if (index === -1) {
    throw new AppError(404, 'Architecture diagram not found', 'DIAGRAM_NOT_FOUND');
  }
  const diagram = diagrams[index]!;
  const previous = index > 0 ? diagrams[index - 1]! : null;
  const next = index < diagrams.length - 1 ? diagrams[index + 1]! : null;

  return {
    projectSlug: project.slug,
    projectTitle: project.title,
    overview: toOverview(profile),
    diagram: toPublicDiagram(diagram, project.documentation),
    previous: previous ? { slug: previous.slug, title: previous.title } : null,
    next: next ? { slug: next.slug, title: next.title } : null,
  };
}

/**
 * Resolve a single public diagram by slug — used to embed diagrams inside
 * documentation pages. Returns null when unavailable instead of throwing.
 */
export async function findPublicArchitectureDiagram(
  repos: PublicRepositories,
  slug: string,
  diagramSlug: string,
): Promise<PublicArchitectureDiagramDto | null> {
  try {
    const { project, profile } = await requirePublicProject(repos, slug);
    const diagram = publicDiagrams(profile).find((entry) => entry.slug === diagramSlug);
    if (!diagram) {
      return null;
    }
    return toPublicDiagram(diagram, project.documentation);
  } catch {
    return null;
  }
}
