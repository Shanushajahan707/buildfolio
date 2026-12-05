import type {
  AdminDiagnostics,
  AdminProfile,
  AdminProject,
  AdminProjectAnswer,
  AdminProjectAnswersResponse,
  AdminProjectListResponse,
  AdminProjectPatch,
  AdminProjectWrite,
  AdminQuestionTemplate,
  AdminQuestionTemplatePatch,
  AdminQuestionTemplateWrite,
  AdminQuestionTemplatesResponse,
  AdminTheme,
  AdminThemePatch,
  AdminThemeWrite,
  AdminThemesResponse,
  ProjectVisibility,
  QuestionTemplateStatus,
} from "@/types/admin";

const ADMIN_BASE = "/api-proxy/admin";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface ErrorBody {
  error?: { code?: string; message?: string; details?: unknown };
  message?: string;
}

async function toApiError(response: Response): Promise<ApiError> {
  let body: ErrorBody | null = null;
  try {
    body = (await response.json()) as ErrorBody;
  } catch {
    body = null;
  }
  const nested = body?.error;
  return new ApiError(
    response.status,
    nested?.code ?? "UNKNOWN_ERROR",
    nested?.message ?? body?.message ?? `Request failed with status ${response.status}`,
    nested?.details,
  );
}

let refreshPromise: Promise<AdminProfile> | null = null;

async function parseAdmin(response: Response): Promise<AdminProfile> {
  const body = (await response.json()) as { admin: AdminProfile };
  return body.admin;
}

export async function refreshSession(): Promise<AdminProfile> {
  refreshPromise ??= fetch(`${ADMIN_BASE}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  })
    .then(async (response) => {
      if (!response.ok) throw await toApiError(response);
      return parseAdmin(response);
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

export async function adminRequest<T>(
  path: string,
  init: RequestInit = {},
  retryOnUnauthorized = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${ADMIN_BASE}${path}`, {
    credentials: "include",
    signal: AbortSignal.timeout(15000),
    ...init,
    headers,
  });

  if (response.status === 401 && retryOnUnauthorized && !path.startsWith("/auth/")) {
    try {
      await refreshSession();
    } catch {
      throw new ApiError(401, "AUTH_REQUIRED", "Authentication required");
    }
    return adminRequest<T>(path, init, false);
  }

  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function login(email: string, password: string): Promise<AdminProfile> {
  const body = await adminRequest<{ admin: AdminProfile }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return body.admin;
}

export async function logout(): Promise<void> {
  try {
    await adminRequest<{ ok: boolean }>("/auth/logout", { method: "POST" });
  } finally {
    refreshPromise = null;
  }
}

export async function getMe(): Promise<AdminProfile> {
  const body = await adminRequest<{ admin: AdminProfile }>("/auth/me");
  return body.admin;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await adminRequest<{ ok: boolean }>("/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function getDiagnostics(): Promise<AdminDiagnostics> {
  return adminRequest<AdminDiagnostics>("/diagnostics");
}

export interface AdminProjectListOptions {
  limit?: number;
  q?: string;
  publication?: ProjectPublicationStateFilter;
  visibility?: ProjectVisibility;
}

type ProjectPublicationStateFilter = "draft" | "published" | "archived";

export async function listAdminProjects(
  options: AdminProjectListOptions = {},
): Promise<AdminProject[]> {
  const params = new URLSearchParams();
  params.set("limit", String(options.limit ?? 200));
  if (options.q) params.set("q", options.q);
  if (options.publication) params.set("publication", options.publication);
  if (options.visibility) params.set("visibility", options.visibility);
  const body = await adminRequest<AdminProjectListResponse>(`/projects?${params.toString()}`);
  return body.items;
}

export function publishProject(slug: string): Promise<AdminProject> {
  return adminRequest<AdminProject>(`/projects/${encodeURIComponent(slug)}/publish`, {
    method: "POST",
  });
}

export function unpublishProject(slug: string): Promise<AdminProject> {
  return adminRequest<AdminProject>(`/projects/${encodeURIComponent(slug)}/unpublish`, {
    method: "POST",
  });
}

export function archiveProject(slug: string): Promise<AdminProject> {
  return adminRequest<AdminProject>(`/projects/${encodeURIComponent(slug)}/archive`, {
    method: "POST",
  });
}

export function setProjectVisibility(
  slug: string,
  visibility: ProjectVisibility,
): Promise<AdminProject> {
  return adminRequest<AdminProject>(`/projects/${encodeURIComponent(slug)}/visibility`, {
    method: "PATCH",
    body: JSON.stringify({ visibility }),
  });
}

export function getAdminProject(slug: string): Promise<AdminProject> {
  return adminRequest<AdminProject>(`/projects/${encodeURIComponent(slug)}`);
}

export async function createProject(write: AdminProjectWrite): Promise<AdminProject> {
  return adminRequest<AdminProject>("/projects", {
    method: "POST",
    body: JSON.stringify(write),
  });
}

export function updateProject(slug: string, patch: AdminProjectPatch): Promise<AdminProject> {
  return adminRequest<AdminProject>(`/projects/${encodeURIComponent(slug)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export interface AdminUploadSignature {
  apiKey: string;
  cloudName: string;
  signature: string;
  timestamp: number;
  folder: string;
  publicId: string;
  allowedFormats: string;
}

export async function getUploadSignature(
  projectSlug?: string,
): Promise<AdminUploadSignature> {
  const body = await adminRequest<{ upload: AdminUploadSignature }>(
    "/uploads/signature",
    {
      method: "POST",
      body: JSON.stringify(projectSlug ? { projectSlug } : {}),
    },
  );
  return body.upload;
}

export async function deleteMediaAsset(
  publicId: string,
  projectSlug?: string,
): Promise<void> {
  await adminRequest<{ deleted: boolean }>("/uploads", {
    method: "DELETE",
    body: JSON.stringify({
      publicId,
      ...(projectSlug ? { projectSlug } : {}),
    }),
  });
}

export async function deleteProject(slug: string): Promise<void> {
  await adminRequest<void>(`/projects/${encodeURIComponent(slug)}`, { method: "DELETE" });
}

export async function listQuestionTemplates(
  status?: QuestionTemplateStatus,
): Promise<AdminQuestionTemplate[]> {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  const query = params.toString();
  const body = await adminRequest<AdminQuestionTemplatesResponse>(
    `/questions/templates${query ? `?${query}` : ""}`,
  );
  return body.items;
}

export async function createQuestionTemplate(
  write: AdminQuestionTemplateWrite,
): Promise<AdminQuestionTemplate> {
  return adminRequest<AdminQuestionTemplate>("/questions/templates", {
    method: "POST",
    body: JSON.stringify(write),
  });
}

export function updateQuestionTemplate(
  key: string,
  patch: AdminQuestionTemplatePatch,
): Promise<AdminQuestionTemplate> {
  return adminRequest<AdminQuestionTemplate>(
    `/questions/templates/${encodeURIComponent(key)}`,
    { method: "PATCH", body: JSON.stringify(patch) },
  );
}

export async function deleteQuestionTemplate(key: string): Promise<void> {
  await adminRequest<void>(`/questions/templates/${encodeURIComponent(key)}`, {
    method: "DELETE",
  });
}

export async function listProjectAnswers(slug: string): Promise<AdminProjectAnswer[]> {
  const body = await adminRequest<AdminProjectAnswersResponse>(
    `/projects/${encodeURIComponent(slug)}/answers`,
  );
  return body.items;
}

export function upsertProjectAnswer(
  slug: string,
  templateKey: string,
  value: string,
): Promise<AdminProjectAnswer> {
  return adminRequest<AdminProjectAnswer>(
    `/projects/${encodeURIComponent(slug)}/answers/${encodeURIComponent(templateKey)}`,
    { method: "PUT", body: JSON.stringify({ value }) },
  );
}

export async function deleteProjectAnswer(
  slug: string,
  templateKey: string,
): Promise<void> {
  await adminRequest<void>(
    `/projects/${encodeURIComponent(slug)}/answers/${encodeURIComponent(templateKey)}`,
    { method: "DELETE" },
  );
}

export async function listThemes(): Promise<AdminTheme[]> {
  const body = await adminRequest<AdminThemesResponse>("/themes");
  return body.items;
}

export function getTheme(slug: string): Promise<AdminTheme> {
  return adminRequest<AdminTheme>(`/themes/${encodeURIComponent(slug)}`);
}

export async function createTheme(write: AdminThemeWrite): Promise<AdminTheme> {
  return adminRequest<AdminTheme>("/themes", {
    method: "POST",
    body: JSON.stringify(write),
  });
}

export function updateTheme(slug: string, patch: AdminThemePatch): Promise<AdminTheme> {
  return adminRequest<AdminTheme>(`/themes/${encodeURIComponent(slug)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function deleteTheme(slug: string): Promise<void> {
  await adminRequest<void>(`/themes/${encodeURIComponent(slug)}`, {
    method: "DELETE",
  });
}

export function publishTheme(slug: string): Promise<AdminTheme> {
  return adminRequest<AdminTheme>(`/themes/${encodeURIComponent(slug)}/publish`, {
    method: "POST",
  });
}

export function unpublishTheme(slug: string): Promise<AdminTheme> {
  return adminRequest<AdminTheme>(`/themes/${encodeURIComponent(slug)}/unpublish`, {
    method: "POST",
  });
}

export function archiveTheme(slug: string): Promise<AdminTheme> {
  return adminRequest<AdminTheme>(`/themes/${encodeURIComponent(slug)}/archive`, {
    method: "POST",
  });
}

export function setThemeDefault(slug: string): Promise<AdminTheme> {
  return adminRequest<AdminTheme>(`/themes/${encodeURIComponent(slug)}/default`, {
    method: "POST",
  });
}

export function setThemeActive(slug: string): Promise<AdminTheme> {
  return adminRequest<AdminTheme>(`/themes/${encodeURIComponent(slug)}/activate`, {
    method: "POST",
  });
}

export async function duplicateTheme(slug: string): Promise<AdminTheme> {
  return adminRequest<AdminTheme>(`/themes/${encodeURIComponent(slug)}/duplicate`, {
    method: "POST",
  });
}
