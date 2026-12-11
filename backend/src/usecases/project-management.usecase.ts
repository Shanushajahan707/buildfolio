import type { Project, ProjectVisibility } from '../entities/project.entity.js';
import type { PublicRepositories } from '../repositories/index.js';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import type {
  AdminProjectListOptions,
  ProjectPatch,
  ProjectWrite,
} from '../repositories/project.repository.js';
import { AppError } from '../utils/app-error.js';
import { projectSlugSchema } from '../validators/index.js';

function assertValidSlug(slug: string): void {
  if (!projectSlugSchema.safeParse(slug).success) {
    throw new AppError(400, 'Invalid project slug', 'VALIDATION_ERROR');
  }
}

async function requireProject(
  repos: PublicRepositories,
  slug: string,
): Promise<Project> {
  assertValidSlug(slug);
  const project = await repos.projects.findBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  return project;
}

function missingPublishFields(project: Project): string[] {
  const missing: string[] = [];
  if (!project.title.trim()) missing.push('title');
  if (!project.tagline.trim()) missing.push('tagline');
  if (!project.shortDescription.trim()) missing.push('shortDescription');
  if (!project.fullDescription.trim()) missing.push('fullDescription');
  if (project.technologies.length === 0) missing.push('technologies');
  return missing;
}

export async function saveProject(
  repos: PublicRepositories,
  input: ProjectWrite,
): Promise<Project> {
  assertValidSlug(input.slug);
  return repos.projects.save(input);
}

export async function publishProject(
  repos: PublicRepositories,
  slug: string,
): Promise<Project> {
  const project = await requireProject(repos, slug);
  const missing = missingPublishFields(project);
  if (missing.length > 0) {
    throw new AppError(
      422,
      'Project is not ready to publish',
      'PROJECT_NOT_PUBLISHABLE',
      { missing },
    );
  }
  const updated = await repos.projects.setPublication(slug, 'published');
  return updated ?? project;
}

export async function unpublishProject(
  repos: PublicRepositories,
  slug: string,
): Promise<Project> {
  await requireProject(repos, slug);
  const updated = await repos.projects.setPublication(slug, 'draft');
  return updated as Project;
}

export async function archiveProject(
  repos: PublicRepositories,
  slug: string,
): Promise<Project> {
  await requireProject(repos, slug);
  const updated = await repos.projects.setPublication(slug, 'archived');
  return updated as Project;
}

export async function setProjectVisibility(
  repos: PublicRepositories,
  slug: string,
  visibility: ProjectVisibility,
): Promise<Project> {
  await requireProject(repos, slug);
  const updated = await repos.projects.setVisibility(slug, visibility);
  return updated as Project;
}

export async function listAllProjectsForAdmin(
  repos: PublicRepositories,
  options?: AdminProjectListOptions,
): Promise<Project[]> {
  return repos.projects.listAll(options);
}

export async function getProjectForAdmin(
  repos: PublicRepositories,
  slug: string,
): Promise<Project> {
  return requireProject(repos, slug);
}

export async function updateProject(
  repos: PublicRepositories,
  slug: string,
  patch: ProjectPatch,
): Promise<Project> {
  const existing = await requireProject(repos, slug);
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...write } = existing;
  const cleanPatch = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  ) as ProjectPatch;
  const { id: _patchId, ...safePatch } = cleanPatch;
  return saveProject(repos, {
    ...write,
    ...safePatch,
    slug: existing.slug,
  } as ProjectWrite);
}

export async function deleteProject(
  repos: PublicRepositories,
  slug: string,
  monitoring?: MonitoringRepository,
  tours?: TourRepository,
  playgrounds?: PlaygroundRepository,
): Promise<void> {
  const project = await requireProject(repos, slug);
  const deleted = await repos.projects.deleteBySlug(slug);
  if (!deleted) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  if (monitoring) {
    try {
      await monitoring.deleteByProject(project.id);
    } catch {
      // Monitoring cleanup is best-effort; the project is already deleted.
    }
  }
  if (tours) {
    try {
      await tours.deleteByProject(project.id);
    } catch {
      // Tour cleanup is best-effort; the project is already deleted.
    }
  }
  if (playgrounds) {
    try {
      await playgrounds.deleteByProject(project.id);
    } catch {
      // Playground cleanup is best-effort; the project is already deleted.
    }
  }
}
