import { adminRequest } from "@/lib/admin/client";
import type {
  ProjectPlayground,
  ProjectPlaygroundPatch,
  ProjectPlaygroundWrite,
} from "@/types/playground";

export interface AdminPlaygroundsListResponse {
  playgrounds: ProjectPlayground[];
}

function projectBase(slug: string): string {
  return `/projects/${encodeURIComponent(slug)}/playgrounds`;
}

export function listProjectPlaygrounds(
  slug: string,
): Promise<AdminPlaygroundsListResponse> {
  return adminRequest<AdminPlaygroundsListResponse>(projectBase(slug));
}

export function getProjectPlayground(
  slug: string,
  playgroundId: string,
): Promise<ProjectPlayground> {
  return adminRequest<ProjectPlayground>(
    `${projectBase(slug)}/${encodeURIComponent(playgroundId)}`,
  );
}

export function createProjectPlayground(
  slug: string,
  write: ProjectPlaygroundWrite,
): Promise<ProjectPlayground> {
  return adminRequest<ProjectPlayground>(projectBase(slug), {
    method: "POST",
    body: JSON.stringify(write),
  });
}

export function updateProjectPlayground(
  slug: string,
  playgroundId: string,
  patch: ProjectPlaygroundPatch,
): Promise<ProjectPlayground> {
  return adminRequest<ProjectPlayground>(
    `${projectBase(slug)}/${encodeURIComponent(playgroundId)}`,
    { method: "PATCH", body: JSON.stringify(patch) },
  );
}

export function deleteProjectPlayground(
  slug: string,
  playgroundId: string,
): Promise<void> {
  return adminRequest<void>(
    `${projectBase(slug)}/${encodeURIComponent(playgroundId)}`,
    { method: "DELETE" },
  );
}

export function publishProjectPlayground(
  slug: string,
  playgroundId: string,
): Promise<ProjectPlayground> {
  return adminRequest<ProjectPlayground>(
    `${projectBase(slug)}/${encodeURIComponent(playgroundId)}/publish`,
    { method: "POST" },
  );
}

export function unpublishProjectPlayground(
  slug: string,
  playgroundId: string,
): Promise<ProjectPlayground> {
  return adminRequest<ProjectPlayground>(
    `${projectBase(slug)}/${encodeURIComponent(playgroundId)}/unpublish`,
    { method: "POST" },
  );
}

export function archiveProjectPlayground(
  slug: string,
  playgroundId: string,
): Promise<ProjectPlayground> {
  return adminRequest<ProjectPlayground>(
    `${projectBase(slug)}/${encodeURIComponent(playgroundId)}/archive`,
    { method: "POST" },
  );
}

export function duplicateProjectPlayground(
  slug: string,
  playgroundId: string,
): Promise<ProjectPlayground> {
  return adminRequest<ProjectPlayground>(
    `${projectBase(slug)}/${encodeURIComponent(playgroundId)}/duplicate`,
    { method: "POST" },
  );
}

export function reorderProjectPlaygrounds(
  slug: string,
  orderedIds: string[],
): Promise<AdminPlaygroundsListResponse> {
  return adminRequest<AdminPlaygroundsListResponse>(
    `${projectBase(slug)}/order`,
    { method: "PATCH", body: JSON.stringify({ order: orderedIds }) },
  );
}

export function playgroundWriteFromPlayground(
  playground: ProjectPlayground,
): ProjectPlaygroundWrite {
  return {
    slug: playground.slug,
    title: playground.title,
    ...(playground.subtitle ? { subtitle: playground.subtitle } : {}),
    ...(playground.description
      ? { description: playground.description }
      : {}),
    ...(playground.coverImage ? { coverImage: playground.coverImage } : {}),
    playgroundType: playground.playgroundType,
    visibility: playground.visibility,
    featured: playground.featured,
    order: playground.order,
    ...(playground.estimatedDurationMinutes !== undefined
      ? { estimatedDurationMinutes: playground.estimatedDurationMinutes }
      : {}),
    difficulty: playground.difficulty,
    audience: playground.audience,
    ...(playground.audienceLabel
      ? { audienceLabel: playground.audienceLabel }
      : {}),
    ...(playground.demoNotice ? { demoNotice: playground.demoNotice } : {}),
    modules: playground.modules.map((module, index) => ({
      ...module,
      order: index,
    })),
  };
}
