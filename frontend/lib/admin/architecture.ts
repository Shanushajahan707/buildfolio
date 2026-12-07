import { adminRequest } from "@/lib/admin/client";
import type { ArchitectureProfile } from "@/types/architecture";

export interface AdminArchitectureResponse {
  architecture: ArchitectureProfile | null;
}

export function getProjectArchitecture(
  slug: string,
): Promise<AdminArchitectureResponse> {
  return adminRequest<AdminArchitectureResponse>(
    `/projects/${encodeURIComponent(slug)}/architecture`,
  );
}

export function updateProjectArchitecture(
  slug: string,
  architecture: ArchitectureProfile,
): Promise<AdminArchitectureResponse> {
  return adminRequest<AdminArchitectureResponse>(
    `/projects/${encodeURIComponent(slug)}/architecture`,
    { method: "PATCH", body: JSON.stringify(architecture) },
  );
}
