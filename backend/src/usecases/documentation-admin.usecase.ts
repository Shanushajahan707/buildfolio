import type { ProjectDocumentation } from '../entities/documentation.entity.js';
import type { Project } from '../entities/project.entity.js';
import type { PublicRepositories } from '../repositories/index.js';
import { AppError } from '../utils/app-error.js';
import { updateProject } from './project-management.usecase.js';
import { assertDocumentationDiagramReferences } from './architecture-admin.usecase.js';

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

export async function getProjectDocumentation(
  repos: PublicRepositories,
  slug: string,
): Promise<ProjectDocumentation | null> {
  const project = await requireProject(repos, slug);
  return project.documentation ?? null;
}

export async function updateProjectDocumentation(
  repos: PublicRepositories,
  slug: string,
  documentation: ProjectDocumentation,
): Promise<ProjectDocumentation> {
  const project = await requireProject(repos, slug);
  assertDocumentationDiagramReferences(documentation, project.architecture);
  const updated = await updateProject(repos, slug, { documentation });
  return updated.documentation as ProjectDocumentation;
}
