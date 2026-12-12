import { adminRequest } from "@/lib/admin/client";
import type {
  LearningPath,
  LearningPathPatch,
  LearningPathReferenceIssue,
  LearningPathWrite,
} from "@/types/learning-path";

export interface AdminLearningPathsListResponse {
  learningPaths: LearningPath[];
}

export interface AdminLearningPathDetailResponse {
  learningPath: LearningPath;
  issues: LearningPathReferenceIssue[];
}

const BASE = "/learning-paths";

export function listLearningPaths(): Promise<AdminLearningPathsListResponse> {
  return adminRequest<AdminLearningPathsListResponse>(BASE);
}

export function getLearningPathById(
  id: string,
): Promise<AdminLearningPathDetailResponse> {
  return adminRequest<AdminLearningPathDetailResponse>(
    `${BASE}/${encodeURIComponent(id)}`,
  );
}

export function getLearningPathBySlug(
  slug: string,
): Promise<AdminLearningPathDetailResponse> {
  return adminRequest<AdminLearningPathDetailResponse>(
    `${BASE}/slug/${encodeURIComponent(slug)}`,
  );
}

export function createLearningPath(
  write: LearningPathWrite,
): Promise<LearningPath> {
  return adminRequest<LearningPath>(BASE, {
    method: "POST",
    body: JSON.stringify(write),
  });
}

export function updateLearningPath(
  id: string,
  patch: LearningPathPatch,
): Promise<AdminLearningPathDetailResponse> {
  return adminRequest<AdminLearningPathDetailResponse>(
    `${BASE}/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(patch) },
  );
}

export function deleteLearningPath(id: string): Promise<void> {
  return adminRequest<void>(`${BASE}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function publishLearningPath(id: string): Promise<LearningPath> {
  return adminRequest<LearningPath>(`${BASE}/${encodeURIComponent(id)}/publish`, {
    method: "POST",
  });
}

export function unpublishLearningPath(id: string): Promise<LearningPath> {
  return adminRequest<LearningPath>(
    `${BASE}/${encodeURIComponent(id)}/unpublish`,
    { method: "POST" },
  );
}

export function archiveLearningPath(id: string): Promise<LearningPath> {
  return adminRequest<LearningPath>(`${BASE}/${encodeURIComponent(id)}/archive`, {
    method: "POST",
  });
}

export function duplicateLearningPath(id: string): Promise<LearningPath> {
  return adminRequest<LearningPath>(
    `${BASE}/${encodeURIComponent(id)}/duplicate`,
    { method: "POST" },
  );
}

export function reorderLearningPaths(
  orderedIds: string[],
): Promise<AdminLearningPathsListResponse> {
  return adminRequest<AdminLearningPathsListResponse>(`${BASE}/order`, {
    method: "PATCH",
    body: JSON.stringify({ order: orderedIds }),
  });
}

export function learningPathWriteFromPath(
  path: LearningPath,
): LearningPathWrite {
  return {
    slug: path.slug,
    title: path.title,
    ...(path.subtitle ? { subtitle: path.subtitle } : {}),
    ...(path.description ? { description: path.description } : {}),
    ...(path.coverImage ? { coverImage: path.coverImage } : {}),
    ...(path.category ? { category: path.category } : {}),
    difficulty: path.difficulty,
    audience: path.audience,
    ...(path.audienceLabel ? { audienceLabel: path.audienceLabel } : {}),
    ...(path.estimatedDurationMinutes !== undefined
      ? { estimatedDurationMinutes: path.estimatedDurationMinutes }
      : {}),
    visibility: path.visibility,
    featured: path.featured,
    order: path.order,
    tags: [...path.tags],
    prerequisites: [...path.prerequisites],
    objectives: [...path.objectives],
    outcomes: [...path.outcomes],
    sections: path.sections.map((section, sectionIndex) => ({
      ...section,
      order: sectionIndex,
      items: section.items.map((item, itemIndex) => ({
        ...item,
        order: itemIndex,
      })),
    })),
    ...(path.seo ? { seo: { ...path.seo } } : {}),
  };
}
