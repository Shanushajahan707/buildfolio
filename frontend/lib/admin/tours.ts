import { adminRequest } from "@/lib/admin/client";
import type {
  ProjectTour,
  ProjectTourPatch,
  ProjectTourWrite,
  TourReferenceIssue,
} from "@/types/tour";

export interface AdminToursListResponse {
  tours: ProjectTour[];
}

export interface AdminTourDetailResponse {
  tour: ProjectTour;
  issues: TourReferenceIssue[];
}

function projectBase(slug: string): string {
  return `/projects/${encodeURIComponent(slug)}/tours`;
}

export function listProjectTours(slug: string): Promise<AdminToursListResponse> {
  return adminRequest<AdminToursListResponse>(projectBase(slug));
}

export function getProjectTour(
  slug: string,
  tourId: string,
): Promise<AdminTourDetailResponse> {
  return adminRequest<AdminTourDetailResponse>(
    `${projectBase(slug)}/${encodeURIComponent(tourId)}`,
  );
}

export function createProjectTour(
  slug: string,
  write: ProjectTourWrite,
): Promise<ProjectTour> {
  return adminRequest<ProjectTour>(projectBase(slug), {
    method: "POST",
    body: JSON.stringify(write),
  });
}

export function updateProjectTour(
  slug: string,
  tourId: string,
  patch: ProjectTourPatch,
): Promise<AdminTourDetailResponse> {
  return adminRequest<AdminTourDetailResponse>(
    `${projectBase(slug)}/${encodeURIComponent(tourId)}`,
    { method: "PATCH", body: JSON.stringify(patch) },
  );
}

export function deleteProjectTour(slug: string, tourId: string): Promise<void> {
  return adminRequest<void>(
    `${projectBase(slug)}/${encodeURIComponent(tourId)}`,
    { method: "DELETE" },
  );
}

export function publishProjectTour(
  slug: string,
  tourId: string,
): Promise<ProjectTour> {
  return adminRequest<ProjectTour>(
    `${projectBase(slug)}/${encodeURIComponent(tourId)}/publish`,
    { method: "POST" },
  );
}

export function unpublishProjectTour(
  slug: string,
  tourId: string,
): Promise<ProjectTour> {
  return adminRequest<ProjectTour>(
    `${projectBase(slug)}/${encodeURIComponent(tourId)}/unpublish`,
    { method: "POST" },
  );
}

export function archiveProjectTour(
  slug: string,
  tourId: string,
): Promise<ProjectTour> {
  return adminRequest<ProjectTour>(
    `${projectBase(slug)}/${encodeURIComponent(tourId)}/archive`,
    { method: "POST" },
  );
}

export function tourWriteFromTour(tour: ProjectTour): ProjectTourWrite {
  return {
    slug: tour.slug,
    title: tour.title,
    ...(tour.subtitle ? { subtitle: tour.subtitle } : {}),
    ...(tour.description ? { description: tour.description } : {}),
    ...(tour.coverImage ? { coverImage: tour.coverImage } : {}),
    ...(tour.estimatedDurationMinutes !== undefined
      ? { estimatedDurationMinutes: tour.estimatedDurationMinutes }
      : {}),
    difficulty: tour.difficulty,
    audience: tour.audience,
    ...(tour.audienceLabel ? { audienceLabel: tour.audienceLabel } : {}),
    visibility: tour.visibility,
    featured: tour.featured,
    order: tour.order,
    steps: tour.steps.map((step, index) => ({ ...step, order: index })),
  };
}

export function reorderProjectTours(
  slug: string,
  orderedIds: string[],
): Promise<AdminToursListResponse> {
  return adminRequest<AdminToursListResponse>(`${projectBase(slug)}/order`, {
    method: "PATCH",
    body: JSON.stringify({ order: orderedIds }),
  });
}
