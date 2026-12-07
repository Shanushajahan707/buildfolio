import type { ArchitectureProfile } from '../entities/architecture.entity.js';
import type {
  DocumentationPage,
  ProjectDocumentation,
} from '../entities/documentation.entity.js';
import type { Project } from '../entities/project.entity.js';
import type { PublicRepositories } from '../repositories/index.js';
import { AppError } from '../utils/app-error.js';
import { updateProject } from './project-management.usecase.js';

async function requireProject(
  repos: PublicRepositories,
  slug: string,
): Promise<Project> {
  const project = await repos.projects.findBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  return project;
}

function allDocPages(docs: ProjectDocumentation | null | undefined): DocumentationPage[] {
  if (!docs) return [];
  return docs.groups.flatMap((group) => group.pages);
}

/** Node-level references that must resolve inside the project's documentation. */
export function collectArchitectureReferences(profile: ArchitectureProfile): {
  docPageSlugs: Set<string>;
  endpointIds: Set<string>;
} {
  const docPageSlugs = new Set<string>();
  const endpointIds = new Set<string>();
  for (const diagram of profile.diagrams) {
    for (const node of diagram.nodes) {
      if (node.docPageSlug) docPageSlugs.add(node.docPageSlug);
      if (node.apiEndpointId) endpointIds.add(node.apiEndpointId);
    }
  }
  return { docPageSlugs, endpointIds };
}

/** Diagram slugs referenced by `architecture-diagram` documentation blocks. */
export function collectDocumentationDiagramReferences(
  docs: ProjectDocumentation | null | undefined,
): Set<string> {
  const slugs = new Set<string>();
  if (!docs) return slugs;
  for (const group of docs.groups) {
    for (const page of group.pages) {
      for (const block of page.content) {
        if (block.type === 'architecture-diagram') {
          slugs.add(block.diagramSlug);
        }
      }
    }
  }
  return slugs;
}

/**
 * Cross-entity integrity: every documentation/API reference used by
 * architecture nodes must exist in the project's documentation model.
 */
export function assertArchitectureReferences(
  profile: ArchitectureProfile,
  docs: ProjectDocumentation | null | undefined,
): void {
  const { docPageSlugs, endpointIds } = collectArchitectureReferences(profile);
  const pages = allDocPages(docs);
  const pageSlugs = new Set(pages.map((page) => page.slug));
  const endpoints = new Set(docs?.api?.endpoints.map((endpoint) => endpoint.id) ?? []);

  const missingPages = [...docPageSlugs].filter((slug) => !pageSlugs.has(slug));
  const missingEndpoints = [...endpointIds].filter((id) => !endpoints.has(id));

  if (missingPages.length > 0 || missingEndpoints.length > 0) {
    throw new AppError(
      422,
      'Architecture references could not be resolved',
      'ARCHITECTURE_REFERENCE_ERROR',
      {
        missingDocPages: missingPages,
        missingApiEndpoints: missingEndpoints,
      },
    );
  }
}

/**
 * Documentation blocks may embed architecture diagrams; every referenced slug
 * must exist in the project's architecture model.
 */
export function assertDocumentationDiagramReferences(
  docs: ProjectDocumentation | null | undefined,
  profile: ArchitectureProfile | null | undefined,
): void {
  const slugs = collectDocumentationDiagramReferences(docs);
  if (slugs.size === 0) return;
  const diagramSlugs = new Set(profile?.diagrams.map((diagram) => diagram.slug) ?? []);
  const missing = [...slugs].filter((slug) => !diagramSlugs.has(slug));
  if (missing.length > 0) {
    throw new AppError(
      422,
      'Documentation references unknown architecture diagrams',
      'DOCUMENTATION_DIAGRAM_REFERENCE_ERROR',
      { missingDiagramSlugs: missing },
    );
  }
}

export async function getProjectArchitecture(
  repos: PublicRepositories,
  slug: string,
): Promise<ArchitectureProfile | null> {
  const project = await requireProject(repos, slug);
  return project.architecture ?? null;
}

export async function updateProjectArchitecture(
  repos: PublicRepositories,
  slug: string,
  architecture: ArchitectureProfile,
): Promise<ArchitectureProfile> {
  const project = await requireProject(repos, slug);
  assertArchitectureReferences(architecture, project.documentation);
  assertDocumentationDiagramReferences(project.documentation, architecture);
  const updated = await updateProject(repos, slug, { architecture });
  return updated.architecture as ArchitectureProfile;
}
