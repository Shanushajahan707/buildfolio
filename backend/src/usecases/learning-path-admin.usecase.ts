import type {
  LearningPath,
  LearningPathPatch,
  LearningPathStatus,
  LearningPathWrite,
} from '../entities/learning-path.entity.js';
import { LEARNING_PATH_LIMITS } from '../entities/learning-path.entity.js';
import type { LearningPathRepository } from '../repositories/learning-path.repository.js';
import { AppError } from '../utils/app-error.js';
import {
  collectLearningPathIssues,
  type LearningPathReferenceIssue,
  type LearningPathTargetDeps,
} from './learning-path-targets.usecase.js';

export interface LearningPathAdminDeps extends LearningPathTargetDeps {
  learningPaths: LearningPathRepository;
}

async function requirePath(
  deps: LearningPathAdminDeps,
  id: string,
): Promise<LearningPath> {
  const path = await deps.learningPaths.findById(id);
  if (!path) {
    throw new AppError(404, 'Learning path not found', 'LEARNING_PATH_NOT_FOUND');
  }
  return path;
}

async function requirePathBySlug(
  deps: LearningPathAdminDeps,
  slug: string,
): Promise<LearningPath> {
  const path = await deps.learningPaths.findBySlug(slug);
  if (!path) {
    throw new AppError(404, 'Learning path not found', 'LEARNING_PATH_NOT_FOUND');
  }
  return path;
}

async function assertUniqueSlug(
  deps: LearningPathAdminDeps,
  slug: string,
  excludeId?: string,
): Promise<void> {
  const existing = await deps.learningPaths.findBySlug(slug);
  if (existing && existing.id !== excludeId) {
    throw new AppError(
      409,
      'A learning path with this slug already exists',
      'LEARNING_PATH_SLUG_CONFLICT',
    );
  }
}

function baseSlug(slug: string): string {
  return slug.slice(0, 60);
}

async function uniqueCopySlug(
  deps: LearningPathAdminDeps,
  slug: string,
): Promise<string> {
  const base = `${baseSlug(slug)}-copy`;
  let candidate = base;
  for (let suffix = 2; suffix <= 50; suffix += 1) {
    const existing = await deps.learningPaths.findBySlug(candidate);
    if (!existing) return candidate;
    candidate = `${base}-${suffix}`;
  }
  throw new AppError(
    409,
    'Could not generate a unique learning path slug',
    'LEARNING_PATH_SLUG_CONFLICT',
  );
}

export interface LearningPathAdminListResult {
  learningPaths: LearningPath[];
}

export async function listLearningPaths(
  deps: LearningPathAdminDeps,
): Promise<LearningPathAdminListResult> {
  const learningPaths = await deps.learningPaths.listAll();
  return { learningPaths };
}

export interface LearningPathAdminDetailResult {
  learningPath: LearningPath;
  issues: LearningPathReferenceIssue[];
}

export async function getLearningPath(
  deps: LearningPathAdminDeps,
  id: string,
): Promise<LearningPathAdminDetailResult> {
  const learningPath = await requirePath(deps, id);
  return {
    learningPath,
    issues: await collectLearningPathIssues(deps, learningPath),
  };
}

export async function getLearningPathBySlug(
  deps: LearningPathAdminDeps,
  slug: string,
): Promise<LearningPathAdminDetailResult> {
  const learningPath = await requirePathBySlug(deps, slug);
  return {
    learningPath,
    issues: await collectLearningPathIssues(deps, learningPath),
  };
}

export async function createLearningPath(
  deps: LearningPathAdminDeps,
  write: LearningPathWrite,
): Promise<LearningPath> {
  const existing = await deps.learningPaths.listAll();
  if (existing.length >= LEARNING_PATH_LIMITS.maxLearningPaths) {
    throw new AppError(
      422,
      `At most ${LEARNING_PATH_LIMITS.maxLearningPaths} learning paths are supported`,
      'LEARNING_PATH_LIMIT_EXCEEDED',
    );
  }
  await assertUniqueSlug(deps, write.slug);
  return deps.learningPaths.create(write);
}

export async function updateLearningPath(
  deps: LearningPathAdminDeps,
  id: string,
  patch: LearningPathPatch,
): Promise<LearningPathAdminDetailResult> {
  const existing = await requirePath(deps, id);
  if (patch.slug && patch.slug !== existing.slug) {
    await assertUniqueSlug(deps, patch.slug, existing.id);
  }
  const learningPath = await deps.learningPaths.update(existing.id, patch);
  if (!learningPath) {
    throw new AppError(404, 'Learning path not found', 'LEARNING_PATH_NOT_FOUND');
  }
  return {
    learningPath,
    issues: await collectLearningPathIssues(deps, learningPath),
  };
}

export async function deleteLearningPath(
  deps: LearningPathAdminDeps,
  id: string,
): Promise<void> {
  const path = await requirePath(deps, id);
  const deleted = await deps.learningPaths.delete(path.id);
  if (!deleted) {
    throw new AppError(404, 'Learning path not found', 'LEARNING_PATH_NOT_FOUND');
  }
}

export async function duplicateLearningPath(
  deps: LearningPathAdminDeps,
  id: string,
): Promise<LearningPath> {
  const source = await requirePath(deps, id);
  const existing = await deps.learningPaths.listAll();
  if (existing.length >= LEARNING_PATH_LIMITS.maxLearningPaths) {
    throw new AppError(
      422,
      `At most ${LEARNING_PATH_LIMITS.maxLearningPaths} learning paths are supported`,
      'LEARNING_PATH_LIMIT_EXCEEDED',
    );
  }
  const slugCopy = await uniqueCopySlug(deps, source.slug);
  const write: LearningPathWrite = {
    slug: slugCopy,
    title: `${source.title} (copy)`,
    ...(source.subtitle ? { subtitle: source.subtitle } : {}),
    ...(source.description ? { description: source.description } : {}),
    ...(source.coverImage ? { coverImage: source.coverImage } : {}),
    ...(source.category ? { category: source.category } : {}),
    difficulty: source.difficulty,
    audience: source.audience,
    ...(source.audienceLabel ? { audienceLabel: source.audienceLabel } : {}),
    ...(source.estimatedDurationMinutes !== undefined
      ? { estimatedDurationMinutes: source.estimatedDurationMinutes }
      : {}),
    visibility: 'private',
    featured: false,
    order: existing.length,
    tags: [...source.tags],
    prerequisites: [...source.prerequisites],
    objectives: [...source.objectives],
    outcomes: [...source.outcomes],
    sections: source.sections.map((section) => ({
      ...section,
      items: section.items.map((item) => ({
        ...item,
        id: `${item.id}-copy-${Date.now().toString(36)}`,
      })),
    })),
    ...(source.seo ? { seo: { ...source.seo } } : {}),
  };
  return deps.learningPaths.create(write);
}

function assertPublishable(path: LearningPath): void {
  const itemCount = path.sections.reduce(
    (sum, section) => sum + section.items.length,
    0,
  );
  if (itemCount === 0) {
    throw new AppError(
      422,
      'A published learning path must contain at least one learning item',
      'LEARNING_PATH_NOT_PUBLISHABLE',
      { reason: 'no-items' },
    );
  }
}

export async function setLearningPathStatus(
  deps: LearningPathAdminDeps,
  id: string,
  status: LearningPathStatus,
): Promise<LearningPath> {
  const path = await requirePath(deps, id);
  if (status === 'published') {
    assertPublishable(path);
    const issues = await collectLearningPathIssues(deps, path);
    if (issues.length > 0) {
      throw new AppError(
        422,
        'Learning path has unresolved resource references',
        'LEARNING_PATH_NOT_PUBLISHABLE',
        { issues },
      );
    }
    const updated = await deps.learningPaths.setStatus(
      path.id,
      'published',
      new Date(),
    );
    if (!updated) {
      throw new AppError(404, 'Learning path not found', 'LEARNING_PATH_NOT_FOUND');
    }
    return updated;
  }
  const updated = await deps.learningPaths.setStatus(path.id, status, null);
  if (!updated) {
    throw new AppError(404, 'Learning path not found', 'LEARNING_PATH_NOT_FOUND');
  }
  return updated;
}

export async function publishLearningPath(
  deps: LearningPathAdminDeps,
  id: string,
): Promise<LearningPath> {
  return setLearningPathStatus(deps, id, 'published');
}

export async function unpublishLearningPath(
  deps: LearningPathAdminDeps,
  id: string,
): Promise<LearningPath> {
  return setLearningPathStatus(deps, id, 'draft');
}

export async function archiveLearningPath(
  deps: LearningPathAdminDeps,
  id: string,
): Promise<LearningPath> {
  return setLearningPathStatus(deps, id, 'archived');
}

export async function reorderLearningPaths(
  deps: LearningPathAdminDeps,
  orderedIds: string[],
): Promise<LearningPath[]> {
  const paths = await deps.learningPaths.listAll();
  const byId = new Map(paths.map((path) => [path.id, path]));
  const seen = new Set<string>();
  for (const id of orderedIds) {
    if (!byId.has(id) || seen.has(id)) {
      throw new AppError(400, 'Invalid learning path order', 'VALIDATION_ERROR');
    }
    seen.add(id);
  }
  const updated: LearningPath[] = [];
  for (let index = 0; index < orderedIds.length; index += 1) {
    const id = orderedIds[index]!;
    const result = await deps.learningPaths.update(id, { order: index });
    if (result) updated.push(result);
  }
  let nextOrder = orderedIds.length;
  for (const path of paths) {
    if (!seen.has(path.id)) {
      const result = await deps.learningPaths.update(path.id, {
        order: nextOrder,
      });
      nextOrder += 1;
      if (result) updated.push(result);
    }
  }
  return updated.sort((a, b) => a.order - b.order);
}
