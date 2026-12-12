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

const STATUS_TEXT: Record<number, string> = {
  200: "OK",
  201: "Created",
  202: "Accepted",
  204: "No Content",
  301: "Moved Permanently",
  302: "Found",
  304: "Not Modified",
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  422: "Unprocessable Entity",
  429: "Too Many Requests",
  500: "Internal Server Error",
  502: "Bad Gateway",
  503: "Service Unavailable",
};

function statusPillClass(status: number): string {
  if (status < 300) {
    return "border-emerald-400/40 bg-emerald-400/10 text-emerald-300";
  }
  if (status < 400) {
    return "border-sky-400/40 bg-sky-400/10 text-sky-300";
  }
  if (status < 500) {
    return "border-amber-400/40 bg-amber-400/10 text-amber-300";
  }
  return "border-red-400/40 bg-red-400/10 text-red-300";
}

function JsonScalar({ value }: { value: unknown }) {
  if (value === null) {
    return <span className="text-muted">null</span>;
  }
  if (typeof value === "string") {
    return (
      <span className="text-emerald-300">{JSON.stringify(value)}</span>
    );
  }
  if (typeof value === "number") {
    return <span className="text-sky-300">{String(value)}</span>;
  }
  if (typeof value === "boolean") {
    return <span className="text-amber-300">{String(value)}</span>;
  }
  return <span className="text-muted">{String(value)}</span>;
}

function JsonNode({ value, depth }: { value: unknown; depth: number }) {
  if (value === null || typeof value !== "object") {
    return <JsonScalar value={value} />;
  }
  const indent = "  ".repeat(depth + 1);
  const closingIndent = "  ".repeat(depth);
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-muted">[]</span>;
    return (
      <>
        {"[\n"}
        {value.map((item, index) => (
          <span key={index}>
            {indent}
            <JsonNode value={item} depth={depth + 1} />
            {index < value.length - 1 ? "," : ""}
            {"\n"}
          </span>
        ))}
        {closingIndent}
        {"]"}
      </>
    );
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) {
    return <span className="text-muted">{"{}"}</span>;
  }
  return (
    <>
      {"{\n"}
      {entries.map(([key, entryValue], index) => (
        <span key={key}>
          {indent}
          <span className="text-primary">{JSON.stringify(key)}</span>
          {": "}
          <JsonNode value={entryValue} depth={depth + 1} />
          {index < entries.length - 1 ? "," : ""}
          {"\n"}
        </span>
      ))}
      {closingIndent}
      {"}"}
    </>
  );
}

function JsonBlock({ data }: { data: unknown }) {
  return (
    <pre className="mt-4 max-h-96 overflow-auto rounded-lg bg-raised/60 p-4 font-mono text-xs leading-6 text-foreground">
      <code>
        <JsonNode value={data} depth={0} />
      </code>
    </pre>
  );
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
  const [copied, setCopied] = useState(false);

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
        <div className="mt-6 grid gap-6">
          <div>
            <h4 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
              Request
            </h4>
            <p className="mt-2 font-mono text-xs text-muted">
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
            {state.sending ? (
              <div className="mt-3 rounded-xl border border-border bg-background/70 p-5">
                <div className="flex items-center gap-3">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                  <span className="text-sm text-muted">
                    Sending demo request…
                  </span>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="h-3 w-2/3 animate-pulse rounded bg-raised" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-raised" />
                  <div className="h-3 w-3/5 animate-pulse rounded bg-raised" />
                </div>
              </div>
            ) : state.response ? (
              <div className="mt-3 rounded-xl border border-border bg-background/70 p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-xs">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] ${statusPillClass(state.response.status)}`}
                  >
                    {state.response.status}
                    {STATUS_TEXT[state.response.status]
                      ? ` ${STATUS_TEXT[state.response.status]}`
                      : ""}
                  </span>
                  <span className="text-muted">
                    {endpoint.method} {endpoint.path} ·{" "}
                    {state.response.durationMs} ms · simulated
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard
                        ?.writeText(
                          JSON.stringify(state.response?.body ?? null, null, 2),
                        )
                        .then(() => {
                          setCopied(true);
                          window.setTimeout(() => setCopied(false), 1500);
                        })
                        .catch(() => undefined);
                    }}
                    className={`${moduleButtonCls} ml-auto px-3 py-1 text-[11px]`}
                  >
                    {copied ? "Copied" : "Copy JSON"}
                  </button>
                </div>
                {Object.keys(state.response.headers ?? {}).length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {Object.entries(state.response.headers).map(
                      ([name, value]) => (
                        <span
                          key={name}
                          className="rounded-md border border-border bg-raised/50 px-2 py-0.5 font-mono text-[10px] text-muted"
                        >
                          {name}: {value}
                        </span>
                      ),
                    )}
                  </div>
                ) : null}
                <JsonBlock data={state.response.body} />
              </div>
            ) : (
              <p className="mt-3 rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted">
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
