import { adminRequest } from "@/lib/admin/client";
import type { ProjectDocumentation } from "@/types/documentation";

export interface AdminDocumentationResponse {
  documentation: ProjectDocumentation | null;
}

export function getProjectDocumentation(
  slug: string,
): Promise<AdminDocumentationResponse> {
  return adminRequest<AdminDocumentationResponse>(
    `/projects/${encodeURIComponent(slug)}/docs`,
  );
}

export function updateProjectDocumentation(
  slug: string,
  documentation: ProjectDocumentation,
): Promise<AdminDocumentationResponse> {
  return adminRequest<AdminDocumentationResponse>(
    `/projects/${encodeURIComponent(slug)}/docs`,
    { method: "PATCH", body: JSON.stringify(documentation) },
  );
}
