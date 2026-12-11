"use client";

import { useState } from "react";
import type {
  PlaygroundApiEndpoint,
  PlaygroundChartConfig,
  PlaygroundCoupon,
  PlaygroundDatasetColumn,
  PlaygroundGuidedStep,
  PlaygroundItem,
  PlaygroundModule,
  PlaygroundModuleConfig,
  PlaygroundOptionParam,
  PlaygroundSandboxProvider,
} from "@/types/playground";
import {
  Checkbox,
  Field,
  JsonField,
  NumberInput,
  SelectInput,
  TextArea,
  TextInput,
} from "./fields";

const MODULE_TYPE_OPTIONS = [
  { value: "interactive-ui", label: "Interactive UI demo" },
  { value: "api-playground", label: "API playground" },
  { value: "simulated-app", label: "Simulated app" },
  { value: "data-visualization", label: "Data visualization" },
  { value: "guided-demo", label: "Guided demo" },
  { value: "external-sandbox", label: "External sandbox" },
] as const;

const HTTP_METHODS = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
] as const;

const PROVIDERS: { value: PlaygroundSandboxProvider; label: string }[] = [
  { value: "codepen", label: "CodePen" },
  { value: "codesandbox", label: "CodeSandbox" },
  { value: "stackblitz", label: "StackBlitz" },
  { value: "generic", label: "Generic embed" },
];

function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-background/40 p-3">
      <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
        {title}
      </p>
      {children}
    </div>
  );
}

function ItemRow({
  item,
  onChange,
  onRemove,
}: {
  item: PlaygroundItem;
  onChange: (item: PlaygroundItem) => void;
  onRemove: () => void;
}) {
  return (
    <Panel title={item.name || item.id || "Item"}>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Name">
          <TextInput value={item.name} onChange={(v) => onChange({ ...item, name: v })} />
        </Field>
        <Field label="Description">
          <TextInput value={item.description ?? ""} onChange={(v) => onChange({ ...item, description: v || undefined })} />
        </Field>
        <Field label="Price (cents)">
          <NumberInput value={item.priceCents} onChange={(v) => onChange({ ...item, priceCents: v })} min={0} />
        </Field>
        <Field label="Category">
          <TextInput value={item.category ?? ""} onChange={(v) => onChange({ ...item, category: v || undefined })} />
        </Field>
        <Field label="Image URL">
          <TextInput value={item.imageUrl ?? ""} onChange={(v) => onChange({ ...item, imageUrl: v || undefined })} />
        </Field>
        <Field label="Tags (comma separated)">
          <TextInput
            value={(item.tags ?? []).join(", ")}
            onChange={(v) =>
              onChange({
                ...item,
                tags: v
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean),
              })
            }
          />
        </Field>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="mt-2 text-xs text-red-300/80 transition-colors hover:text-red-200"
      >
        Remove item
      </button>
    </Panel>
  );
}

function ItemListEditor({
  items,
  onChange,
}: {
  items: PlaygroundItem[];
  onChange: (items: PlaygroundItem[]) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((item, index) => (
        <ItemRow
          key={item.id}
          item={item}
          onChange={(next) =>
            onChange(items.map((it, i) => (i === index ? next : it)))
          }
          onRemove={() => onChange(items.filter((_, i) => i !== index))}
        />
      ))}
      <button
        type="button"
        onClick={() =>
          onChange([
            ...items,
            { id: newId("item"), name: "New item" },
          ])
        }
        className="self-start rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        + Add item
      </button>
    </div>
  );
}

function ParamRow({
  param,
  onChange,
  onRemove,
}: {
  param: PlaygroundOptionParam;
  onChange: (param: PlaygroundOptionParam) => void;
  onRemove: () => void;
}) {
  return (
    <div className="grid gap-2 rounded-lg border border-border/60 p-2 sm:grid-cols-5">
      <TextInput value={param.name} onChange={(v) => onChange({ ...param, name: v })} />
      <SelectInput
        value={param.type}
        onChange={(v) => onChange({ ...param, type: v })}
        options={[
          { value: "string", label: "string" },
          { value: "number", label: "number" },
          { value: "boolean", label: "boolean" },
        ]}
      />
      <label className="flex items-center gap-2 text-xs text-muted">
        <input
          type="checkbox"
          checked={param.required ?? false}
          onChange={(e) => onChange({ ...param, required: e.target.checked || undefined })}
          className="h-4 w-4 accent-accent"
        />
        required
      </label>
      <TextInput
        value={String(param.defaultValue ?? "")}
        onChange={(v) =>
          onChange({
            ...param,
            defaultValue:
              param.type === "number"
                ? Number(v) || undefined
                : param.type === "boolean"
                  ? v === "true"
                  : v || undefined,
          })
        }
      />
      <button type="button" onClick={onRemove} className="text-xs text-red-300/80 hover:text-red-200">
        Remove
      </button>
    </div>
  );
}

function EndpointEditor({
  endpoint,
  onChange,
  onRemove,
}: {
  endpoint: PlaygroundApiEndpoint;
  onChange: (endpoint: PlaygroundApiEndpoint) => void;
  onRemove: () => void;
}) {
  const [bodyJson, setBodyJson] = useState(() =>
    endpoint.bodyTemplate ? JSON.stringify(endpoint.bodyTemplate, null, 2) : "",
  );
  const [bodyError, setBodyError] = useState<string | null>(null);

  return (
    <Panel title={`${endpoint.method} ${endpoint.path || endpoint.id}`}>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Endpoint ID">
          <TextInput value={endpoint.id} onChange={(v) => onChange({ ...endpoint, id: v })} />
        </Field>
        <Field label="Name">
          <TextInput value={endpoint.name} onChange={(v) => onChange({ ...endpoint, name: v })} />
        </Field>
        <Field label="Method">
          <SelectInput
            value={endpoint.method}
            onChange={(v) =>
              onChange({ ...endpoint, method: v as PlaygroundApiEndpoint["method"] })
            }
            options={HTTP_METHODS.map((m) => ({ value: m, label: m }))}
          />
        </Field>
        <Field label="Path (mock, e.g. /api/products)">
          <TextInput value={endpoint.path} onChange={(v) => onChange({ ...endpoint, path: v })} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <TextInput value={endpoint.description ?? ""} onChange={(v) => onChange({ ...endpoint, description: v || undefined })} />
          </Field>
        </div>
      </div>

      <div className="mt-3">
        <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
          Parameters
        </p>
        <div className="flex flex-col gap-2">
          {endpoint.params.map((param, index) => (
            <ParamRow
              key={`${param.name}-${index}`}
              param={param}
              onChange={(next) =>
                onChange({
                  ...endpoint,
                  params: endpoint.params.map((p, i) => (i === index ? next : p)),
                })
              }
              onRemove={() =>
                onChange({ ...endpoint, params: endpoint.params.filter((_, i) => i !== index) })
              }
            />
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...endpoint,
                params: [...endpoint.params, { name: "", type: "string" }],
              })
            }
            className="self-start text-xs text-accent transition-colors hover:opacity-80"
          >
            + Add param
          </button>
        </div>
      </div>

      {endpoint.method !== "GET" ? (
        <div className="mt-3">
          <Field label="Request body template (JSON)" error={bodyError ?? undefined}>
            <TextArea
              value={bodyJson}
              onChange={(v) => {
                setBodyJson(v);
                try {
                  onChange({ ...endpoint, bodyTemplate: v.trim() ? JSON.parse(v) : undefined });
                  setBodyError(null);
                } catch {
                  setBodyError("Invalid JSON — saved value kept until valid");
                }
              }}
              rows={3}
            />
          </Field>
        </div>
      ) : null}

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <Field label="Mock status">
          <NumberInput
            value={endpoint.response.status}
            onChange={(v) =>
              onChange({ ...endpoint, response: { ...endpoint.response, status: v ?? 200 } })
            }
            min={100}
            max={599}
          />
        </Field>
        <Field label="Latency (ms)">
          <NumberInput
            value={endpoint.response.latencyMs}
            onChange={(v) =>
              onChange({ ...endpoint, response: { ...endpoint.response, latencyMs: v } })
            }
            min={0}
          />
        </Field>
        <Field label="Response headers (JSON)">
          <TextInput
            value={JSON.stringify(endpoint.response.headers ?? {})}
            onChange={(v) => {
              try {
                onChange({
                  ...endpoint,
                  response: { ...endpoint.response, headers: JSON.parse(v || "{}") },
                });
              } catch {
                /* keep last valid */
              }
            }}
          />
        </Field>
      </div>
      <div className="mt-2">
        <ResponseBodyField
          endpoint={endpoint}
          onChange={onChange}
        />
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="mt-2 text-xs text-red-300/80 transition-colors hover:text-red-200"
      >
        Remove endpoint
      </button>
    </Panel>
  );
}

function ResponseBodyField({
  endpoint,
  onChange,
}: {
  endpoint: PlaygroundApiEndpoint;
  onChange: (endpoint: PlaygroundApiEndpoint) => void;
}) {
  const [text, setText] = useState(() => JSON.stringify(endpoint.response.body, null, 2));
  const [error, setError] = useState<string | null>(null);
  return (
    <Field label="Mock response body (JSON)" error={error ?? undefined}>
      <TextArea
        value={text}
        rows={4}
        onChange={(v) => {
          setText(v);
          try {
            onChange({ ...endpoint, response: { ...endpoint.response, body: JSON.parse(v) } });
            setError(null);
          } catch {
            setError("Invalid JSON");
          }
        }}
      />
    </Field>
  );
}

function CouponRow({
  coupon,
  onChange,
  onRemove,
}: {
  coupon: PlaygroundCoupon;
  onChange: (coupon: PlaygroundCoupon) => void;
  onRemove: () => void;
}) {
  return (
    <div className="grid gap-2 rounded-lg border border-border/60 p-2 sm:grid-cols-5">
      <TextInput value={coupon.code} onChange={(v) => onChange({ ...coupon, code: v.toUpperCase() })} />
      <SelectInput
        value={coupon.kind}
        onChange={(v) => onChange({ ...coupon, kind: v })}
        options={[
          { value: "percent", label: "percent" },
          { value: "fixed", label: "fixed (cents)" },
        ]}
      />
      <NumberInput value={coupon.value} onChange={(v) => onChange({ ...coupon, value: v ?? 0 })} min={0} />
      <NumberInput
        value={coupon.minSubtotalCents}
        onChange={(v) => onChange({ ...coupon, minSubtotalCents: v })}
        min={0}
      />
      <button type="button" onClick={onRemove} className="text-xs text-red-300/80 hover:text-red-200">
        Remove
      </button>
    </div>
  );
}

function ColumnRow({
  column,
  onChange,
  onRemove,
}: {
  column: PlaygroundDatasetColumn;
  onChange: (column: PlaygroundDatasetColumn) => void;
  onRemove: () => void;
}) {
  return (
    <div className="grid gap-2 rounded-lg border border-border/60 p-2 sm:grid-cols-4">
      <TextInput value={column.key} onChange={(v) => onChange({ ...column, key: v })} />
      <TextInput value={column.label} onChange={(v) => onChange({ ...column, label: v })} />
      <SelectInput
        value={column.type}
        onChange={(v) => onChange({ ...column, type: v })}
        options={[
          { value: "string", label: "string" },
          { value: "number", label: "number" },
          { value: "date", label: "date" },
        ]}
      />
      <button type="button" onClick={onRemove} className="text-xs text-red-300/80 hover:text-red-200">
        Remove
      </button>
    </div>
  );
}

function ChartRow({
  chart,
  onChange,
  onRemove,
}: {
  chart: PlaygroundChartConfig;
  onChange: (chart: PlaygroundChartConfig) => void;
  onRemove: () => void;
}) {
  return (
    <Panel title={chart.title || chart.id}>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="ID">
          <TextInput value={chart.id} onChange={(v) => onChange({ ...chart, id: v })} />
        </Field>
        <Field label="Title">
          <TextInput value={chart.title} onChange={(v) => onChange({ ...chart, title: v })} />
        </Field>
        <Field label="Chart type">
          <SelectInput
            value={chart.chartType}
            onChange={(v) => onChange({ ...chart, chartType: v })}
            options={[
              { value: "bar", label: "Bar" },
              { value: "line", label: "Line" },
              { value: "area", label: "Area" },
              { value: "pie", label: "Pie" },
            ]}
          />
        </Field>
        <Field label="X column">
          <TextInput value={chart.x} onChange={(v) => onChange({ ...chart, x: v })} />
        </Field>
        <Field label="Y column">
          <TextInput value={chart.y} onChange={(v) => onChange({ ...chart, y: v })} />
        </Field>
        <Field label="Group by (optional)">
          <TextInput value={chart.groupBy ?? ""} onChange={(v) => onChange({ ...chart, groupBy: v || undefined })} />
        </Field>
        <Field label="Aggregation">
          <SelectInput
            value={chart.aggregation ?? "sum"}
            onChange={(v) => onChange({ ...chart, aggregation: v === "sum" ? undefined : v })}
            options={[
              { value: "sum", label: "Sum" },
              { value: "avg", label: "Average" },
              { value: "count", label: "Count" },
              { value: "min", label: "Min" },
              { value: "max", label: "Max" },
            ]}
          />
        </Field>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="mt-2 text-xs text-red-300/80 transition-colors hover:text-red-200"
      >
        Remove chart
      </button>
    </Panel>
  );
}

function StepRow({
  step,
  onChange,
  onRemove,
}: {
  step: PlaygroundGuidedStep;
  onChange: (step: PlaygroundGuidedStep) => void;
  onRemove: () => void;
}) {
  return (
    <Panel title={step.title || step.id}>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="ID">
          <TextInput value={step.id} onChange={(v) => onChange({ ...step, id: v })} />
        </Field>
        <Field label="Title">
          <TextInput value={step.title} onChange={(v) => onChange({ ...step, title: v })} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <TextArea value={step.description ?? ""} onChange={(v) => onChange({ ...step, description: v || undefined })} rows={2} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Content (markdown-lite)">
            <TextArea value={step.content ?? ""} onChange={(v) => onChange({ ...step, content: v || undefined })} rows={3} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Checklist items (one per line)">
            <TextArea
              value={(step.checklist ?? []).join("\n")}
              onChange={(v) =>
                onChange({
                  ...step,
                  checklist: v
                    .split("\n")
                    .map((l) => l.trim())
                    .filter(Boolean),
                })
              }
              rows={2}
            />
          </Field>
        </div>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="mt-2 text-xs text-red-300/80 transition-colors hover:text-red-200"
      >
        Remove step
      </button>
    </Panel>
  );
}

function ConfigEditor({
  module,
  onChange,
}: {
  module: PlaygroundModule;
  onChange: (config: PlaygroundModuleConfig) => void;
}) {
  const config = module.config;
  switch (config.type) {
    case "interactive-ui":
      return (
        <div className="flex flex-col gap-3">
          <Field label="Dataset label">
            <TextInput
              value={config.datasetLabel ?? ""}
              onChange={(v) => onChange({ ...config, datasetLabel: v || undefined })}
            />
          </Field>
          <div className="grid gap-2 sm:grid-cols-2">
            <Checkbox
              checked={config.options.searchable ?? false}
              onChange={(v) =>
                onChange({ ...config, options: { ...config.options, searchable: v || undefined } })
              }
              label="Search"
            />
            <Checkbox
              checked={config.options.categoryFilter ?? false}
              onChange={(v) =>
                onChange({ ...config, options: { ...config.options, categoryFilter: v || undefined } })
              }
              label="Category filter"
            />
            <Checkbox
              checked={config.options.sortable ?? false}
              onChange={(v) =>
                onChange({ ...config, options: { ...config.options, sortable: v || undefined } })
              }
              label="Sorting"
            />
            <Checkbox
              checked={config.options.cart ?? false}
              onChange={(v) =>
                onChange({ ...config, options: { ...config.options, cart: v || undefined } })
              }
              label="Cart"
            />
            <Field label="Page size">
              <NumberInput
                value={config.options.pageSize}
                onChange={(v) =>
                  onChange({ ...config, options: { ...config.options, pageSize: v } })
                }
                min={1}
                max={100}
              />
            </Field>
          </div>
          <ItemListEditor
            items={config.items}
            onChange={(items) => onChange({ ...config, items })}
          />
        </div>
      );
    case "api-playground":
      return (
        <div className="flex flex-col gap-3">
          {config.endpoints.map((endpoint, index) => (
            <EndpointEditor
              key={`${endpoint.id}-${index}`}
              endpoint={endpoint}
              onChange={(next) =>
                onChange({
                  ...config,
                  endpoints: config.endpoints.map((e, i) => (i === index ? next : e)),
                })
              }
              onRemove={() =>
                onChange({ ...config, endpoints: config.endpoints.filter((_, i) => i !== index) })
              }
            />
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...config,
                endpoints: [
                  ...config.endpoints,
                  {
                    id: newId("ep"),
                    name: "New endpoint",
                    method: "GET",
                    path: "/api/example",
                    params: [],
                    response: { status: 200, body: { ok: true } },
                  },
                ],
              })
            }
            className="self-start rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            + Add endpoint
          </button>
        </div>
      );
    case "simulated-app":
      return (
        <div className="flex flex-col gap-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <Field label="Currency (ISO)">
              <TextInput value={config.currency} onChange={(v) => onChange({ ...config, currency: v.toUpperCase() })} />
            </Field>
            <Field label="Tax %">
              <NumberInput value={config.taxPercent} onChange={(v) => onChange({ ...config, taxPercent: v })} min={0} max={100} />
            </Field>
            <Field label="Flat shipping (cents)">
              <NumberInput
                value={config.shipping.flatCents}
                onChange={(v) => onChange({ ...config, shipping: { ...config.shipping, flatCents: v ?? 0 } })}
                min={0}
              />
            </Field>
            <Field label="Free shipping over (cents)">
              <NumberInput
                value={config.shipping.freeOverCents}
                onChange={(v) => onChange({ ...config, shipping: { ...config.shipping, freeOverCents: v } })}
                min={0}
              />
            </Field>
          </div>
          <ItemListEditor
            items={config.products}
            onChange={(products) => onChange({ ...config, products })}
          />
          <div>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              Coupons
            </p>
            <div className="flex flex-col gap-2">
              {config.coupons.map((coupon, index) => (
                <CouponRow
                  key={`${coupon.code}-${index}`}
                  coupon={coupon}
                  onChange={(next) =>
                    onChange({ ...config, coupons: config.coupons.map((c, i) => (i === index ? next : c)) })
                  }
                  onRemove={() =>
                    onChange({ ...config, coupons: config.coupons.filter((_, i) => i !== index) })
                  }
                />
              ))}
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...config,
                    coupons: [...config.coupons, { code: "SAVE10", kind: "percent", value: 10 }],
                  })
                }
                className="self-start text-xs text-accent transition-colors hover:opacity-80"
              >
                + Add coupon
              </button>
            </div>
          </div>
        </div>
      );
    case "data-visualization":
      return (
        <div className="flex flex-col gap-3">
          <div>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              Columns
            </p>
            <div className="flex flex-col gap-2">
              {config.columns.map((column, index) => (
                <ColumnRow
                  key={`${column.key}-${index}`}
                  column={column}
                  onChange={(next) =>
                    onChange({ ...config, columns: config.columns.map((c, i) => (i === index ? next : c)) })
                  }
                  onRemove={() =>
                    onChange({ ...config, columns: config.columns.filter((_, i) => i !== index) })
                  }
                />
              ))}
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...config,
                    columns: [...config.columns, { key: "col", label: "Column", type: "string" }],
                  })
                }
                className="self-start text-xs text-accent transition-colors hover:opacity-80"
              >
                + Add column
              </button>
            </div>
          </div>
          <JsonField
            label="Rows (JSON array of records)"
            value={JSON.stringify(config.rows, null, 2)}
            onChange={(v) => {
              try {
                onChange({ ...config, rows: JSON.parse(v) });
              } catch {
                /* invalid JSON ignored until parseable */
              }
            }}
            rows={6}
          />
          <div>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              Charts
            </p>
            <div className="flex flex-col gap-2">
              {config.charts.map((chart, index) => (
                <ChartRow
                  key={`${chart.id}-${index}`}
                  chart={chart}
                  onChange={(next) =>
                    onChange({ ...config, charts: config.charts.map((c, i) => (i === index ? next : c)) })
                  }
                  onRemove={() =>
                    onChange({ ...config, charts: config.charts.filter((_, i) => i !== index) })
                  }
                />
              ))}
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...config,
                    charts: [
                      ...config.charts,
                      { id: newId("chart"), title: "New chart", chartType: "bar", x: "", y: "" },
                    ],
                  })
                }
                className="self-start text-xs text-accent transition-colors hover:opacity-80"
              >
                + Add chart
              </button>
            </div>
          </div>
        </div>
      );
    case "guided-demo":
      return (
        <div className="flex flex-col gap-3">
          {config.steps.map((step, index) => (
            <StepRow
              key={`${step.id}-${index}`}
              step={step}
              onChange={(next) =>
                onChange({ ...config, steps: config.steps.map((s, i) => (i === index ? next : s)) })
              }
              onRemove={() =>
                onChange({ ...config, steps: config.steps.filter((_, i) => i !== index) })
              }
            />
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...config,
                steps: [
                  ...config.steps,
                  { id: newId("step"), title: "New step" },
                ],
              })
            }
            className="self-start rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            + Add step
          </button>
        </div>
      );
    case "external-sandbox":
      return (
        <div className="flex flex-col gap-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Provider">
              <SelectInput
                value={config.provider}
                onChange={(v) => onChange({ ...config, provider: v })}
                options={PROVIDERS}
              />
            </Field>
            <Field label="Embed title">
              <TextInput value={config.title} onChange={(v) => onChange({ ...config, title: v })} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Embed URL (must be on the provider's allowlisted domain)">
                <TextInput value={config.embedUrl} onChange={(v) => onChange({ ...config, embedUrl: v })} />
              </Field>
            </div>
            <Field label="Height (px)">
              <NumberInput value={config.height} onChange={(v) => onChange({ ...config, height: v })} min={200} max={2000} />
            </Field>
            <div className="flex items-end pb-1">
              <Checkbox
                checked={config.allowFullscreen ?? false}
                onChange={(v) => onChange({ ...config, allowFullscreen: v || undefined })}
                label="Allow fullscreen"
              />
            </div>
          </div>
        </div>
      );
    default:
      return null;
  }
}

import { configForType } from "./module-defaults";

export function ModuleEditor({
  module,
  onChange,
  onRemove,
}: {
  module: PlaygroundModule;
  onChange: (module: PlaygroundModule) => void;
  onRemove: () => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface/60 p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Checkbox
          checked={module.enabled}
          onChange={(v) => onChange({ ...module, enabled: v })}
          label="Enabled"
        />
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          {module.type}
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="ml-auto text-xs text-red-300/80 transition-colors hover:text-red-200"
        >
          Remove module
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title">
          <TextInput value={module.title} onChange={(v) => onChange({ ...module, title: v })} />
        </Field>
        <Field label="Type">
          <SelectInput
            value={module.type}
            onChange={(v) =>
              onChange({
                ...module,
                type: v,
                config: configForType(v),
              })
            }
            options={[...MODULE_TYPE_OPTIONS]}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <TextInput value={module.description ?? ""} onChange={(v) => onChange({ ...module, description: v || undefined })} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Instructions shown to visitors">
            <TextArea value={module.instructions ?? ""} onChange={(v) => onChange({ ...module, instructions: v || undefined })} rows={2} />
          </Field>
        </div>
      </div>
      <div className="mt-4">
        <ConfigEditor
          module={module}
          onChange={(config) => onChange({ ...module, config })}
        />
      </div>
    </div>
  );
}
