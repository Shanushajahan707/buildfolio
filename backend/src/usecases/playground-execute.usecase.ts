import type { PublicPlaygroundDeps } from './public-playground.usecase.js';
import { getPublicProjectPlayground } from './public-playground.usecase.js';
import { AppError } from '../utils/app-error.js';
import { PLAYGROUND_LIMITS } from '../entities/playground.entity.js';

export interface PlaygroundExecuteInput {
  moduleId: string;
  endpointId: string;
  params?: Record<string, unknown> | undefined;
  body?: Record<string, unknown> | undefined;
}

export interface PlaygroundExecuteResult {
  endpointId: string;
  method: string;
  path: string;
  params: Record<string, string | number | boolean>;
  status: number;
  headers: Record<string, string>;
  body: unknown;
  durationMs: number;
  simulated: true;
}

function coerceParam(
  raw: unknown,
  type: 'string' | 'number' | 'boolean',
): string | number | boolean | null {
  if (type === 'boolean') {
    if (raw === true || raw === 'true' || raw === 1 || raw === '1') return true;
    if (raw === false || raw === 'false' || raw === 0 || raw === '0') {
      return false;
    }
    return null;
  }
  if (type === 'number') {
    const num = typeof raw === 'number' ? raw : Number(raw);
    return Number.isFinite(num) ? num : null;
  }
  if (typeof raw === 'string') return raw.slice(0, 500);
  if (typeof raw === 'number' || typeof raw === 'boolean') return String(raw);
  return null;
}

/**
 * Executes a registered mock endpoint for an API playground module.
 *
 * Security model: this is NOT a proxy. Endpoints are admin-registered mock
 * handlers stored in the playground configuration. The executor only:
 *  - resolves a published, non-private playground by slug,
 *  - finds an enabled api-playground module + registered endpoint by id,
 *  - validates visitor params against the declared parameter schema
 *    (undeclared names are rejected, values are coerced by declared type),
 *  - validates the optional JSON body size/type,
 *  - returns the admin-authored canned response after an optional bounded
 *    simulated latency.
 *
 * No outbound network request is ever made, no visitor input is executed,
 * and no environment variables, headers, or secrets can leak because the
 * response is fully determined by stored configuration.
 */
export async function executePlaygroundEndpoint(
  deps: PublicPlaygroundDeps,
  slug: string,
  playgroundSlug: string,
  input: PlaygroundExecuteInput,
): Promise<PlaygroundExecuteResult> {
  const playground = await getPublicProjectPlayground(
    deps,
    slug,
    playgroundSlug,
  );
  const module = playground.modules.find(
    (entry) => entry.id === input.moduleId && entry.type === 'api-playground',
  );
  if (!module || module.config.type !== 'api-playground') {
    throw new AppError(404, 'Playground module not found', 'MODULE_NOT_FOUND');
  }
  const endpoint = module.config.endpoints.find(
    (entry) => entry.id === input.endpointId,
  );
  if (!endpoint) {
    throw new AppError(
      404,
      'API endpoint not found',
      'ENDPOINT_NOT_FOUND',
    );
  }

  const declared = new Map(
    endpoint.params.map((param) => [param.name, param] as const),
  );
  const visitorParams = input.params ?? {};
  const effectiveParams: Record<string, string | number | boolean> = {};
  for (const [name, raw] of Object.entries(visitorParams)) {
    if (!declared.has(name)) {
      throw new AppError(
        400,
        `Parameter "${name}" is not permitted for this endpoint`,
        'PARAM_NOT_ALLOWED',
        { param: name },
      );
    }
    const coerced = coerceParam(raw, declared.get(name)!.type);
    if (coerced === null) {
      throw new AppError(
        400,
        `Parameter "${name}" has an invalid value`,
        'PARAM_INVALID',
        { param: name },
      );
    }
    effectiveParams[name] = coerced;
  }
  for (const param of endpoint.params) {
    if (param.required && effectiveParams[param.name] === undefined) {
      if (param.defaultValue !== undefined) {
        effectiveParams[param.name] = param.defaultValue;
      } else {
        throw new AppError(
          400,
          `Missing required parameter "${param.name}"`,
          'PARAM_REQUIRED',
          { param: param.name },
        );
      }
    } else if (
      effectiveParams[param.name] === undefined &&
      param.defaultValue !== undefined
    ) {
      effectiveParams[param.name] = param.defaultValue;
    }
  }

  if (input.body !== undefined) {
    // The body is validated for size/type only; mock responses are static.
    const size = JSON.stringify(input.body).length;
    if (size > PLAYGROUND_LIMITS.requestBodyMaxBytes) {
      throw new AppError(
        413,
        'Request body exceeds the playground size limit',
        'BODY_TOO_LARGE',
      );
    }
  }

  const durationMs = endpoint.response.latencyMs ?? 0;
  if (durationMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, durationMs));
  }

  return {
    endpointId: endpoint.id,
    method: endpoint.method,
    path: endpoint.path,
    params: effectiveParams,
    status: endpoint.response.status,
    headers: { ...(endpoint.response.headers ?? {}) },
    body: endpoint.response.body ?? null,
    durationMs,
    simulated: true,
  };
}
