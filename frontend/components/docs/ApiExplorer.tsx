"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics/client";
import type {
  PublicApiDocs,
  PublicApiEndpoint,
  PublicApiEnvironment,
} from "@/types/documentation";
import { API_METHOD_STYLES } from "./DocBlocks";

const REQUEST_TIMEOUT_MS = 15000;
const MAX_RESPONSE_CHARS = 512_000;
const BODY_METHODS = new Set(["POST", "PUT", "PATCH"]);

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

function isLoopbackHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  );
}

/**
 * Rewrites requests aimed at this site's own API (or a loopback sandbox
 * address) to the same-origin `/api-proxy` rewrite so the browser never
 * makes a cross-origin call and CORS cannot block it. External API base
 * URLs are left untouched — those are called directly and must allow CORS.
 */
function resolveFetchUrl(url: string): string {
  let parsed: URL;
  let apiBase: URL;
  try {
    parsed = new URL(url);
    apiBase = new URL(API_BASE_URL);
  } catch {
    return url;
  }
  const isOwnApi = parsed.host === apiBase.host;
  const isLoopback = isLoopbackHost(parsed.hostname);
  if ((!isOwnApi && !isLoopback) || !parsed.pathname.startsWith("/api/")) {
    return url;
  }
  const proxiedPath = parsed.pathname.replace(/^\/api/, "");
  return `/api-proxy${proxiedPath}${parsed.search}`;
}

interface ParamValues {
  [key: string]: string;
}

interface HeaderValues {
  [key: string]: string;
}

interface PlaygroundResponse {
  status: number;
  statusText: string;
  headers: { name: string; value: string }[];
  bodyText: string;
  durationMs: number;
  truncated: boolean;
}

function endpointAnchorId(endpointId: string): string {
  return `api-${endpointId}`;
}

function defaultEnvironment(api: PublicApiDocs): PublicApiEnvironment | null {
  return (
    api.environments.find((env) => env.isDefault) ?? api.environments[0] ?? null
  );
}

function defaultParamValues(endpoint: PublicApiEndpoint): ParamValues {
  const values: ParamValues = {};
  for (const param of endpoint.parameters) {
    values[param.id] = param.example ?? "";
  }
  return values;
}

function substitutePath(
  path: string,
  endpoint: PublicApiEndpoint,
  values: ParamValues,
): { path: string; missing: string[] } {
  const missing: string[] = [];
  const resolved = path.replace(/\{([^}]+)\}/g, (match, name: string) => {
    const param = endpoint.parameters.find(
      (entry) => entry.location === "path" && entry.name === name,
    );
    const value = param ? (values[param.id] ?? "").trim() : "";
    if (!value) {
      missing.push(name);
      return match;
    }
    return encodeURIComponent(value);
  });
  return { path: resolved, missing };
}

function buildRequestUrl(
  baseUrl: string,
  endpoint: PublicApiEndpoint,
  values: ParamValues,
): { url: string | null; missing: string[]; error?: string } {
  let origin: URL;
  try {
    origin = new URL(baseUrl);
  } catch {
    return { url: null, missing: [], error: "Invalid environment base URL." };
  }
  if (origin.protocol !== "http:" && origin.protocol !== "https:") {
    return {
      url: null,
      missing: [],
      error: "Only http(s) API endpoints can be called from the browser.",
    };
  }
  const { path, missing } = substitutePath(endpoint.path, endpoint, values);
  if (missing.length > 0) {
    return { url: null, missing };
  }
  const url = new URL(path, origin.origin);
  for (const param of endpoint.parameters) {
    if (param.location !== "query") continue;
    const value = (values[param.id] ?? "").trim();
    if (value) {
      url.searchParams.set(param.name, value);
    }
  }
  return { url: url.toString(), missing: [] };
}

function buildCurl(
  method: string,
  url: string,
  headers: Record<string, string>,
  body: string,
): string {
  const parts = [`curl -X ${method} '${url}'`];
  for (const [name, value] of Object.entries(headers)) {
    if (value) {
      parts.push(`-H '${name}: ${value.replace(/'/g, "'\\''")}'`);
    }
  }
  if (body) {
    parts.push(`-d '${body.replace(/'/g, "'\\''")}'`);
  }
  return parts.join(" \\\n  ");
}

function formatJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

function ParamInput({
  param,
  value,
  onChange,
}: {
  param: PublicApiEndpoint["parameters"][number];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm text-muted">
      <span className="flex flex-wrap items-center gap-2 font-mono text-xs">
        {param.location === "path" ? "{" : ""}
        {param.name}
        {param.location === "path" ? "}" : ""}
        {param.required ? <span className="text-red-300">required</span> : null}
        {param.type ? (
          <span className="text-muted/60">{param.type}</span>
        ) : null}
      </span>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={param.example ?? param.name}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm text-foreground outline-none transition-colors focus:border-accent"
      />
      {param.description ? (
        <span className="text-xs text-muted/70">{param.description}</span>
      ) : null}
    </label>
  );
}

export function ApiExplorer({
  api,
  projectSlug,
}: {
  api: PublicApiDocs;
  projectSlug: string;
}) {
  const groups = useMemo(() => {
    const map = new Map<string, PublicApiEndpoint[]>();
    for (const endpoint of api.endpoints) {
      const list = map.get(endpoint.group) ?? [];
      list.push(endpoint);
      map.set(endpoint.group, list);
    }
    return [...map.entries()];
  }, [api.endpoints]);

  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const first = api.endpoints[0]?.id ?? null;
    if (typeof window === "undefined") return first;
    const hash = window.location.hash;
    if (hash.startsWith("#api-")) {
      const id = hash.slice(5);
      if (api.endpoints.some((entry) => entry.id === id)) return id;
    }
    return first;
  });
  const [environmentId, setEnvironmentId] = useState<string | null>(
    defaultEnvironment(api)?.id ?? null,
  );
  const [paramValues, setParamValues] = useState<ParamValues>({});
  const [headerValues, setHeaderValues] = useState<HeaderValues>({});
  const [bodyText, setBodyText] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<PlaygroundResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const endpoint = api.endpoints.find((entry) => entry.id === selectedId) ?? null;
  const environment =
    api.environments.find((env) => env.id === environmentId) ??
    defaultEnvironment(api);

  const [prevEndpointId, setPrevEndpointId] = useState<string | null>(null);
  if (endpoint && endpoint.id !== prevEndpointId) {
    setPrevEndpointId(endpoint.id);
    setParamValues(defaultParamValues(endpoint));
    const headers: HeaderValues = {};
    for (const param of endpoint.parameters) {
      if (param.location === "header") {
        headers[param.id] = param.example ?? "";
      }
    }
    setHeaderValues(headers);
    setBodyText(
      endpoint.exampleRequest !== undefined && endpoint.exampleRequest !== null
        ? JSON.stringify(endpoint.exampleRequest, null, 2)
        : "",
    );
    setResult(null);
    setError(null);
  }

  useEffect(() => {
    if (!endpoint) return;
    trackEvent({
      eventType: "api_endpoint_viewed",
      projectSlug,
      metadata: { method: endpoint.method, context: endpoint.id.slice(0, 60) },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint?.id]);

  const selectEndpoint = (id: string) => {
    setSelectedId(id);
    window.history.replaceState(null, "", `#${endpointAnchorId(id)}`);
  };

  const paramGroups = useMemo(() => {
    if (!endpoint) return { path: [], query: [], header: [] } as Record<
      string,
      PublicApiEndpoint["parameters"]
    >;
    return {
      path: endpoint.parameters.filter((p) => p.location === "path"),
      query: endpoint.parameters.filter((p) => p.location === "query"),
      header: endpoint.parameters.filter((p) => p.location === "header"),
    };
  }, [endpoint]);

  const canExecute = Boolean(
    endpoint?.executable && environment && api.enabled,
  );
  const hasBody = Boolean(endpoint && BODY_METHODS.has(endpoint.method));

  const execute = useCallback(async () => {
    if (!endpoint || !environment || pending) return;
    setError(null);
    setResult(null);

    const { url, missing, error: urlError } = buildRequestUrl(
      environment.baseUrl,
      endpoint,
      paramValues,
    );
    if (urlError) {
      setError(urlError);
      return;
    }
    if (!url || missing.length > 0) {
      setError(
        `Missing required path parameter${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}`,
      );
      return;
    }

    let body: string | undefined;
    if (hasBody) {
      const trimmed = bodyText.trim();
      if (trimmed) {
        try {
          JSON.parse(trimmed);
        } catch {
          setError("Request body must be valid JSON.");
          return;
        }
        body = trimmed;
      }
    }

    const headers: Record<string, string> = {};
    for (const header of api.globalHeaders) {
      if (header.name.trim()) {
        headers[header.name.trim()] = header.value;
      }
    }
    for (const param of endpoint.parameters) {
      if (param.location !== "header") continue;
      const value = (headerValues[param.id] ?? "").trim();
      if (value) {
        headers[param.name] = value;
      }
    }
    if (body) {
      headers["Content-Type"] = "application/json";
    }

    const controller = new AbortController();
    abortRef.current = controller;
    const timeout = window.setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS,
    );
    const started = performance.now();
    setPending(true);

    try {
      const response = await fetch(resolveFetchUrl(url), {
        method: endpoint.method,
        headers,
        body,
        signal: controller.signal,
        credentials: "omit",
        redirect: "follow",
      });
      const durationMs = Math.round(performance.now() - started);
      const text = await response.text();
      const truncated = text.length > MAX_RESPONSE_CHARS;
      const responseHeaders = [...response.headers.entries()].map(
        ([name, value]) => ({ name, value }),
      );
      setResult({
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders.slice(0, 50),
        bodyText: truncated ? text.slice(0, MAX_RESPONSE_CHARS) : text,
        durationMs,
        truncated,
      });
      trackEvent({
        eventType: "api_playground_executed",
        projectSlug,
        metadata: {
          method: endpoint.method,
          httpStatus: response.status,
          environment: environment.name.slice(0, 60),
        },
      });
    } catch (err) {
      const durationMs = Math.round(performance.now() - started);
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      const isCors =
        err instanceof TypeError &&
        (err.message.toLowerCase().includes("failed to fetch") ||
          err.message.toLowerCase().includes("networkerror") ||
          err.message.toLowerCase().includes("cors"));
      setError(
        isAbort
          ? `Request timed out after ${REQUEST_TIMEOUT_MS / 1000}s.`
          : isCors
            ? "Request blocked — the API likely does not allow cross-origin (CORS) requests from this site. Requests to this site's own API go through a same-origin proxy; external APIs are called directly from your browser."
            : err instanceof Error
              ? err.message
              : "Request failed.",
      );
      trackEvent({
        eventType: "api_playground_error",
        projectSlug,
        metadata: {
          method: endpoint.method,
          environment: environment.name.slice(0, 60),
          value: durationMs,
        },
      });
    } finally {
      window.clearTimeout(timeout);
      abortRef.current = null;
      setPending(false);
    }
  }, [
    endpoint,
    environment,
    pending,
    paramValues,
    headerValues,
    bodyText,
    hasBody,
    api.globalHeaders,
    projectSlug,
  ]);

  const clearResponse = () => {
    setResult(null);
    setError(null);
  };

  const previewUrl = endpoint && environment
    ? buildRequestUrl(environment.baseUrl, endpoint, paramValues).url
    : null;

  const curl = endpoint && previewUrl
    ? buildCurl(endpoint.method, previewUrl, {
        ...Object.fromEntries(api.globalHeaders.map((h) => [h.name, h.value])),
        ...Object.fromEntries(
          endpoint.parameters
            .filter((p) => p.location === "header")
            .map((p) => [p.name, headerValues[p.id] ?? ""])
            .filter(([, v]) => v.trim()),
        ),
        ...(bodyText.trim() ? { "Content-Type": "application/json" } : {}),
      }, bodyText.trim())
    : "";

  if (!endpoint) {
    return (
      <section
        id="api-explorer"
        className="mt-16 scroll-mt-24 rounded-3xl border border-border bg-surface/70 p-6"
      >
        <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
          {api.title ?? "API explorer"}
        </h2>
        <p className="mt-3 text-sm text-muted">No endpoints configured yet.</p>
      </section>
    );
  }

  return (
    <section
      id="api-explorer"
      className="mt-16 scroll-mt-24"
      aria-label={api.title ?? "API explorer"}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            {api.title ?? "API explorer"}
          </h2>
          {api.description ? (
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
              {api.description}
            </p>
          ) : null}
        </div>
        {api.environments.length > 0 ? (
          <label className="flex items-center gap-2 text-sm text-muted">
            Environment
            <select
              value={environment?.id ?? ""}
              onChange={(event) => setEnvironmentId(event.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            >
              {api.environments.map((env) => (
                <option key={env.id} value={env.id}>
                  {env.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {api.securityNotes || api.authentication ? (
        <div className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-400/5 px-5 py-4 text-sm text-amber-100/90">
          {api.authentication ? (
            <p>
              <span className="font-medium">Authentication: </span>
              {api.authentication}
            </p>
          ) : null}
          {api.securityNotes ? <p className="mt-1">{api.securityNotes}</p> : null}
          <p className="mt-2 text-xs text-amber-100/70">
            Requests to this site&rsquo;s own API are sent through a same-origin
            proxy; external APIs are called directly from your browser and
            must allow CORS. Anything you type here is visible to you and the
            API provider — never enter secrets you would not share publicly.
          </p>
        </div>
      ) : (
        <p className="mt-4 rounded-2xl border border-border bg-surface/50 px-5 py-3 text-xs text-muted">
          Requests to this site&rsquo;s own API go through a same-origin proxy;
          external APIs are called directly from your browser and must allow
          CORS. Do not enter secrets you would not share publicly.
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[16rem_1fr]">
        <nav
          aria-label="API endpoint groups"
          className="rounded-2xl border border-border bg-surface/50 p-4"
        >
          {groups.map(([group, endpoints]) => (
            <div key={group} className="mb-4 last:mb-0">
              <h3 className="px-2 pb-1 font-mono text-xs uppercase tracking-[0.16em] text-muted">
                {group}
              </h3>
              <ul className="space-y-1">
                {endpoints.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => selectEndpoint(entry.id)}
                      aria-current={entry.id === endpoint.id ? "true" : undefined}
                      className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${
                        entry.id === endpoint.id
                          ? "bg-raised text-accent"
                          : "text-muted hover:bg-raised/60 hover:text-foreground"
                      }`}
                    >
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${API_METHOD_STYLES[entry.method] ?? "border-border text-muted"}`}
                      >
                        {entry.method}
                      </span>
                      <span className="truncate">{entry.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="min-w-0 space-y-6">
          <div
            id={endpointAnchorId(endpoint.id)}
            className="scroll-mt-28 rounded-2xl border border-border bg-surface/70 p-5"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${API_METHOD_STYLES[endpoint.method] ?? "border-border text-muted"}`}
              >
                {endpoint.method}
              </span>
              <code className="break-all font-mono text-sm text-foreground">
                {endpoint.path}
              </code>
              {endpoint.deprecated ? (
                <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 font-mono text-xs text-amber-300">
                  deprecated
                </span>
              ) : null}
              {endpoint.authenticationRequired ? (
                <span className="rounded-full border border-border px-2 py-0.5 font-mono text-xs text-muted">
                  auth required
                </span>
              ) : null}
            </div>
            <h3 className="mt-3 text-lg font-medium text-foreground">
              {endpoint.name}
            </h3>
            {endpoint.description ? (
              <p className="mt-2 max-w-2xl text-sm leading-7 text-muted whitespace-pre-line">
                {endpoint.description}
              </p>
            ) : null}
            {previewUrl ? (
              <p className="mt-3 break-all font-mono text-xs text-muted">
                {previewUrl}
              </p>
            ) : null}
            {endpoint.tags.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {endpoint.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-border px-2.5 py-0.5 font-mono text-xs text-muted"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          {paramGroups.path.length > 0 || paramGroups.query.length > 0 ? (
            <div className="rounded-2xl border border-border bg-surface/70 p-5">
              <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
                Parameters
              </h4>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {[...paramGroups.path, ...paramGroups.query].map((param) => (
                  <ParamInput
                    key={param.id}
                    param={param}
                    value={paramValues[param.id] ?? ""}
                    onChange={(value) =>
                      setParamValues((current) => ({
                        ...current,
                        [param.id]: value,
                      }))
                    }
                  />
                ))}
              </div>
            </div>
          ) : null}

          {paramGroups.header.length > 0 ? (
            <div className="rounded-2xl border border-border bg-surface/70 p-5">
              <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
                Headers
              </h4>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {paramGroups.header.map((param) => (
                  <ParamInput
                    key={param.id}
                    param={param}
                    value={headerValues[param.id] ?? ""}
                    onChange={(value) =>
                      setHeaderValues((current) => ({
                        ...current,
                        [param.id]: value,
                      }))
                    }
                  />
                ))}
              </div>
            </div>
          ) : null}

          {api.globalHeaders.length > 0 ? (
            <div className="rounded-2xl border border-border bg-surface/50 p-5">
              <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
                Default headers
              </h4>
              <ul className="mt-3 space-y-1 font-mono text-xs text-muted">
                {api.globalHeaders.map((header) => (
                  <li key={header.name}>
                    {header.name}: {header.value}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {hasBody ? (
            <div className="rounded-2xl border border-border bg-surface/70 p-5">
              <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
                Request body
              </h4>
              {endpoint.requestBodyDescription ? (
                <p className="mt-2 text-sm text-muted">
                  {endpoint.requestBodyDescription}
                </p>
              ) : null}
              <textarea
                value={bodyText}
                onChange={(event) => setBodyText(event.target.value)}
                rows={8}
                spellCheck={false}
                placeholder='{"key": "value"}'
                aria-label="Request body JSON"
                className="mt-3 w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm text-foreground outline-none focus:border-accent"
              />
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            {canExecute ? (
              <button
                type="button"
                onClick={() => void execute()}
                disabled={pending}
                className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-background transition-opacity disabled:opacity-50"
              >
                {pending ? "Sending…" : "Send request"}
              </button>
            ) : (
              <p className="text-sm text-muted">
                Execution is disabled for this endpoint. You can still review the
                request format and examples below.
              </p>
            )}
            {result || error ? (
              <button
                type="button"
                onClick={clearResponse}
                className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-accent"
              >
                Clear
              </button>
            ) : null}
          </div>

          {endpoint.responses.length > 0 ? (
            <div className="rounded-2xl border border-border bg-surface/50 p-5">
              <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
                Example responses
              </h4>
              <div className="mt-3 space-y-4">
                {endpoint.responses.map((response) => (
                  <div key={response.status}>
                    <p className="font-mono text-xs text-muted">
                      <span
                        className={
                          response.status < 300
                            ? "text-emerald-300"
                            : response.status < 400
                              ? "text-amber-300"
                              : "text-red-300"
                        }
                      >
                        {response.status}
                      </span>
                      {response.description ? ` — ${response.description}` : ""}
                    </p>
                    {response.body !== undefined && response.body !== null ? (
                      <pre className="mt-2 overflow-x-auto rounded-lg border border-border bg-background p-3 text-xs leading-6 text-muted">
                        {formatJson(JSON.stringify(response.body))}
                      </pre>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {endpoint.exampleResponse !== undefined &&
          endpoint.exampleResponse !== null &&
          endpoint.responses.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface/50 p-5">
              <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
                Example response
              </h4>
              <pre className="mt-2 overflow-x-auto rounded-lg border border-border bg-background p-3 text-xs leading-6 text-muted">
                {formatJson(JSON.stringify(endpoint.exampleResponse))}
              </pre>
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-400/40 bg-red-400/5 px-5 py-4 text-sm text-red-200"
            >
              {error}
            </div>
          ) : null}

          {result ? (
            <div className="rounded-2xl border border-border bg-background">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
                <p className="font-mono text-sm">
                  <span
                    className={
                      result.status < 300
                        ? "text-emerald-300"
                        : result.status < 400
                          ? "text-amber-300"
                          : "text-red-300"
                    }
                  >
                    {result.status} {result.statusText}
                  </span>
                  <span className="ml-3 text-xs text-muted">
                    {result.durationMs}ms
                  </span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard
                        ?.writeText(result.bodyText)
                        .catch(() => undefined);
                    }}
                    className="rounded-full border border-border px-3 py-1 font-mono text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    Copy response
                  </button>
                </div>
              </div>
              {result.headers.length > 0 ? (
                <details className="border-b border-border px-5 py-3">
                  <summary className="cursor-pointer font-mono text-xs text-muted">
                    Response headers ({result.headers.length})
                  </summary>
                  <ul className="mt-2 space-y-1 font-mono text-xs text-muted">
                    {result.headers.map((header) => (
                      <li key={header.name}>
                        {header.name}: {header.value}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
              <pre className="max-h-[28rem] overflow-auto p-5 text-xs leading-6 text-foreground">
                {formatJson(result.bodyText) || "(empty response)"}
              </pre>
              {result.truncated ? (
                <p className="border-t border-border px-5 py-2 text-xs text-muted">
                  Response truncated at {MAX_RESPONSE_CHARS.toLocaleString()} characters.
                </p>
              ) : null}
            </div>
          ) : null}

          {curl ? (
            <details className="rounded-2xl border border-border bg-surface/50 p-5">
              <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.18em] text-muted">
                cURL
              </summary>
              <div className="mt-3 flex items-start justify-between gap-3">
                <pre className="overflow-x-auto text-xs leading-6 text-muted">
                  {curl}
                </pre>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard
                      ?.writeText(curl)
                      .catch(() => undefined);
                  }}
                  className="shrink-0 rounded-full border border-border px-3 py-1 font-mono text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                >
                  Copy
                </button>
              </div>
            </details>
          ) : null}
        </div>
      </div>
    </section>
  );
}
