import type { Project } from '../entities/project.entity.js';
import {
  PLAYGROUND_LIMITS,
  type PlaygroundModule,
  type PlaygroundStatus,
  type ProjectPlayground,
  type ProjectPlaygroundPatch,
  type ProjectPlaygroundWrite,
} from '../entities/playground.entity.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import { AppError } from '../utils/app-error.js';
import { playgroundModuleConfigSchema } from '../validators/playground.validator.js';

export interface PlaygroundAdminDeps {
  projects: ProjectRepository;
  playgrounds: PlaygroundRepository;
}

async function requireProject(
  deps: PlaygroundAdminDeps,
  slug: string,
): Promise<Project> {
  const project = await deps.projects.findBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  return project;
}

async function requirePlayground(
  deps: PlaygroundAdminDeps,
  project: Project,
  playgroundId: string,
): Promise<ProjectPlayground> {
  const playground = await deps.playgrounds.findById(playgroundId);
  if (!playground || playground.projectId !== project.id) {
    throw new AppError(
      404,
      'Playground not found',
      'PLAYGROUND_NOT_FOUND',
    );
  }
  return playground;
}

async function assertUniqueSlug(
  deps: PlaygroundAdminDeps,
  project: Project,
  slug: string,
  excludePlaygroundId?: string,
): Promise<void> {
  const existing = await deps.playgrounds.findBySlug(project.id, slug);
  if (existing && existing.id !== excludePlaygroundId) {
    throw new AppError(
      409,
      'A playground with this slug already exists for the project',
      'PLAYGROUND_SLUG_CONFLICT',
    );
  }
}

function baseSlug(slug: string): string {
  return slug.slice(0, 60);
}

async function uniqueCopySlug(
  deps: PlaygroundAdminDeps,
  project: Project,
  slug: string,
): Promise<string> {
  const base = `${baseSlug(slug)}-copy`;
  let candidate = base;
  for (let suffix = 2; suffix <= 50; suffix += 1) {
    const existing = await deps.playgrounds.findBySlug(project.id, candidate);
    if (!existing) return candidate;
    candidate = `${base}-${suffix}`;
  }
  throw new AppError(
    409,
    'Could not generate a unique playground slug',
    'PLAYGROUND_SLUG_CONFLICT',
  );
}

export interface PlaygroundAdminListResult {
  playgrounds: ProjectPlayground[];
}

export async function listProjectPlaygrounds(
  deps: PlaygroundAdminDeps,
  slug: string,
): Promise<PlaygroundAdminListResult> {
  const project = await requireProject(deps, slug);
  const playgrounds = await deps.playgrounds.listForProject(project.id);
  return { playgrounds };
}

export async function getProjectPlayground(
  deps: PlaygroundAdminDeps,
  slug: string,
  playgroundId: string,
): Promise<ProjectPlayground> {
  const project = await requireProject(deps, slug);
  return requirePlayground(deps, project, playgroundId);
}

export async function createProjectPlayground(
  deps: PlaygroundAdminDeps,
  slug: string,
  write: ProjectPlaygroundWrite,
): Promise<ProjectPlayground> {
  const project = await requireProject(deps, slug);
  const existing = await deps.playgrounds.listForProject(project.id);
  if (existing.length >= PLAYGROUND_LIMITS.maxPlaygroundsPerProject) {
    throw new AppError(
      422,
      `A project can have at most ${PLAYGROUND_LIMITS.maxPlaygroundsPerProject} playgrounds`,
      'PLAYGROUND_LIMIT_EXCEEDED',
    );
  }
  await assertUniqueSlug(deps, project, write.slug);
  return deps.playgrounds.create(project.id, project.slug, write);
}

export async function updateProjectPlayground(
  deps: PlaygroundAdminDeps,
  slug: string,
  playgroundId: string,
  patch: ProjectPlaygroundPatch,
): Promise<ProjectPlayground> {
  const project = await requireProject(deps, slug);
  const existing = await requirePlayground(deps, project, playgroundId);
  if (patch.slug && patch.slug !== existing.slug) {
    await assertUniqueSlug(deps, project, patch.slug, existing.id);
  }
  const playground = await deps.playgrounds.update(existing.id, patch);
  if (!playground) {
    throw new AppError(
      404,
      'Playground not found',
      'PLAYGROUND_NOT_FOUND',
    );
  }
  return playground;
}

export async function deleteProjectPlayground(
  deps: PlaygroundAdminDeps,
  slug: string,
  playgroundId: string,
): Promise<void> {
  const project = await requireProject(deps, slug);
  const playground = await requirePlayground(deps, project, playgroundId);
  const deleted = await deps.playgrounds.delete(playground.id);
  if (!deleted) {
    throw new AppError(
      404,
      'Playground not found',
      'PLAYGROUND_NOT_FOUND',
    );
  }
}

export async function duplicateProjectPlayground(
  deps: PlaygroundAdminDeps,
  slug: string,
  playgroundId: string,
): Promise<ProjectPlayground> {
  const project = await requireProject(deps, slug);
  const source = await requirePlayground(deps, project, playgroundId);
  const existing = await deps.playgrounds.listForProject(project.id);
  if (existing.length >= PLAYGROUND_LIMITS.maxPlaygroundsPerProject) {
    throw new AppError(
      422,
      `A project can have at most ${PLAYGROUND_LIMITS.maxPlaygroundsPerProject} playgrounds`,
      'PLAYGROUND_LIMIT_EXCEEDED',
    );
  }
  const slugCopy = await uniqueCopySlug(deps, project, source.slug);
  const write: ProjectPlaygroundWrite = {
    slug: slugCopy,
    title: `${source.title} (copy)`,
    ...(source.subtitle ? { subtitle: source.subtitle } : {}),
    ...(source.description ? { description: source.description } : {}),
    ...(source.coverImage ? { coverImage: source.coverImage } : {}),
    playgroundType: source.playgroundType,
    visibility: 'private',
    featured: false,
    order: existing.length,
    ...(source.estimatedDurationMinutes !== undefined
      ? { estimatedDurationMinutes: source.estimatedDurationMinutes }
      : {}),
    difficulty: source.difficulty,
    audience: source.audience,
    ...(source.audienceLabel ? { audienceLabel: source.audienceLabel } : {}),
    ...(source.demoNotice ? { demoNotice: source.demoNotice } : {}),
    modules: source.modules.map((module) => ({
      ...module,
      id: `${module.id}-copy-${Date.now().toString(36)}`,
    })),
  };
  return deps.playgrounds.create(project.id, project.slug, write);
}

function moduleConfigIssues(module: PlaygroundModule): string[] {
  const issues: string[] = [];
  if (!module.enabled) return issues;
  const parsed = playgroundModuleConfigSchema.safeParse(module.config);
  if (!parsed.success) {
    issues.push(
      ...parsed.error.issues.map(
        (issue) => `${module.title || module.id}: ${issue.message}`,
      ),
    );
  }
  return issues;
}

function assertPublishable(playground: ProjectPlayground): void {
  const enabledModules = playground.modules.filter((module) => module.enabled);
  if (enabledModules.length === 0) {
    throw new AppError(
      422,
      'A published playground must contain at least one enabled module',
      'PLAYGROUND_NOT_PUBLISHABLE',
      { reason: 'no-enabled-modules' },
    );
  }
  const issues = enabledModules.flatMap(moduleConfigIssues);
  if (issues.length > 0) {
    throw new AppError(
      422,
      'Playground has invalid module configuration',
      'PLAYGROUND_NOT_PUBLISHABLE',
      { issues },
    );
  }
}

export async function setProjectPlaygroundStatus(
  deps: PlaygroundAdminDeps,
  slug: string,
  playgroundId: string,
  status: PlaygroundStatus,
): Promise<ProjectPlayground> {
  const project = await requireProject(deps, slug);
  const playground = await requirePlayground(deps, project, playgroundId);
  if (status === 'published') {
    assertPublishable(playground);
    const updated = await deps.playgrounds.setStatus(
      playground.id,
      'published',
      new Date(),
    );
    if (!updated) {
      throw new AppError(
        404,
        'Playground not found',
        'PLAYGROUND_NOT_FOUND',
      );
    }
    return updated;
  }
  const updated = await deps.playgrounds.setStatus(playground.id, status, null);
  if (!updated) {
    throw new AppError(404, 'Playground not found', 'PLAYGROUND_NOT_FOUND');
  }
  return updated;
}

export async function publishProjectPlayground(
  deps: PlaygroundAdminDeps,
  slug: string,
  playgroundId: string,
): Promise<ProjectPlayground> {
  return setProjectPlaygroundStatus(deps, slug, playgroundId, 'published');
}

export async function archiveProjectPlayground(
  deps: PlaygroundAdminDeps,
  slug: string,
  playgroundId: string,
): Promise<ProjectPlayground> {
  return setProjectPlaygroundStatus(deps, slug, playgroundId, 'archived');
}

export async function unpublishProjectPlayground(
  deps: PlaygroundAdminDeps,
  slug: string,
  playgroundId: string,
): Promise<ProjectPlayground> {
  return setProjectPlaygroundStatus(deps, slug, playgroundId, 'draft');
}

export async function reorderProjectPlaygrounds(
  deps: PlaygroundAdminDeps,
  slug: string,
  orderedIds: string[],
): Promise<ProjectPlayground[]> {
  const project = await requireProject(deps, slug);
  const playgrounds = await deps.playgrounds.listForProject(project.id);
  const byId = new Map(playgrounds.map((playground) => [playground.id, playground]));
  const seen = new Set<string>();
  for (const id of orderedIds) {
    if (!byId.has(id) || seen.has(id)) {
      throw new AppError(400, 'Invalid playground order', 'VALIDATION_ERROR');
    }
    seen.add(id);
  }
  const updated: ProjectPlayground[] = [];
  for (let index = 0; index < orderedIds.length; index += 1) {
    const id = orderedIds[index]!;
    const result = await deps.playgrounds.update(id, { order: index });
    if (result) updated.push(result);
  }
  let nextOrder = orderedIds.length;
  for (const playground of playgrounds) {
    if (!seen.has(playground.id)) {
      const result = await deps.playgrounds.update(playground.id, {
        order: nextOrder,
      });
      nextOrder += 1;
      if (result) updated.push(result);
    }
  }
  return updated.sort((a, b) => a.order - b.order);
}
