import type {
  PublicPlaygroundDetailDto,
  PublicPlaygroundImageDto,
  PublicPlaygroundModuleDto,
  PublicPlaygroundSummaryDto,
} from '../entities/public.dto.js';
import type {
  PlaygroundModule,
  ProjectPlayground,
} from '../entities/playground.entity.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { PlaygroundRepository } from '../repositories/playground.repository.js';
import { AppError } from '../utils/app-error.js';

export interface PublicPlaygroundDeps {
  projects: ProjectRepository;
  playgrounds: PlaygroundRepository;
}

function toImageDto(
  image: ProjectPlayground['coverImage'],
): PublicPlaygroundImageDto | null {
  if (!image) return null;
  return {
    url: image.url,
    alt: image.alt,
    caption: image.caption ?? null,
    publicId: image.publicId ?? null,
  };
}

function toSummaryDto(
  playground: ProjectPlayground,
): PublicPlaygroundSummaryDto {
  const enabledModules = playground.modules.filter((module) => module.enabled);
  return {
    slug: playground.slug,
    title: playground.title,
    subtitle: playground.subtitle ?? null,
    description: playground.description ?? null,
    coverImage: toImageDto(playground.coverImage),
    playgroundType: playground.playgroundType,
    estimatedDurationMinutes: playground.estimatedDurationMinutes ?? null,
    difficulty: playground.difficulty,
    audience: playground.audience,
    audienceLabel: playground.audienceLabel ?? null,
    moduleCount: enabledModules.length,
    moduleTypes: [...new Set(enabledModules.map((module) => module.type))],
    featured: playground.featured,
  };
}

function toModuleDto(module: PlaygroundModule): PublicPlaygroundModuleDto {
  return {
    id: module.id,
    title: module.title,
    description: module.description ?? null,
    type: module.type,
    order: module.order,
    instructions: module.instructions ?? null,
    config: module.config,
  };
}

/**
 * Public playground list for a project detail page. Only published
 * playgrounds with `visibility: 'public'` are listed; unlisted playgrounds
 * are reachable by direct link only.
 */
export async function listPublicProjectPlaygrounds(
  deps: PublicPlaygroundDeps,
  slug: string,
): Promise<{
  projectSlug: string;
  projectTitle: string;
  playgrounds: PublicPlaygroundSummaryDto[];
}> {
  const project = await deps.projects.findPublishedBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  const playgrounds = await deps.playgrounds.listPublicForProject(project.id);
  return {
    projectSlug: project.slug,
    projectTitle: project.title,
    playgrounds: playgrounds.map(toSummaryDto),
  };
}

/**
 * Single public playground. Published + non-private playgrounds only;
 * `unlisted` playgrounds resolve here for direct links (the frontend marks
 * them noindex). Only enabled modules are returned.
 */
export async function getPublicProjectPlayground(
  deps: PublicPlaygroundDeps,
  slug: string,
  playgroundSlug: string,
): Promise<PublicPlaygroundDetailDto> {
  const project = await deps.projects.findPublishedBySlug(slug);
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  const playground = await deps.playgrounds.findBySlug(
    project.id,
    playgroundSlug,
  );
  if (
    !playground ||
    playground.status !== 'published' ||
    playground.visibility === 'private'
  ) {
    throw new AppError(
      404,
      'Playground not found',
      'PLAYGROUND_NOT_FOUND',
    );
  }
  const modules = playground.modules
    .filter((module) => module.enabled)
    .sort((a, b) => a.order - b.order)
    .map(toModuleDto);
  return {
    projectSlug: project.slug,
    projectTitle: project.title,
    slug: playground.slug,
    title: playground.title,
    subtitle: playground.subtitle ?? null,
    description: playground.description ?? null,
    coverImage: toImageDto(playground.coverImage),
    playgroundType: playground.playgroundType,
    estimatedDurationMinutes: playground.estimatedDurationMinutes ?? null,
    difficulty: playground.difficulty,
    audience: playground.audience,
    audienceLabel: playground.audienceLabel ?? null,
    visibility: playground.visibility === 'unlisted' ? 'unlisted' : 'public',
    demoNotice: playground.demoNotice ?? null,
    moduleCount: modules.length,
    modules,
  };
}
