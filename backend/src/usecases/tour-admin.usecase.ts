import type { Project } from '../entities/project.entity.js';
import type {
  ProjectTour,
  ProjectTourPatch,
  ProjectTourWrite,
  TourStatus,
} from '../entities/tour.entity.js';
import { TOUR_LIMITS } from '../entities/tour.entity.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { TourRepository } from '../repositories/tour.repository.js';
import { AppError } from '../utils/app-error.js';
import {
  collectTourReferenceIssues,
  type TourReferenceIssue,
} from './tour-targets.usecase.js';

export interface TourAdminDeps {
  projects: ProjectRepository;
  tours: TourRepository;
}

async function requireProject(
  deps: TourAdminDeps,
  slug: string,
): Promise<Project> {
  const project = await deps.projects.findBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  return project;
}

async function requireTour(
  deps: TourAdminDeps,
  project: Project,
  tourId: string,
): Promise<ProjectTour> {
  const tour = await deps.tours.findById(tourId);
  if (!tour || tour.projectId !== project.id) {
    throw new AppError(404, 'Tour not found', 'TOUR_NOT_FOUND');
  }
  return tour;
}

async function assertUniqueSlug(
  deps: TourAdminDeps,
  project: Project,
  slug: string,
  excludeTourId?: string,
): Promise<void> {
  const existing = await deps.tours.findBySlug(project.id, slug);
  if (existing && existing.id !== excludeTourId) {
    throw new AppError(
      409,
      'A tour with this slug already exists for the project',
      'TOUR_SLUG_CONFLICT',
    );
  }
}

export interface TourAdminListResult {
  tours: ProjectTour[];
}

export async function listProjectTours(
  deps: TourAdminDeps,
  slug: string,
): Promise<TourAdminListResult> {
  const project = await requireProject(deps, slug);
  const tours = await deps.tours.listForProject(project.id);
  return { tours };
}

export interface TourAdminDetailResult {
  tour: ProjectTour;
  issues: TourReferenceIssue[];
}

export async function getProjectTour(
  deps: TourAdminDeps,
  slug: string,
  tourId: string,
): Promise<TourAdminDetailResult> {
  const project = await requireProject(deps, slug);
  const tour = await requireTour(deps, project, tourId);
  return {
    tour,
    issues: collectTourReferenceIssues(project, tour.steps),
  };
}

export async function createProjectTour(
  deps: TourAdminDeps,
  slug: string,
  write: ProjectTourWrite,
): Promise<ProjectTour> {
  const project = await requireProject(deps, slug);
  const existing = await deps.tours.listForProject(project.id);
  if (existing.length >= TOUR_LIMITS.maxToursPerProject) {
    throw new AppError(
      422,
      `A project can have at most ${TOUR_LIMITS.maxToursPerProject} tours`,
      'TOUR_LIMIT_EXCEEDED',
    );
  }
  await assertUniqueSlug(deps, project, write.slug);
  return deps.tours.create(project.id, project.slug, write);
}

export async function updateProjectTour(
  deps: TourAdminDeps,
  slug: string,
  tourId: string,
  patch: ProjectTourPatch,
): Promise<TourAdminDetailResult> {
  const project = await requireProject(deps, slug);
  const existing = await requireTour(deps, project, tourId);
  if (patch.slug && patch.slug !== existing.slug) {
    await assertUniqueSlug(deps, project, patch.slug, existing.id);
  }
  const tour = await deps.tours.update(existing.id, patch);
  if (!tour) {
    throw new AppError(404, 'Tour not found', 'TOUR_NOT_FOUND');
  }
  return {
    tour,
    issues: collectTourReferenceIssues(project, tour.steps),
  };
}

export async function deleteProjectTour(
  deps: TourAdminDeps,
  slug: string,
  tourId: string,
): Promise<void> {
  const project = await requireProject(deps, slug);
  const tour = await requireTour(deps, project, tourId);
  const deleted = await deps.tours.delete(tour.id);
  if (!deleted) {
    throw new AppError(404, 'Tour not found', 'TOUR_NOT_FOUND');
  }
}

function assertPublishable(
  project: Project,
  tour: ProjectTour,
): void {
  const visibleSteps = tour.steps.filter((step) => step.visibility !== 'private');
  if (visibleSteps.length === 0) {
    throw new AppError(
      422,
      'A published tour must contain at least one public step',
      'TOUR_NOT_PUBLISHABLE',
      { reason: 'no-visible-steps' },
    );
  }
  const issues = collectTourReferenceIssues(project, tour.steps);
  if (issues.length > 0) {
    throw new AppError(
      422,
      'Tour has unresolved step references',
      'TOUR_NOT_PUBLISHABLE',
      { issues },
    );
  }
}

export async function setProjectTourStatus(
  deps: TourAdminDeps,
  slug: string,
  tourId: string,
  status: TourStatus,
): Promise<ProjectTour> {
  const project = await requireProject(deps, slug);
  const tour = await requireTour(deps, project, tourId);
  if (status === 'published') {
    assertPublishable(project, tour);
    const updated = await deps.tours.setStatus(tour.id, 'published', new Date());
    if (!updated) throw new AppError(404, 'Tour not found', 'TOUR_NOT_FOUND');
    return updated;
  }
  const updated = await deps.tours.setStatus(tour.id, status, null);
  if (!updated) throw new AppError(404, 'Tour not found', 'TOUR_NOT_FOUND');
  return updated;
}

export async function publishProjectTour(
  deps: TourAdminDeps,
  slug: string,
  tourId: string,
): Promise<ProjectTour> {
  return setProjectTourStatus(deps, slug, tourId, 'published');
}

export async function archiveProjectTour(
  deps: TourAdminDeps,
  slug: string,
  tourId: string,
): Promise<ProjectTour> {
  return setProjectTourStatus(deps, slug, tourId, 'archived');
}

export async function unpublishProjectTour(
  deps: TourAdminDeps,
  slug: string,
  tourId: string,
): Promise<ProjectTour> {
  return setProjectTourStatus(deps, slug, tourId, 'draft');
}

export async function reorderProjectTours(
  deps: TourAdminDeps,
  slug: string,
  orderedIds: string[],
): Promise<ProjectTour[]> {
  const project = await requireProject(deps, slug);
  const tours = await deps.tours.listForProject(project.id);
  const byId = new Map(tours.map((tour) => [tour.id, tour]));
  const seen = new Set<string>();
  for (const id of orderedIds) {
    if (!byId.has(id) || seen.has(id)) {
      throw new AppError(400, 'Invalid tour order', 'VALIDATION_ERROR');
    }
    seen.add(id);
  }
  const updated: ProjectTour[] = [];
  for (let index = 0; index < orderedIds.length; index += 1) {
    const id = orderedIds[index]!;
    const result = await deps.tours.update(id, { order: index });
    if (result) updated.push(result);
  }
  // Tours missing from the payload keep their relative order after the
  // explicitly ordered ones.
  let nextOrder = orderedIds.length;
  for (const tour of tours) {
    if (!seen.has(tour.id)) {
      const result = await deps.tours.update(tour.id, { order: nextOrder });
      nextOrder += 1;
      if (result) updated.push(result);
    }
  }
  return updated.sort((a, b) => a.order - b.order);
}
