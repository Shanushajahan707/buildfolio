"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import type {
  ApiDocumentation,
  ApiEndpoint,
  ApiEnvironment,
  ApiMethod,
  ApiParameter,
  ApiResponseExample,
  JsonValue,
} from "@/types/documentation";
import {
  API_METHOD_OPTIONS,
  API_PARAMETER_LOCATION_OPTIONS,
  API_PARAMETER_TYPE_OPTIONS,
} from "@/types/documentation";
import {
  CheckboxField,
  Field,
  IconButton,
  SelectInput,
  TextArea,
  TextInput,
} from "../editor/fields";

function emptyEnvironment(): ApiEnvironment {
  return { id: crypto.randomUUID(), name: "", baseUrl: "https://" };
}

function emptyEndpoint(): ApiEndpoint {
  return {
    id: crypto.randomUUID(),
    group: "General",
    name: "",
    method: "GET",
    path: "/",
    authenticationRequired: false,
    deprecated: false,
    tags: [],
    parameters: [],
    responses: [],
    executable: false,
  };
}

function emptyParameter(): ApiParameter {
  return {
    id: crypto.randomUUID(),
    name: "",
    location: "query",
  };
}

/** Delete button with inline two-step confirmation (no browser dialogs). */
export function ConfirmDeleteButton({
  label,
  onConfirm,
}: {
  label: string;
  onConfirm: () => void;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [armed]);

  return (
    <button
      type="button"
      onClick={() => {
        if (armed) {
          onConfirm();
          setArmed(false);
        } else {
          setArmed(true);
        }
      }}
      aria-label={armed ? `${label} — click again to confirm` : label}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
        armed
          ? "border-red-400/60 bg-red-400/10 text-red-200"
          : "border-border text-muted hover:border-red-300/60 hover:text-red-200"
      }`}
    >
      <Trash2 className="h-3.5 w-3.5" />
      {armed ? "Confirm delete" : "Delete"}
    </button>
  );
}

/** JSON editor field that only commits valid JSON to the parent. */
function JsonField({
  label,
  hint,
  value,
  onChange,
  rows = 6,
}: {
  label: string;
  hint?: string;
  value: JsonValue | undefined;
  onChange: (next: JsonValue | undefined) => void;
  rows?: number;
}) {
  const serialized = value === undefined ? "" : JSON.stringify(value, null, 2);
  const [text, setText] = useState(serialized);
  const [error, setError] = useState<string | null>(null);

  const update = (next: string) => {
    setText(next);
    const trimmed = next.trim();
    if (!trimmed) {
      setError(null);
      onChange(undefined);
      return;
    }
    try {
      onChange(JSON.parse(trimmed) as JsonValue);
      setError(null);
    } catch {
      setError("Invalid JSON — fix the syntax to save this value.");
    }
  };

  return (
    <Field label={label} hint={hint}>
      <TextArea
        value={text}
        onChange={(event) => update(event.target.value)}
        rows={rows}
        className="font-mono text-xs"
        spellCheck={false}
      />
      {error ? <span className="text-xs text-red-300">{error}</span> : null}
    </Field>
  );
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function ParametersEditor({
  value,
  onChange,
}: {
  value: ApiParameter[];
  onChange: (next: ApiParameter[]) => void;
}) {
  const update = (index: number, patch: Partial<ApiParameter>) => {
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  return (
    <div className="flex flex-col gap-3">
      {value.map((param, index) => (
        <div
          key={param.id}
          className="grid gap-2 rounded-lg border border-border/70 bg-background/60 p-3 sm:grid-cols-[1fr_7rem_7rem_auto]"
        >
          <TextInput
            value={param.name}
            onChange={(event) => update(index, { name: event.target.value })}
            placeholder="name"
            aria-label={`Parameter ${index + 1} name`}
          />
          <SelectInput
            value={param.location}
            onChange={(event) =>
              update(index, {
                location: event.target.value as ApiParameter["location"],
              })
            }
            options={API_PARAMETER_LOCATION_OPTIONS}
            aria-label={`Parameter ${index + 1} location`}
          />
          <SelectInput
            value={param.type ?? "string"}
            onChange={(event) =>
              update(index, {
                type: event.target.value as ApiParameter["type"],
              })
            }
            options={API_PARAMETER_TYPE_OPTIONS}
            aria-label={`Parameter ${index + 1} type`}
          />
          <div className="flex items-center gap-1">
            <label className="flex items-center gap-1.5 text-xs text-muted">
              <input
                type="checkbox"
                checked={param.required === true}
                onChange={(event) =>
                  update(index, { required: event.target.checked })
                }
                className="h-3.5 w-3.5 accent-[#2dd4bf]"
              />
              Req
            </label>
            <IconButton
              label="Remove parameter"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </IconButton>
          </div>
          <div className="sm:col-span-4 grid gap-2 sm:grid-cols-2">
            <TextInput
              value={param.example ?? ""}
              onChange={(event) => update(index, { example: event.target.value })}
              placeholder="Example value"
              aria-label={`Parameter ${index + 1} example`}
            />
            <TextInput
              value={param.description ?? ""}
              onChange={(event) =>
                update(index, { description: event.target.value })
              }
              placeholder="Description"
              aria-label={`Parameter ${index + 1} description`}
            />
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...value, emptyParameter()])}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <Plus className="h-3.5 w-3.5" /> Add parameter
      </button>
    </div>
  );
}

function ResponsesEditor({
  value,
  onChange,
}: {
  value: ApiResponseExample[];
  onChange: (next: ApiResponseExample[]) => void;
}) {
  const update = (index: number, patch: Partial<ApiResponseExample>) => {
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  return (
    <div className="flex flex-col gap-3">
      {value.map((response, index) => (
        <div
          key={index}
          className="rounded-lg border border-border/70 bg-background/60 p-3"
        >
          <div className="flex items-center gap-2">
            <div className="w-24">
              <TextInput
                type="number"
                min={100}
                max={599}
                value={String(response.status)}
                onChange={(event) =>
                  update(index, { status: Number(event.target.value) || 200 })
                }
                aria-label={`Response ${index + 1} status`}
              />
            </div>
            <div className="flex-1">
              <TextInput
                value={response.description ?? ""}
                onChange={(event) =>
                  update(index, { description: event.target.value })
                }
                placeholder="Description"
                aria-label={`Response ${index + 1} description`}
              />
            </div>
            <IconButton
              label="Remove response"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </IconButton>
          </div>
          <div className="mt-2">
            <JsonField
              label="Response body (JSON, optional)"
              value={response.body}
              onChange={(body) => update(index, { body })}
              rows={4}
            />
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...value, { status: 200 }])}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <Plus className="h-3.5 w-3.5" /> Add response example
      </button>
    </div>
  );
}

function EndpointEditor({
  endpoint,
  index,
  total,
  onChange,
  onRemove,
  onMove,
}: {
  endpoint: ApiEndpoint;
  index: number;
  total: number;
  onChange: (next: ApiEndpoint) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  const [open, setOpen] = useState(index === 0);
  const patch = (next: Partial<ApiEndpoint>) => onChange({ ...endpoint, ...next });
  const tagsText = endpoint.tags.join(", ");

  return (
    <div className="rounded-xl border border-border bg-background/60">
      <div className="flex items-center justify-between gap-3 p-4">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span
            className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
              endpoint.method === "GET"
                ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                : endpoint.method === "DELETE"
                  ? "border-red-400/40 bg-red-400/10 text-red-300"
                  : "border-sky-400/40 bg-sky-400/10 text-sky-300"
            }`}
          >
            {endpoint.method}
          </span>
          <span className="truncate font-mono text-xs text-muted">
            {endpoint.path || "/"}
          </span>
          <span className="truncate text-sm text-foreground">
            {endpoint.name || "Untitled endpoint"}
          </span>
          {endpoint.executable ? (
            <span className="shrink-0 rounded-full border border-accent/40 px-2 py-0.5 font-mono text-[10px] text-accent">
              executable
            </span>
          ) : null}
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          <IconButton label="Move endpoint up" onClick={() => onMove(-1)} disabled={index === 0}>
            <ChevronUp className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label="Move endpoint down"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </IconButton>
          <ConfirmDeleteButton label="Remove endpoint" onConfirm={onRemove} />
        </div>
      </div>

      {open ? (
        <div className="space-y-4 border-t border-border/70 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Group">
              <TextInput
                value={endpoint.group}
                onChange={(event) => patch({ group: event.target.value })}
                placeholder="e.g. Widgets"
              />
            </Field>
            <Field label="Name">
              <TextInput
                value={endpoint.name}
                onChange={(event) => patch({ name: event.target.value })}
                placeholder="List widgets"
              />
            </Field>
          </div>
          <Field label="Description">
            <TextArea
              value={endpoint.description ?? ""}
              onChange={(event) => patch({ description: event.target.value })}
              rows={3}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
            <Field label="Method">
              <SelectInput
                value={endpoint.method}
                onChange={(event) =>
                  patch({ method: event.target.value as ApiMethod })
                }
                options={API_METHOD_OPTIONS}
              />
            </Field>
            <Field label="Path" hint="Use {param} placeholders for path parameters.">
              <TextInput
                value={endpoint.path}
                onChange={(event) => patch({ path: event.target.value })}
                placeholder="/widgets/{id}"
                className="font-mono text-xs"
              />
            </Field>
          </div>
          <Field label="Tags (comma-separated)">
            <TextInput
              value={tagsText}
              onChange={(event) =>
                patch({
                  tags: event.target.value
                    .split(",")
                    .map((tag) => tag.trim())
                    .filter((tag) => tag.length > 0),
                })
              }
              placeholder="widgets, public"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <CheckboxField
              label="Authentication required"
              checked={endpoint.authenticationRequired}
              onChange={(event) =>
                patch({ authenticationRequired: event.target.checked })
              }
            />
            <CheckboxField
              label="Deprecated"
              checked={endpoint.deprecated}
              onChange={(event) => patch({ deprecated: event.target.checked })}
            />
            <CheckboxField
              label="Allow public execution"
              checked={endpoint.executable}
              onChange={(event) => patch({ executable: event.target.checked })}
            />
          </div>
          <Field
            label="Parameters"
            hint="Path params use {name} in the path; query and header params are sent by the playground."
          >
            <ParametersEditor
              value={endpoint.parameters}
              onChange={(parameters) => patch({ parameters })}
            />
          </Field>
          <Field label="Request body description (optional)">
            <TextInput
              value={endpoint.requestBodyDescription ?? ""}
              onChange={(event) =>
                patch({ requestBodyDescription: event.target.value })
              }
            />
          </Field>
          <JsonField
            label="Example request (JSON, optional)"
            value={endpoint.exampleRequest}
            onChange={(exampleRequest) => patch({ exampleRequest })}
          />
          <JsonField
            label="Example response (JSON, optional)"
            value={endpoint.exampleResponse}
            onChange={(exampleResponse) => patch({ exampleResponse })}
          />
          <Field label="Response examples">
            <ResponsesEditor
              value={endpoint.responses}
              onChange={(responses) => patch({ responses })}
            />
          </Field>
        </div>
      ) : null}
    </div>
  );
}

export function ApiDocsEditor({
  value,
  onChange,
}: {
  value: ApiDocumentation;
  onChange: (next: ApiDocumentation) => void;
}) {
  const patch = (next: Partial<ApiDocumentation>) => onChange({ ...value, ...next });

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <CheckboxField
          label="Enable API documentation & playground"
          checked={value.enabled}
          onChange={(event) => patch({ enabled: event.target.checked })}
        />
      </div>
      {value.enabled ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <TextInput
                value={value.title ?? ""}
                onChange={(event) => patch({ title: event.target.value })}
                placeholder="API reference"
              />
            </Field>
            <Field label="Base URL (optional fallback)">
              <TextInput
                value={value.baseUrl ?? ""}
                onChange={(event) => patch({ baseUrl: event.target.value })}
                placeholder="https://api.example.com"
                inputMode="url"
              />
            </Field>
          </div>
          <Field label="Description">
            <TextArea
              value={value.description ?? ""}
              onChange={(event) => patch({ description: event.target.value })}
              rows={2}
            />
          </Field>
          <Field label="Authentication notes">
            <TextArea
              value={value.authentication ?? ""}
              onChange={(event) => patch({ authentication: event.target.value })}
              rows={2}
              placeholder="How visitors authenticate (never store secrets here)."
            />
          </Field>
          <Field label="Security notes">
            <TextArea
              value={value.securityNotes ?? ""}
              onChange={(event) => patch({ securityNotes: event.target.value })}
              rows={2}
              placeholder="Warnings shown in the playground."
            />
          </Field>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Environments
            </h4>
            <div className="mt-3 flex flex-col gap-3">
              {value.environments.map((env, index) => (
                <div
                  key={env.id}
                  className="grid gap-2 rounded-lg border border-border/70 bg-background/60 p-3 sm:grid-cols-[1fr_1fr_2fr_auto_auto]"
                >
                  <TextInput
                    value={env.name}
                    onChange={(event) =>
                      patch({
                        environments: value.environments.map((item, i) =>
                          i === index ? { ...item, name: event.target.value } : item,
                        ),
                      })
                    }
                    placeholder="Production"
                    aria-label={`Environment ${index + 1} name`}
                  />
                  <TextInput
                    value={env.baseUrl}
                    onChange={(event) =>
                      patch({
                        environments: value.environments.map((item, i) =>
                          i === index
                            ? { ...item, baseUrl: event.target.value }
                            : item,
                        ),
                      })
                    }
                    placeholder="https://api.example.com"
                    inputMode="url"
                    aria-label={`Environment ${index + 1} base URL`}
                  />
                  <TextInput
                    value={env.description ?? ""}
                    onChange={(event) =>
                      patch({
                        environments: value.environments.map((item, i) =>
                          i === index
                            ? { ...item, description: event.target.value }
                            : item,
                        ),
                      })
                    }
                    placeholder="Description"
                    aria-label={`Environment ${index + 1} description`}
                  />
                  <label className="flex items-center gap-1.5 text-xs text-muted">
                    <input
                      type="checkbox"
                      checked={env.isDefault === true}
                      onChange={(event) =>
                        patch({
                          environments: value.environments.map((item, i) => ({
                            ...item,
                            isDefault:
                              i === index ? event.target.checked : false,
                          })),
                        })
                      }
                      className="h-3.5 w-3.5 accent-[#2dd4bf]"
                    />
                    Default
                  </label>
                  <ConfirmDeleteButton
                    label="Remove environment"
                    onConfirm={() =>
                      patch({
                        environments: value.environments.filter(
                          (_, i) => i !== index,
                        ),
                      })
                    }
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  patch({ environments: [...value.environments, emptyEnvironment()] })
                }
                className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
              >
                <Plus className="h-3.5 w-3.5" /> Add environment
              </button>
            </div>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Global headers
            </h4>
            <div className="mt-3 flex flex-col gap-2">
              {value.globalHeaders.map((header, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="w-48">
                    <TextInput
                      value={header.name}
                      onChange={(event) =>
                        patch({
                          globalHeaders: value.globalHeaders.map((item, i) =>
                            i === index ? { ...item, name: event.target.value } : item,
                          ),
                        })
                      }
                      placeholder="Header name"
                      aria-label={`Header ${index + 1} name`}
                    />
                  </div>
                  <div className="flex-1">
                    <TextInput
                      value={header.value}
                      onChange={(event) =>
                        patch({
                          globalHeaders: value.globalHeaders.map((item, i) =>
                            i === index
                              ? { ...item, value: event.target.value }
                              : item,
                          ),
                        })
                      }
                      placeholder="Value"
                      aria-label={`Header ${index + 1} value`}
                    />
                  </div>
                  <IconButton
                    label="Remove header"
                    onClick={() =>
                      patch({
                        globalHeaders: value.globalHeaders.filter(
                          (_, i) => i !== index,
                        ),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </IconButton>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  patch({ globalHeaders: [...value.globalHeaders, { name: "", value: "" }] })
                }
                className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
              >
                <Plus className="h-3.5 w-3.5" /> Add header
              </button>
            </div>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Endpoints
            </h4>
            <p className="mt-1 text-xs text-muted">
              Execution is off by default. Only enable “Allow public execution”
              for safe, non-destructive endpoints — visitors call the API
              directly from their browser.
            </p>
            <div className="mt-3 flex flex-col gap-3">
              {value.endpoints.map((endpoint, index) => (
                <EndpointEditor
                  key={endpoint.id}
                  endpoint={endpoint}
                  index={index}
                  total={value.endpoints.length}
                  onChange={(next) =>
                    patch({
                      endpoints: value.endpoints.map((item, i) =>
                        i === index ? next : item,
                      ),
                    })
                  }
                  onRemove={() =>
                    patch({
                      endpoints: value.endpoints.filter((_, i) => i !== index),
                    })
                  }
                  onMove={(direction) =>
                    patch({ endpoints: moveItem(value.endpoints, index, direction) })
                  }
                />
              ))}
              <button
                type="button"
                onClick={() =>
                  patch({ endpoints: [...value.endpoints, emptyEndpoint()] })
                }
                className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
              >
                <Plus className="h-3.5 w-3.5" /> Add endpoint
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
