"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  PlaygroundApiConfig,
  PlaygroundApiEndpoint,
  PlaygroundExecuteResponse,
  PlaygroundOptionParam,
  PublicPlaygroundModule,
} from "@/types/playground";
import {
  executePlaygroundApi,
  PlaygroundApiError,
} from "@/lib/playgrounds/execute-api";
import { trackEvent } from "@/lib/analytics";
import {
  moduleButtonCls,
  moduleInputCls,
  modulePanelCls,
  modulePrimaryCls,
} from "./shared";

interface ApiState {
  endpointId: string | null;
  paramValues: Record<string, Record<string, string>>;
  bodyText: Record<string, string>;
  response: PlaygroundExecuteResponse | null;
  error: string | null;
  sending: boolean;
}

function initialApiState(): ApiState {
  return {
    endpointId: null,
    paramValues: {},
    bodyText: {},
    response: null,
    error: null,
    sending: false,
  };
}

const METHOD_STYLES: Record<string, string> = {
  GET: "border-emerald-400/40 text-emerald-300",
  POST: "border-sky-400/40 text-sky-300",
  PUT: "border-amber-400/40 text-amber-300",
  PATCH: "border-amber-400/40 text-amber-300",
  DELETE: "border-red-400/40 text-red-300",
  HEAD: "border-border text-muted",
  OPTIONS: "border-border text-muted",
};

function statusTone(status: number): string {
  if (status < 300) return "text-emerald-300";
  if (status < 400) return "text-sky-300";
  if (status < 500) return "text-amber-300";
  return "text-red-300";
}

export function ApiPlaygroundModule({
  projectSlug,
  playgroundSlug,
  module,
  onInteraction,
}: {
  projectSlug: string;
  playgroundSlug: string;
  module: PublicPlaygroundModule;
  onInteraction?: (category: string) => void;
}) {
  const config = module.config as PlaygroundApiConfig;
  const endpoints = config.endpoints;
  const [state, setState] = useState<ApiState>(initialApiState);
  const [hydrated, setHydrated] = useState(false);

  // Persist only lightweight request-editor state; responses are transient.
  const storageKey = `pu-playground-api:${projectSlug}:${playgroundSlug}:${module.id}`;
  useEffect(() => {
    // Deferred: localStorage is client-only and setState must not run
    // synchronously inside the effect body.
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw && raw.length < 32 * 1024) {
          const parsed = JSON.parse(raw) as Partial<ApiState>;
          if (
            parsed &&
            (parsed.endpointId === null ||
              typeof parsed.endpointId === "string")
          ) {
            setState((prev) => ({
              ...prev,
              endpointId: parsed.endpointId ?? null,
              paramValues:
                typeof parsed.paramValues === "object" && parsed.paramValues
                  ? (parsed.paramValues as Record<
                      string,
                      Record<string, string>
                    >)
                  : {},
              bodyText:
                typeof parsed.bodyText === "object" && parsed.bodyText
                  ? (parsed.bodyText as Record<string, string>)
                  : {},
            }));
          }
        }
      } catch {
        // Corrupt state — start fresh.
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          endpointId: state.endpointId,
          paramValues: state.paramValues,
          bodyText: state.bodyText,
        }),
      );
    } catch {
      // Best-effort persistence.
    }
  }, [hydrated, storageKey, state.endpointId, state.paramValues, state.bodyText]);

  const endpoint = useMemo(
    () => endpoints.find((entry) => entry.id === state.endpointId) ?? null,
    [endpoints, state.endpointId],
  );

  const paramValues = endpoint
    ? (state.paramValues[endpoint.id] ?? {})
    : {};
  const bodyText = endpoint ? (state.bodyText[endpoint.id] ?? "") : "";

  function patchEndpoint(partial: Partial<ApiState>) {
    setState((prev) => ({ ...prev, ...partial }));
  }

  function setParam(endpointId: string, name: string, value: string) {
    setState((prev) => ({
      ...prev,
      paramValues: {
        ...prev.paramValues,
        [endpointId]: {
          ...(prev.paramValues[endpointId] ?? {}),
          [name]: value,
        },
      },
    }));
  }

  function setBodyText(endpointId: string, value: string) {
    setState((prev) => ({
      ...prev,
      bodyText: { ...prev.bodyText, [endpointId]: value },
    }));
  }

  function resetEditor() {
    setState((prev) => ({
      ...prev,
      paramValues: {},
      bodyText: {},
      response: null,
      error: null,
    }));
    onInteraction?.("editor_reset");
  }

  async function send(endpointDef: PlaygroundApiEndpoint) {
    setState((prev) => ({ ...prev, sending: true, error: null }));
    const values = state.paramValues[endpointDef.id] ?? {};
    const params: Record<string, string | number | boolean> = {};
    for (const param of endpointDef.params) {
      const raw = values[param.name];
      const effective =
        raw !== undefined && raw !== ""
          ? raw
          : param.defaultValue !== undefined
            ? String(param.defaultValue)
            : undefined;
      if (effective === undefined) continue;
      if (param.type === "number") {
        const num = Number(effective);
        if (Number.isFinite(num)) params[param.name] = num;
      } else if (param.type === "boolean") {
        params[param.name] =
          effective === "true" || effective === "1" || effective === "on";
      } else {
        params[param.name] = effective;
      }
    }
    let body: Record<string, unknown> | undefined;
    const rawBody = state.bodyText[endpointDef.id]?.trim();
    if (rawBody) {
      try {
        const parsed: unknown = JSON.parse(rawBody);
        if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
          body = parsed as Record<string, unknown>;
        } else {
          throw new Error("Body must be a JSON object");
        }
      } catch {
        setState((prev) => ({
          ...prev,
          sending: false,
          error: "Request body must be a valid JSON object.",
        }));
        return;
      }
    }
    try {
      const result = await executePlaygroundApi(projectSlug, playgroundSlug, {
        moduleId: module.id,
        endpointId: endpointDef.id,
        params: Object.keys(params).length > 0 ? params : undefined,
        body,
      });
      setState((prev) => ({
        ...prev,
        sending: false,
        response: result,
        error: null,
      }));
      trackEvent({
        eventType: "playground_api_executed",
        projectSlug,
        metadata: {
          playground: playgroundSlug,
          moduleId: module.id,
          moduleType: module.type,
          endpointId: endpointDef.id,
          outcome: result.status < 400 ? "success" : "http_error",
          durationMs: result.durationMs,
        },
      });
      onInteraction?.("api_executed");
    } catch (err) {
      const message =
        err instanceof PlaygroundApiError
          ? err.message
          : "The demo request failed. Please try again.";
      setState((prev) => ({ ...prev, sending: false, error: message }));
      trackEvent({
        eventType: "playground_api_executed",
        projectSlug,
        metadata: {
          playground: playgroundSlug,
          moduleId: module.id,
          moduleType: module.type,
          endpointId: endpointDef.id,
          outcome: "error",
        },
      });
    }
  }

  return (
    <div className={modulePanelCls}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Explore registered demo endpoints. Requests are simulated — nothing
          leaves your browser except this bounded demo call.
        </p>
        <button
          type="button"
          onClick={resetEditor}
          className={`${moduleButtonCls} text-xs`}
        >
          Reset editor
        </button>
      </div>

      <div
        role="tablist"
        aria-label="API endpoints"
        className="mt-5 flex flex-wrap gap-2"
      >
        {endpoints.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={state.endpointId === entry.id}
            onClick={() =>
              patchEndpoint({ endpointId: entry.id, response: null, error: null })
            }
            className={`rounded-full border px-3 py-1.5 font-mono text-xs transition-colors ${
              state.endpointId === entry.id
                ? "border-accent text-accent"
                : "border-border text-muted hover:border-accent hover:text-foreground"
            }`}
          >
            <span
              className={`mr-1.5 rounded border px-1 py-0.5 text-[10px] ${METHOD_STYLES[entry.method] ?? "border-border text-muted"}`}
            >
              {entry.method}
            </span>
            {entry.name}
          </button>
        ))}
      </div>

      {endpoint ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div>
            <p className="font-mono text-xs text-muted">
              {endpoint.method} {endpoint.path}
            </p>
            {endpoint.description ? (
              <p className="mt-2 text-sm leading-6 text-muted">
                {endpoint.description}
              </p>
            ) : null}

            {endpoint.params.length > 0 ? (
              <fieldset className="mt-4">
                <legend className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                  Parameters
                </legend>
                <div className="mt-2 space-y-3">
                  {endpoint.params.map((param: PlaygroundOptionParam) => (
                    <label
                      key={param.name}
                      className="block text-sm"
                    >
                      <span className="mb-1 flex items-center gap-2 text-foreground">
                        <code className="rounded bg-raised px-1.5 py-0.5 font-mono text-xs">
                          {param.name}
                        </code>
                        <span className="font-mono text-[10px] uppercase text-muted">
                          {param.type}
                          {param.required ? " · required" : ""}
                        </span>
                      </span>
                      {param.description ? (
                        <span className="mb-1 block text-xs text-muted">
                          {param.description}
                        </span>
                      ) : null}
                      {param.type === "boolean" ? (
                        <select
                          value={paramValues[param.name] ?? ""}
                          onChange={(event) =>
                            setParam(endpoint.id, param.name, event.target.value)
                          }
                          className={moduleInputCls}
                        >
                          <option value="">
                            {param.defaultValue !== undefined
                              ? `Default: ${String(param.defaultValue)}`
                              : "Not set"}
                          </option>
                          <option value="true">true</option>
                          <option value="false">false</option>
                        </select>
                      ) : (
                        <input
                          type={param.type === "number" ? "number" : "text"}
                          value={paramValues[param.name] ?? ""}
                          placeholder={
                            param.defaultValue !== undefined
                              ? `Default: ${String(param.defaultValue)}`
                              : undefined
                          }
                          onChange={(event) =>
                            setParam(endpoint.id, param.name, event.target.value)
                          }
                          className={moduleInputCls}
                        />
                      )}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : (
              <p className="mt-4 text-sm text-muted">
                This endpoint takes no parameters.
              </p>
            )}

            {endpoint.bodyTemplate ||
            endpoint.method === "POST" ||
            endpoint.method === "PUT" ||
            endpoint.method === "PATCH" ? (
              <label className="mt-4 block text-sm">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                  Request body (JSON, optional)
                </span>
                <textarea
                  value={bodyText}
                  onChange={(event) =>
                    setBodyText(endpoint.id, event.target.value)
                  }
                  rows={6}
                  spellCheck={false}
                  placeholder={
                    endpoint.bodyTemplate
                      ? JSON.stringify(endpoint.bodyTemplate, null, 2)
                      : '{\n  "example": "value"\n}'
                  }
                  className={`${moduleInputCls} font-mono text-xs`}
                />
              </label>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void send(endpoint)}
                disabled={state.sending}
                className={modulePrimaryCls}
              >
                {state.sending ? "Sending…" : "Send demo request"}
              </button>
              {endpoint.bodyTemplate ? (
                <button
                  type="button"
                  onClick={() => {
                    setBodyText(
                      endpoint.id,
                      JSON.stringify(endpoint.bodyTemplate, null, 2),
                    );
                    onInteraction?.("sample_copied");
                  }}
                  className={`${moduleButtonCls} text-xs`}
                >
                  Load sample body
                </button>
              ) : null}
            </div>
            {state.error ? (
              <p role="alert" className="mt-3 text-sm text-red-300">
                {state.error}
              </p>
            ) : null}
          </div>

          <div>
            <h4 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
              Response
            </h4>
            {state.response ? (
              <div className="mt-3 rounded-xl border border-border bg-background/70 p-4">
                <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
                  <span className={statusTone(state.response.status)}>
                    {state.response.status}
                  </span>
                  <span className="text-muted">
                    {state.response.durationMs} ms · simulated
                  </span>
                </div>
                <pre className="mt-3 max-h-96 overflow-auto rounded-lg bg-raised/60 p-3 font-mono text-xs leading-5 text-foreground">
                  {JSON.stringify(state.response.body, null, 2)}
                </pre>
              </div>
            ) : (
              <p className="mt-3 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
                Send a request to inspect the simulated response.
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="mt-6 text-sm text-muted">
          Select an endpoint above to configure and send a demo request.
        </p>
      )}
    </div>
  );
}
