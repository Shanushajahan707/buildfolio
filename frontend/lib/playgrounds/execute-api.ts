import type { PlaygroundExecuteResponse } from "@/types/playground";

export interface PlaygroundExecuteRequest {
  moduleId: string;
  endpointId: string;
  params?: Record<string, string | number | boolean>;
  body?: Record<string, unknown>;
}

export class PlaygroundApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "PlaygroundApiError";
    this.status = status;
    this.code = code;
  }
}

/**
 * Executes a registered mock endpoint for an api-playground module.
 * Client-side only; the backend resolves the endpoint from stored
 * configuration — visitors never supply a URL.
 */
export async function executePlaygroundApi(
  projectSlug: string,
  playgroundSlug: string,
  request: PlaygroundExecuteRequest,
): Promise<PlaygroundExecuteResponse> {
  const response = await fetch(
    `/api-proxy/public/projects/${encodeURIComponent(projectSlug)}/playgrounds/${encodeURIComponent(playgroundSlug)}/execute`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      credentials: "omit",
    },
  );
  if (!response.ok) {
    let code = "EXECUTE_FAILED";
    let message = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
      code = body.error?.code ?? code;
      message = body.error?.message ?? message;
    } catch {
      // Keep defaults.
    }
    throw new PlaygroundApiError(response.status, code, message);
  }
  return (await response.json()) as PlaygroundExecuteResponse;
}
