"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  ArchitectureAnnotation,
  ArchitectureDiagram,
  ArchitectureEdge,
  ArchitectureFlow,
  ArchitectureLegendItem,
  ArchitectureNode,
  ArchitectureNodeField,
  ArchitectureProfile,
} from "@/types/architecture";
import {
  ARCHITECTURE_CARDINALITY_OPTIONS,
  ARCHITECTURE_DIAGRAM_TYPE_OPTIONS,
  ARCHITECTURE_DIRECTION_OPTIONS,
  ARCHITECTURE_NODE_CATEGORY_OPTIONS,
  ARCHITECTURE_RELATIONSHIP_OPTIONS,
  ARCHITECTURE_STYLE_OPTIONS,
} from "@/types/architecture";
import type { ApiEndpoint } from "@/types/documentation";
import { DOC_VISIBILITY_OPTIONS } from "@/types/documentation";
import type { ProjectComplexity } from "@/types/project";
import {
  getProjectArchitecture,
  updateProjectArchitecture,
} from "@/lib/admin/architecture";
import { getProjectDocumentation } from "@/lib/admin/documentation";
import { ApiError } from "@/lib/admin/client";
import {
  CheckboxField,
  Field,
  IconButton,
  SelectInput,
  TextArea,
  TextInput,
} from "../editor/fields";
import { useToast } from "../toast";
import { DiagramViewer } from "@/components/architecture/DiagramViewer";
import { ARCHITECTURE_TEMPLATES } from "./architecture-templates";

const COMPLEXITY_OPTIONS: { value: ProjectComplexity; label: string }[] = [
  { value: "simple", label: "Simple" },
  { value: "moderate", label: "Moderate" },
  { value: "advanced", label: "Advanced" },
];

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function EnumSelect<T extends string>({
  value,
  onChange,
  options,
  allowNone = false,
}: {
  value: string;
  onChange: (next: T | undefined) => void;
  options: readonly { value: T; label: string }[];
  allowNone?: boolean;
}) {
  return (
    <select
      value={value}
      onChange={(event) =>
        onChange((event.target.value || undefined) as T | undefined)
      }
      className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent"
    >
      {allowNone ? <option value="">None</option> : null}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function uid(): string {
  return crypto.randomUUID();
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function emptyProfile(): ArchitectureProfile {
  return {
    enabled: false,
    visibility: "public",
    diagrams: [],
  };
}

function emptyNode(): ArchitectureNode {
  return {
    id: uid(),
    label: "",
    category: "service",
    position: { x: 200, y: 200 },
    visibility: "public",
  };
}

function emptyEdge(nodes: ArchitectureNode[]): ArchitectureEdge {
  return {
    id: uid(),
    source: nodes[0]?.id ?? "",
    target: nodes[1]?.id ?? nodes[0]?.id ?? "",
    type: "calls",
    direction: "forward",
  };
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const next = [...items];
  const target = index + direction;
  if (target < 0 || target >= next.length) return items;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

interface DocLinkOptions {
  pages: { slug: string; title: string }[];
  endpoints: ApiEndpoint[];
}

function NodeEditor({
  node,
  options,
  onChange,
  onRemove,
}: {
  node: ArchitectureNode;
  options: DocLinkOptions;
  onChange: (next: ArchitectureNode) => void;
  onRemove: () => void;
}) {
  const patch = (next: Partial<ArchitectureNode>) => onChange({ ...node, ...next });
  const setPosition = (axis: "x" | "y", raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    patch({ position: { ...node.position, [axis]: value } });
  };
  return (
    <div className="rounded-xl border border-border bg-background/60 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-xs text-muted">
          Node · <span className="text-foreground">{node.label || node.id}</span>
        </span>
        <IconButton label="Remove node" onClick={onRemove} danger>
          <Trash2 className="h-3.5 w-3.5" />
        </IconButton>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Label">
          <TextInput
            value={node.label}
            onChange={(event) => patch({ label: event.target.value })}
            placeholder="API server"
          />
        </Field>
        <Field label="Category">
          <EnumSelect
            value={node.category}
            onChange={(next) =>
              patch({ category: next as ArchitectureNode["category"] })
            }
            options={ARCHITECTURE_NODE_CATEGORY_OPTIONS}
          />
        </Field>
        <Field label="Technology">
          <TextInput
            value={node.technology ?? ""}
            onChange={(event) =>
              patch({ technology: event.target.value || undefined })
            }
            placeholder="Node.js, PostgreSQL…"
          />
        </Field>
        <Field label="Icon identifier (optional)">
          <TextInput
            value={node.icon ?? ""}
            onChange={(event) =>
              patch({ icon: event.target.value || undefined })
            }
            placeholder="server, database…"
          />
        </Field>
        <Field label="Position X">
          <TextInput
            value={String(node.position.x)}
            onChange={(event) => setPosition("x", event.target.value)}
            inputMode="numeric"
            className="font-mono text-xs"
          />
        </Field>
        <Field label="Position Y">
          <TextInput
            value={String(node.position.y)}
            onChange={(event) => setPosition("y", event.target.value)}
            inputMode="numeric"
            className="font-mono text-xs"
          />
        </Field>
        <Field label="Documentation page">
          <select
            value={node.docPageSlug ?? ""}
            onChange={(event) =>
              patch({ docPageSlug: event.target.value || undefined })
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent"
          >
            <option value="">None</option>
            {options.pages.map((page) => (
              <option key={page.slug} value={page.slug}>
                {page.title} ({page.slug})
              </option>
            ))}
          </select>
        </Field>
        <Field label="API endpoint">
          <select
            value={node.apiEndpointId ?? ""}
            onChange={(event) =>
              patch({ apiEndpointId: event.target.value || undefined })
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent"
          >
            <option value="">None</option>
            {options.endpoints.map((endpoint) => (
              <option key={endpoint.id} value={endpoint.id}>
                {endpoint.method} {endpoint.path}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Visibility">
          <SelectInput
            value={node.visibility}
            onChange={(event) =>
              patch({
                visibility: event.target.value as ArchitectureNode["visibility"],
              })
            }
            options={DOC_VISIBILITY_OPTIONS}
          />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="Description">
          <TextArea
            value={node.description ?? ""}
            onChange={(event) =>
              patch({ description: event.target.value || undefined })
            }
            rows={2}
          />
        </Field>
      </div>
    </div>
  );
}

function EdgeEditor({
  edge,
  nodes,
  onChange,
  onRemove,
}: {
  edge: ArchitectureEdge;
  nodes: ArchitectureNode[];
  onChange: (next: ArchitectureEdge) => void;
  onRemove: () => void;
}) {
  const patch = (next: Partial<ArchitectureEdge>) => onChange({ ...edge, ...next });
  return (
    <div className="rounded-xl border border-border bg-background/60 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-xs text-muted">
          Edge ·{" "}
          <span className="text-foreground">
            {edge.label || `${edge.source} → ${edge.target}`}
          </span>
        </span>
        <IconButton label="Remove edge" onClick={onRemove} danger>
          <Trash2 className="h-3.5 w-3.5" />
        </IconButton>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Source node">
          <select
            value={edge.source}
            onChange={(event) => patch({ source: event.target.value })}
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent"
          >
            {nodes.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label || entry.id}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Target node">
          <select
            value={edge.target}
            onChange={(event) => patch({ target: event.target.value })}
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent"
          >
            {nodes.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label || entry.id}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Relationship">
          <EnumSelect
            value={edge.type}
            onChange={(next) =>
              patch({ type: next as ArchitectureEdge["type"] })
            }
            options={ARCHITECTURE_RELATIONSHIP_OPTIONS}
          />
        </Field>
        <Field label="Direction">
          <EnumSelect
            value={edge.direction}
            onChange={(next) =>
              patch({ direction: next as ArchitectureEdge["direction"] })
            }
            options={ARCHITECTURE_DIRECTION_OPTIONS}
          />
        </Field>
        <Field label="Label">
          <TextInput
            value={edge.label ?? ""}
            onChange={(event) =>
              patch({ label: event.target.value || undefined })
            }
            placeholder="HTTPS requests"
          />
        </Field>
        <Field label="Cardinality (database diagrams)">
          <EnumSelect
            value={edge.cardinality ?? ""}
            onChange={(next) =>
              patch({ cardinality: next as ArchitectureEdge["cardinality"] })
            }
            options={ARCHITECTURE_CARDINALITY_OPTIONS}
            allowNone
          />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <CheckboxField
          label="Animated"
          checked={edge.animated ?? false}
          onChange={(event) =>
            patch({ animated: event.target.checked || undefined })
          }
        />
      </div>
      <div className="mt-3">
        <Field label="Description">
          <TextArea
            value={edge.description ?? ""}
            onChange={(event) =>
              patch({ description: event.target.value || undefined })
            }
            rows={2}
          />
        </Field>
      </div>
    </div>
  );
}

function FieldsEditor({
  fields,
  onChange,
}: {
  fields: ArchitectureNodeField[];
  onChange: (next: ArchitectureNodeField[]) => void;
}) {
  const patch = (index: number, next: Partial<ArchitectureNodeField>) =>
    onChange(fields.map((field, i) => (i === index ? { ...field, ...next } : field)));
  return (
    <div className="rounded-xl border border-dashed border-border p-4">
      <div className="flex items-center justify-between">
        <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
          Schema fields (database diagrams)
        </h4>
        <button
          type="button"
          onClick={() =>
            onChange([...fields, { name: "", type: "string" }])
          }
          className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
        >
          <Plus className="h-3.5 w-3.5" /> Add field
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {fields.map((field, index) => (
          <div
            key={index}
            className="grid gap-2 rounded-lg border border-border/60 bg-background/40 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
          >
            <TextInput
              value={field.name}
              onChange={(event) => patch(index, { name: event.target.value })}
              placeholder="field_name"
              className="font-mono text-xs"
            />
            <TextInput
              value={field.type}
              onChange={(event) => patch(index, { type: event.target.value })}
              placeholder="string / ObjectId…"
              className="font-mono text-xs"
            />
            <TextInput
              value={field.references ?? ""}
              onChange={(event) =>
                patch(index, { references: event.target.value || undefined })
              }
              placeholder="references collection"
              className="font-mono text-xs"
            />
            <div className="flex items-center gap-3">
              <CheckboxField
                label="PK"
                checked={field.primaryKey ?? false}
                onChange={(event) =>
                  patch(index, { primaryKey: event.target.checked || undefined })
                }
              />
              <CheckboxField
                label="Req"
                checked={field.required ?? false}
                onChange={(event) =>
                  patch(index, { required: event.target.checked || undefined })
                }
              />
              <IconButton
                label="Remove field"
                onClick={() => onChange(fields.filter((_, i) => i !== index))}
                danger
              >
                <Trash2 className="h-3.5 w-3.5" />
              </IconButton>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DiagramEditor({
  diagram,
  index,
  total,
  options,
  onChange,
  onRemove,
  onMove,
}: {
  diagram: ArchitectureDiagram;
  index: number;
  total: number;
  options: DocLinkOptions;
  onChange: (next: ArchitectureDiagram) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  const [open, setOpen] = useState(index === 0);
  const [preview, setPreview] = useState(false);
  const patch = (next: Partial<ArchitectureDiagram>) =>
    onChange({ ...diagram, ...next });

  const nodeIds = new Set(diagram.nodes.map((entry) => entry.id));
  const duplicateNodeIds = diagram.nodes.length !== nodeIds.size;
  const invalidEdges = diagram.edges.filter(
    (edge) => !nodeIds.has(edge.source) || !nodeIds.has(edge.target),
  );
  const duplicateEdgeIds =
    diagram.edges.length !== new Set(diagram.edges.map((entry) => entry.id)).size;
  const slugInvalid = diagram.slug.length > 0 && !SLUG_PATTERN.test(diagram.slug);

  const patchNode = (nodeIndex: number, next: ArchitectureNode) =>
    patch({
      nodes: diagram.nodes.map((entry, i) => (i === nodeIndex ? next : entry)),
    });
  const patchEdge = (edgeIndex: number, next: ArchitectureEdge) =>
    patch({
      edges: diagram.edges.map((entry, i) => (i === edgeIndex ? next : entry)),
    });

  return (
    <div className="rounded-2xl border border-border bg-surface/60">
      <div className="flex items-center justify-between gap-3 p-4">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="font-mono text-xs text-muted">#{index + 1}</span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
            {diagram.title || "Untitled diagram"}
          </span>
          <span className="shrink-0 rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted">
            {diagram.type}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          <IconButton
            label="Move diagram up"
            onClick={() => onMove(-1)}
            disabled={index === 0}
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label="Move diagram down"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Remove diagram" onClick={onRemove} danger>
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      {open ? (
        <div className="space-y-5 border-t border-border/70 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <TextInput
                value={diagram.title}
                onChange={(event) => patch({ title: event.target.value })}
                placeholder="System context"
              />
            </Field>
            <Field
              label="Slug"
              hint="Used in the URL: /architecture/{slug}"
            >
              <TextInput
                value={diagram.slug}
                onChange={(event) =>
                  patch({ slug: slugify(event.target.value) })
                }
                placeholder="system-context"
                className="font-mono text-xs"
              />
              {slugInvalid ? (
                <span className="text-xs text-red-300">
                  Slug may only contain lowercase letters, numbers, and hyphens.
                </span>
              ) : null}
            </Field>
          </div>
          <Field label="Description">
            <TextInput
              value={diagram.description ?? ""}
              onChange={(event) =>
                patch({ description: event.target.value || undefined })
              }
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Diagram type">
              <EnumSelect
                value={diagram.type}
                onChange={(next) =>
                  patch({ type: next as ArchitectureDiagram["type"] })
                }
                options={ARCHITECTURE_DIAGRAM_TYPE_OPTIONS}
              />
            </Field>
            <Field label="Order">
              <TextInput
                value={diagram.order != null ? String(diagram.order) : ""}
                onChange={(event) => {
                  const value = event.target.value;
                  patch({
                    order: value === "" ? undefined : Number(value) || 0,
                  });
                }}
                inputMode="numeric"
                className="font-mono text-xs"
              />
            </Field>
            <Field label="Visibility">
              <SelectInput
                value={diagram.visibility}
                onChange={(event) =>
                  patch({
                    visibility: event.target
                      .value as ArchitectureDiagram["visibility"],
                  })
                }
                options={DOC_VISIBILITY_OPTIONS}
              />
            </Field>
          </div>

          {duplicateNodeIds ? (
            <p className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
              Duplicate node IDs detected — IDs must be unique.
            </p>
          ) : null}
          {duplicateEdgeIds ? (
            <p className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
              Duplicate edge IDs detected — IDs must be unique.
            </p>
          ) : null}
          {invalidEdges.length > 0 ? (
            <p className="rounded-lg border border-red-400/40 bg-red-400/10 px-3 py-2 text-xs text-red-200">
              {invalidEdges.length} edge(s) reference missing nodes and will be
              rejected on save.
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Nodes ({diagram.nodes.length})
            </h4>
            <button
              type="button"
              onClick={() =>
                patch({ nodes: [...diagram.nodes, emptyNode()] })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
            >
              <Plus className="h-3.5 w-3.5" /> Add node
            </button>
          </div>
          <div className="flex flex-col gap-3">
            {diagram.nodes.map((entry, nodeIndex) => (
              <NodeEditor
                key={entry.id}
                node={entry}
                options={options}
                onChange={(next) => patchNode(nodeIndex, next)}
                onRemove={() =>
                  patch({
                    nodes: diagram.nodes.filter((_, i) => i !== nodeIndex),
                    edges: diagram.edges.filter(
                      (item) => item.source !== entry.id && item.target !== entry.id,
                    ),
                  })
                }
              />
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Edges ({diagram.edges.length})
            </h4>
            <button
              type="button"
              onClick={() =>
                patch({ edges: [...diagram.edges, emptyEdge(diagram.nodes)] })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
            >
              <Plus className="h-3.5 w-3.5" /> Add edge
            </button>
          </div>
          <div className="flex flex-col gap-3">
            {diagram.edges.map((entry, edgeIndex) => (
              <EdgeEditor
                key={entry.id}
                edge={entry}
                nodes={diagram.nodes}
                onChange={(next) => patchEdge(edgeIndex, next)}
                onRemove={() =>
                  patch({
                    edges: diagram.edges.filter((_, i) => i !== edgeIndex),
                  })
                }
              />
            ))}
          </div>

          {diagram.type === "database-relationship" ? (
            <div>
              <h4 className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-primary">
                Per-node schema fields
              </h4>
              <p className="mb-3 text-xs text-muted">
                Edit each database node&apos;s fields below its node card.
              </p>
              <div className="flex flex-col gap-4">
                {diagram.nodes
                  .filter((entry) => entry.category === "database")
                  .map((dbNode) => (
                    <div key={dbNode.id}>
                      <p className="mb-2 font-mono text-xs text-muted">
                        {dbNode.label || dbNode.id}
                      </p>
                      <FieldsEditor
                        fields={dbNode.fields ?? []}
                        onChange={(fields) =>
                          patch({
                            nodes: diagram.nodes.map((entry) =>
                              entry.id === dbNode.id ? { ...entry, fields } : entry,
                            ),
                          })
                        }
                      />
                    </div>
                  ))}
                {diagram.nodes.every((entry) => entry.category !== "database") ? (
                  <p className="text-xs text-muted">
                    No database-category nodes yet — set a node&apos;s category to
                    &quot;Database&quot; to edit its schema fields.
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          <LegendEditor
            legend={diagram.legend ?? []}
            onChange={(legend) => patch({ legend })}
          />
          <AnnotationsEditor
            annotations={diagram.annotations ?? []}
            nodes={diagram.nodes}
            onChange={(annotations) => patch({ annotations })}
          />
          <FlowsEditor
            flows={diagram.flows ?? []}
            nodes={diagram.nodes}
            edges={diagram.edges}
            onChange={(flows) => patch({ flows })}
          />

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPreview((value) => !value)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs text-foreground transition-colors hover:border-accent"
            >
              <Eye className="h-3.5 w-3.5" />
              {preview ? "Hide preview" : "Preview diagram"}
            </button>
            {diagram.templateId ? (
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                template: {diagram.templateId}
              </span>
            ) : null}
          </div>
          {preview ? (
            <div className="overflow-hidden rounded-2xl border border-border">
              <DiagramViewer diagram={diagram} />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function LegendEditor({
  legend,
  onChange,
}: {
  legend: ArchitectureLegendItem[];
  onChange: (next: ArchitectureLegendItem[]) => void;
}) {
  const patch = (index: number, next: Partial<ArchitectureLegendItem>) =>
    onChange(legend.map((item, i) => (i === index ? { ...item, ...next } : item)));
  return (
    <div className="rounded-xl border border-dashed border-border p-4">
      <div className="flex items-center justify-between">
        <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
          Legend ({legend.length})
        </h4>
        <button
          type="button"
          onClick={() =>
            onChange([...legend, { id: uid(), label: "" }])
          }
          className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
        >
          <Plus className="h-3.5 w-3.5" /> Add legend item
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {legend.map((item, index) => (
          <div
            key={item.id}
            className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]"
          >
            <TextInput
              value={item.label}
              onChange={(event) => patch(index, { label: event.target.value })}
              placeholder="Label"
            />
            <TextInput
              value={item.color ?? ""}
              onChange={(event) =>
                patch(index, { color: event.target.value || undefined })
              }
              placeholder="#38bdf8"
              className="font-mono text-xs"
            />
            <TextInput
              value={item.description ?? ""}
              onChange={(event) =>
                patch(index, { description: event.target.value || undefined })
              }
              placeholder="Description"
            />
            <IconButton
              label="Remove legend item"
              onClick={() => onChange(legend.filter((_, i) => i !== index))}
              danger
            >
              <Trash2 className="h-3.5 w-3.5" />
            </IconButton>
          </div>
        ))}
      </div>
    </div>
  );
}

function AnnotationsEditor({
  annotations,
  nodes,
  onChange,
}: {
  annotations: ArchitectureAnnotation[];
  nodes: ArchitectureNode[];
  onChange: (next: ArchitectureAnnotation[]) => void;
}) {
  const patch = (index: number, next: Partial<ArchitectureAnnotation>) =>
    onChange(
      annotations.map((item, i) => (i === index ? { ...item, ...next } : item)),
    );
  return (
    <div className="rounded-xl border border-dashed border-border p-4">
      <div className="flex items-center justify-between">
        <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
          Annotations ({annotations.length})
        </h4>
        <button
          type="button"
          onClick={() =>
            onChange([...annotations, { id: uid(), text: "" }])
          }
          className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
        >
          <Plus className="h-3.5 w-3.5" /> Add annotation
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {annotations.map((item, index) => (
          <div key={item.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <TextArea
              value={item.text}
              onChange={(event) => patch(index, { text: event.target.value })}
              placeholder="Explanatory note"
              rows={2}
            />
            <select
              value={item.nodeId ?? ""}
              onChange={(event) =>
                patch(index, { nodeId: event.target.value || undefined })
              }
              className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent"
            >
              <option value="">Whole diagram</option>
              {nodes.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label || entry.id}
                </option>
              ))}
            </select>
            <IconButton
              label="Remove annotation"
              onClick={() => onChange(annotations.filter((_, i) => i !== index))}
              danger
            >
              <Trash2 className="h-3.5 w-3.5" />
            </IconButton>
          </div>
        ))}
      </div>
    </div>
  );
}

function FlowsEditor({
  flows,
  nodes,
  edges,
  onChange,
}: {
  flows: ArchitectureFlow[];
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  onChange: (next: ArchitectureFlow[]) => void;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const patch = (index: number, next: Partial<ArchitectureFlow>) =>
    onChange(flows.map((flow, i) => (i === index ? { ...flow, ...next } : flow)));

  return (
    <div className="rounded-xl border border-dashed border-border p-4">
      <div className="flex items-center justify-between">
        <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
          Guided flows ({flows.length})
        </h4>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...flows,
              { id: uid(), title: "", steps: [] },
            ])
          }
          className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
        >
          <Plus className="h-3.5 w-3.5" /> Add flow
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {flows.map((flow, flowIndex) => (
          <div
            key={flow.id}
            className="rounded-lg border border-border/60 bg-background/40 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  setOpenIndex(openIndex === flowIndex ? null : flowIndex)
                }
                className="flex-1 text-left text-sm font-medium text-foreground"
              >
                {flow.title || `Flow ${flowIndex + 1}`}
                <span className="ml-2 font-mono text-[10px] text-muted">
                  {flow.steps.length} steps
                </span>
              </button>
              <IconButton
                label="Remove flow"
                onClick={() => onChange(flows.filter((_, i) => i !== flowIndex))}
                danger
              >
                <Trash2 className="h-3.5 w-3.5" />
              </IconButton>
            </div>
            {openIndex === flowIndex ? (
              <div className="mt-3 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Flow title">
                    <TextInput
                      value={flow.title}
                      onChange={(event) =>
                        patch(flowIndex, { title: event.target.value })
                      }
                      placeholder="User login"
                    />
                  </Field>
                  <Field label="Description">
                    <TextInput
                      value={flow.description ?? ""}
                      onChange={(event) =>
                        patch(flowIndex, {
                          description: event.target.value || undefined,
                        })
                      }
                    />
                  </Field>
                </div>
                <div className="flex flex-col gap-2">
                  {flow.steps.map((step, stepIndex) => (
                    <div
                      key={stepIndex}
                      className="grid gap-2 rounded-lg border border-border/50 p-2 sm:grid-cols-[1fr_1fr_2fr_auto]"
                    >
                      <select
                        value={step.nodeId}
                        onChange={(event) => {
                          const steps = [...flow.steps];
                          steps[stepIndex] = {
                            ...step,
                            nodeId: event.target.value,
                          };
                          patch(flowIndex, { steps });
                        }}
                        className="rounded-lg border border-border bg-background px-2 py-2 text-xs text-foreground outline-none focus:border-accent"
                      >
                        <option value="">Node…</option>
                        {nodes.map((entry) => (
                          <option key={entry.id} value={entry.id}>
                            {entry.label || entry.id}
                          </option>
                        ))}
                      </select>
                      <select
                        value={step.edgeId ?? ""}
                        onChange={(event) => {
                          const steps = [...flow.steps];
                          steps[stepIndex] = {
                            ...step,
                            edgeId: event.target.value || undefined,
                          };
                          patch(flowIndex, { steps });
                        }}
                        className="rounded-lg border border-border bg-background px-2 py-2 text-xs text-foreground outline-none focus:border-accent"
                      >
                        <option value="">Edge (optional)…</option>
                        {edges.map((entry) => (
                          <option key={entry.id} value={entry.id}>
                            {entry.label || entry.id}
                          </option>
                        ))}
                      </select>
                      <TextInput
                        value={step.explanation}
                        onChange={(event) => {
                          const steps = [...flow.steps];
                          steps[stepIndex] = {
                            ...step,
                            explanation: event.target.value,
                          };
                          patch(flowIndex, { steps });
                        }}
                        placeholder="What happens at this step"
                      />
                      <IconButton
                        label="Remove step"
                        onClick={() =>
                          patch(flowIndex, {
                            steps: flow.steps.filter((_, i) => i !== stepIndex),
                          })
                        }
                        danger
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </IconButton>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      patch(flowIndex, {
                        steps: [
                          ...flow.steps,
                          { nodeId: nodes[0]?.id ?? "", explanation: "" },
                        ],
                      })
                    }
                    className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add step
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProjectArchitectureEditor({
  slug,
  projectTitle,
}: {
  slug: string;
  projectTitle: string;
}) {
  const toast = useToast();
  const [profile, setProfile] = useState<ArchitectureProfile | null>(null);
  const [savedProfile, setSavedProfile] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [docOptions, setDocOptions] = useState<DocLinkOptions>({
    pages: [],
    endpoints: [],
  });
  const [templateId, setTemplateId] = useState("");
  const dirtyRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [archResponse, docsResponse] = await Promise.all([
          getProjectArchitecture(slug),
          getProjectDocumentation(slug).catch(() => null),
        ]);
        if (cancelled) return;
        const value = archResponse.architecture ?? emptyProfile();
        setProfile(value);
        setSavedProfile(JSON.stringify(value));
        const docs = docsResponse?.documentation;
        if (docs) {
          const pages = docs.groups.flatMap((group) =>
            group.pages.map((page) => ({ slug: page.slug, title: page.title })),
          );
          const endpoints = docs.api?.enabled ? docs.api.endpoints : [];
          setDocOptions({ pages, endpoints });
        }
      } catch (error) {
        if (cancelled) return;
        setLoadError(
          error instanceof ApiError
            ? error.message
            : "Failed to load architecture.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const dirty = profile !== null && JSON.stringify(profile) !== savedProfile;

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  const update = useCallback((next: ArchitectureProfile) => {
    setProfile(next);
  }, []);

  const save = async () => {
    if (!profile || saving) return;
    setSaving(true);
    try {
      const response = await updateProjectArchitecture(slug, profile);
      const value = response.architecture ?? profile;
      setProfile(value);
      setSavedProfile(JSON.stringify(value));
      toast.success("Architecture saved.");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? `Save failed: ${error.message}`
          : "Save failed. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const addDiagram = () => {
    if (!profile) return;
    const template = ARCHITECTURE_TEMPLATES.find((entry) => entry.id === templateId);
    if (template) {
      const built = template.build();
      const diagram: ArchitectureDiagram = {
        id: uid(),
        slug: slugify(built.title) || `diagram-${profile.diagrams.length + 1}`,
        visibility: "unlisted",
        ...built,
      };
      update({ ...profile, diagrams: [...profile.diagrams, diagram] });
      toast.info(
        "Template applied — customize the placeholder content before publishing.",
      );
      return;
    }
    update({
      ...profile,
      diagrams: [
        ...profile.diagrams,
        {
          id: uid(),
          slug: `diagram-${profile.diagrams.length + 1}`,
          title: "Untitled diagram",
          type: "custom",
          visibility: "unlisted",
          nodes: [],
          edges: [],
        },
      ],
    });
  };

  if (loading) {
    return (
      <div className="grid place-items-center py-24">
        <p className="font-mono text-sm text-muted">Loading architecture…</p>
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="rounded-2xl border border-red-400/40 bg-red-400/5 p-6 text-sm text-red-200">
        {loadError ?? "Architecture could not be loaded."}
      </div>
    );
  }

  const patchProfile = (next: Partial<ArchitectureProfile>) =>
    update({ ...profile, ...next });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl text-foreground">
            Architecture — {projectTitle}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {dirty ? "Unsaved changes" : "All changes saved"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href={`/projects/${slug}/architecture`}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-border px-4 py-2 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            View public page ↗
          </a>
          {dirty || saving ? (
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving}
              className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-background transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saving ? "Saving…" : "Save architecture"}
            </button>
          ) : null}
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface/60 p-5">
        <h3 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
          Overview
        </h3>
        <div className="mt-4 space-y-4">
          <CheckboxField
            label="Enable architecture section for this project"
            checked={profile.enabled}
            onChange={(event) => patchProfile({ enabled: event.target.checked })}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <TextInput
                value={profile.title ?? ""}
                onChange={(event) =>
                  patchProfile({ title: event.target.value || undefined })
                }
                placeholder="System architecture"
              />
            </Field>
            <Field label="Summary">
              <TextInput
                value={profile.summary ?? ""}
                onChange={(event) =>
                  patchProfile({ summary: event.target.value || undefined })
                }
              />
            </Field>
          </div>
          <Field label="Description">
            <TextArea
              value={profile.description ?? ""}
              onChange={(event) =>
                patchProfile({ description: event.target.value || undefined })
              }
              rows={3}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Architecture style">
              <EnumSelect
                value={profile.style ?? ""}
                onChange={(next) => patchProfile({ style: next })}
                options={ARCHITECTURE_STYLE_OPTIONS}
                allowNone
              />
            </Field>
            <Field label="Complexity">
              <EnumSelect
                value={profile.complexity ?? ""}
                onChange={(next) =>
                  patchProfile({ complexity: next as ProjectComplexity })
                }
                options={COMPLEXITY_OPTIONS}
                allowNone
              />
            </Field>
            <Field label="Visibility">
              <SelectInput
                value={profile.visibility}
                onChange={(event) =>
                  patchProfile({
                    visibility: event.target.value as ArchitectureProfile["visibility"],
                  })
                }
                options={DOC_VISIBILITY_OPTIONS}
              />
            </Field>
          </div>
          <Field
            label="Last updated"
            hint="ISO date (YYYY-MM-DD) shown to visitors"
          >
            <TextInput
              value={profile.lastUpdated ?? ""}
              onChange={(event) =>
                patchProfile({
                  lastUpdated: event.target.value || null,
                })
              }
              placeholder="2025-01-15"
              className="font-mono text-xs"
            />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            Diagrams ({profile.diagrams.length})
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={templateId}
              onChange={(event) => setTemplateId(event.target.value)}
              className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none"
              aria-label="Diagram template"
            >
              <option value="">Blank diagram</option>
              {ARCHITECTURE_TEMPLATES.filter((entry) => entry.id !== "blank").map(
                (entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.label}
                  </option>
                ),
              )}
            </select>
            <button
              type="button"
              onClick={addDiagram}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
            >
              <Plus className="h-3.5 w-3.5" /> Add diagram
            </button>
          </div>
        </div>
        <p className="mt-2 text-xs text-muted">
          Templates are starting points with placeholder content — customize
          every node, edge, and label before publishing.
        </p>
        <div className="mt-4 flex flex-col gap-4">
          {profile.diagrams.map((diagram, index) => (
            <DiagramEditor
              key={diagram.id}
              diagram={diagram}
              index={index}
              total={profile.diagrams.length}
              options={docOptions}
              onChange={(next) =>
                update({
                  ...profile,
                  diagrams: profile.diagrams.map((entry, i) =>
                    i === index ? next : entry,
                  ),
                })
              }
              onRemove={() =>
                update({
                  ...profile,
                  diagrams: profile.diagrams.filter((_, i) => i !== index),
                })
              }
              onMove={(direction) =>
                update({
                  ...profile,
                  diagrams: moveItem(profile.diagrams, index, direction),
                })
              }
            />
          ))}
          {profile.diagrams.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
              No diagrams yet. Add a blank diagram or start from a template.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
