"use client";

import { useMemo, useState } from "react";
import type {
  TourCompletionMode,
  TourStep,
  TourStepContent,
  TourTarget,
  TourTargetType,
} from "@/types/tour";
import type { DocVisibility } from "@/types/documentation";
import {
  defaultTarget,
  diagramOptions,
  docBlockOptions,
  docPageOptions,
  endpointOptions,
  flowOptions,
  nodeOptions,
  STORY_SECTION_OPTIONS,
  storyBlockOptions,
  TOUR_TARGET_TYPES,
  type TargetOption,
  type TourTargetResources,
} from "./tour-targets";

const VISIBILITIES: DocVisibility[] = ["public", "unlisted", "private"];
const COMPLETION_MODES: { value: TourCompletionMode; label: string }[] = [
  { value: "manual", label: "Manual (visitor marks complete)" },
  { value: "auto", label: "Auto (completes on next)" },
];
const CONTENT_TYPES = [
  "text",
  "image",
  "video",
  "code",
  "callout",
  "checklist",
  "link",
] as const;

let blockCounter = 0;
function newBlockId(): string {
  blockCounter += 1;
  return `block-${Date.now().toString(36)}-${blockCounter}`;
}

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent";
const labelCls =
  "mb-1 block font-mono text-[10px] uppercase tracking-[0.18em] text-muted";

function Select({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  options: TargetOption[];
  placeholder?: string;
  ariaLabel: string;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={ariaLabel}
      className={inputCls}
    >
      {placeholder ? <option value="">{placeholder}</option> : null}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
          {option.description ? ` — ${option.description}` : ""}
        </option>
      ))}
    </select>
  );
}

function ContentBlockEditor({
  block,
  onChange,
  onRemove,
}: {
  block: TourStepContent;
  onChange: (block: TourStepContent) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const title =
    block.type === "text"
      ? block.text.slice(0, 40)
      : block.type === "image"
        ? block.image.alt || "Image"
        : block.type === "video"
          ? "Video"
          : block.type === "code"
            ? `Code (${block.language ?? "text"})`
            : block.type === "callout"
              ? "Callout"
              : block.type === "checklist"
                ? `Checklist (${block.items.length})`
                : `Link: ${block.label}`;

  return (
    <div className="rounded-xl border border-border bg-background/60">
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex-1 truncate text-left text-sm text-foreground"
        >
          <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-primary">
            {block.type}
          </span>
          {title || "(empty)"}
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="text-xs text-muted transition-colors hover:text-red-300"
          aria-label={`Remove ${block.type} block`}
        >
          Remove
        </button>
      </div>
      {open ? (
        <div className="space-y-3 border-t border-border px-3 py-3">
          {block.type === "text" ? (
            <textarea
              value={block.text}
              onChange={(e) => onChange({ ...block, text: e.target.value })}
              rows={4}
              className={inputCls}
              aria-label="Text content"
            />
          ) : null}
          {block.type === "image" ? (
            <>
              <input
                value={block.image.url}
                onChange={(e) =>
                  onChange({
                    ...block,
                    image: { ...block.image, url: e.target.value },
                  })
                }
                placeholder="Image URL"
                className={inputCls}
                aria-label="Image URL"
              />
              <input
                value={block.image.alt}
                onChange={(e) =>
                  onChange({
                    ...block,
                    image: { ...block.image, alt: e.target.value },
                  })
                }
                placeholder="Alt text"
                className={inputCls}
                aria-label="Image alt text"
              />
              <input
                value={block.image.caption ?? ""}
                onChange={(e) =>
                  onChange({
                    ...block,
                    image: {
                      ...block.image,
                      caption: e.target.value || undefined,
                    },
                  })
                }
                placeholder="Caption (optional)"
                className={inputCls}
                aria-label="Image caption"
              />
            </>
          ) : null}
          {block.type === "video" ? (
            <>
              <input
                value={block.url}
                onChange={(e) => onChange({ ...block, url: e.target.value })}
                placeholder="Video URL (https)"
                className={inputCls}
                aria-label="Video URL"
              />
              <input
                value={block.caption ?? ""}
                onChange={(e) =>
                  onChange({ ...block, caption: e.target.value || undefined })
                }
                placeholder="Caption (optional)"
                className={inputCls}
                aria-label="Video caption"
              />
            </>
          ) : null}
          {block.type === "code" ? (
            <>
              <input
                value={block.language ?? ""}
                onChange={(e) =>
                  onChange({ ...block, language: e.target.value || undefined })
                }
                placeholder="Language (e.g. typescript)"
                className={inputCls}
                aria-label="Code language"
              />
              <textarea
                value={block.code}
                onChange={(e) => onChange({ ...block, code: e.target.value })}
                rows={6}
                className={`${inputCls} font-mono text-xs`}
                aria-label="Code"
              />
              <input
                value={block.caption ?? ""}
                onChange={(e) =>
                  onChange({ ...block, caption: e.target.value || undefined })
                }
                placeholder="Caption (optional)"
                className={inputCls}
                aria-label="Code caption"
              />
            </>
          ) : null}
          {block.type === "callout" ? (
            <>
              <select
                value={block.tone ?? "info"}
                onChange={(e) =>
                  onChange({
                    ...block,
                    tone: e.target.value as "info" | "success" | "warning" | "danger",
                  })
                }
                className={inputCls}
                aria-label="Callout tone"
              >
                <option value="info">Info</option>
                <option value="success">Success</option>
                <option value="warning">Warning</option>
                <option value="danger">Danger</option>
              </select>
              <textarea
                value={block.text}
                onChange={(e) => onChange({ ...block, text: e.target.value })}
                rows={3}
                className={inputCls}
                aria-label="Callout text"
              />
            </>
          ) : null}
          {block.type === "checklist" ? (
            <textarea
              value={block.items.join("\n")}
              onChange={(e) =>
                onChange({
                  ...block,
                  items: e.target.value
                    .split("\n")
                    .map((item) => item.trim())
                    .filter(Boolean),
                })
              }
              rows={4}
              placeholder="One item per line"
              className={inputCls}
              aria-label="Checklist items"
            />
          ) : null}
          {block.type === "link" ? (
            <>
              <input
                value={block.label}
                onChange={(e) => onChange({ ...block, label: e.target.value })}
                placeholder="Link label"
                className={inputCls}
                aria-label="Link label"
              />
              <input
                value={block.url}
                onChange={(e) => onChange({ ...block, url: e.target.value })}
                placeholder="https://…"
                className={inputCls}
                aria-label="Link URL"
              />
              <input
                value={block.description ?? ""}
                onChange={(e) =>
                  onChange({ ...block, description: e.target.value || undefined })
                }
                placeholder="Description (optional)"
                className={inputCls}
                aria-label="Link description"
              />
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function TourStepEditor({
  step,
  index,
  total,
  resources,
  onChange,
  onMove,
  onRemove,
}: {
  step: TourStep;
  index: number;
  total: number;
  resources: TourTargetResources;
  onChange: (step: TourStep) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(index === 0);
  const target = step.target;

  const docs = resources.documentation;
  const arch = resources.architecture;
  const pageSlug =
    target.type === "documentation-page" || target.type === "documentation-block"
      ? target.pageSlug
      : "";
  const diagramSlug =
    target.type === "architecture-diagram" ||
    target.type === "architecture-node" ||
    target.type === "architecture-flow"
      ? target.diagramSlug
      : "";

  const pages = useMemo(() => docPageOptions(docs), [docs]);
  const blocks = useMemo(
    () => docBlockOptions(docs, pageSlug),
    [docs, pageSlug],
  );
  const diagrams = useMemo(() => diagramOptions(arch), [arch]);
  const nodes = useMemo(
    () => nodeOptions(arch, diagramSlug),
    [arch, diagramSlug],
  );
  const flows = useMemo(
    () => flowOptions(arch, diagramSlug),
    [arch, diagramSlug],
  );
  const endpoints = useMemo(() => endpointOptions(docs), [docs]);
  const storyBlocks = useMemo(
    () => storyBlockOptions(resources.project),
    [resources.project],
  );

  function setTarget(next: TourTarget) {
    onChange({ ...step, target: next });
  }

  function setTargetType(type: TourTargetType) {
    setTarget(defaultTarget(type));
  }

  function addBlock(type: (typeof CONTENT_TYPES)[number]) {
    const base = { id: newBlockId() };
    let block: TourStepContent;
    switch (type) {
      case "text":
        block = { ...base, type, text: "" };
        break;
      case "image":
        block = { ...base, type, image: { url: "", alt: "" } };
        break;
      case "video":
        block = { ...base, type, url: "" };
        break;
      case "code":
        block = { ...base, type, code: "" };
        break;
      case "callout":
        block = { ...base, type, text: "", tone: "info" };
        break;
      case "checklist":
        block = { ...base, type, items: [] };
        break;
      case "link":
        block = { ...base, type, label: "", url: "" };
        break;
    }
    onChange({ ...step, content: [...step.content, block] });
  }

  return (
    <div className="rounded-2xl border border-border bg-surface/60">
      <div className="flex items-center gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border font-mono text-xs text-muted">
            {index + 1}
          </span>
          <span className="truncate text-sm font-medium text-foreground">
            {step.title || "Untitled step"}
          </span>
          {step.optional ? (
            <span className="shrink-0 rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
              Optional
            </span>
          ) : null}
          <span aria-hidden="true" className="text-muted">
            {open ? "▴" : "▾"}
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label="Move step up"
            className="rounded-lg border border-border px-2 py-1 text-xs text-muted transition-colors hover:text-foreground disabled:opacity-30"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label="Move step down"
            className="rounded-lg border border-border px-2 py-1 text-xs text-muted transition-colors hover:text-foreground disabled:opacity-30"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="rounded-lg border border-border px-2 py-1 text-xs text-muted transition-colors hover:border-red-400/50 hover:text-red-300"
          >
            Delete
          </button>
        </div>
      </div>

      {open ? (
        <div className="space-y-5 border-t border-border px-4 py-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor={`step-${step.id}-title`}>
                Title
              </label>
              <input
                id={`step-${step.id}-title`}
                value={step.title}
                onChange={(e) => onChange({ ...step, title: e.target.value })}
                className={inputCls}
                maxLength={200}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor={`step-${step.id}-duration`}>
                Est. minutes
              </label>
              <input
                id={`step-${step.id}-duration`}
                type="number"
                min={0}
                max={600}
                value={step.estimatedDurationMinutes ?? ""}
                onChange={(e) =>
                  onChange({
                    ...step,
                    estimatedDurationMinutes:
                      e.target.value === "" ? undefined : Number(e.target.value),
                  })
                }
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor={`step-${step.id}-desc`}>
              Description
            </label>
            <textarea
              id={`step-${step.id}-desc`}
              value={step.description ?? ""}
              onChange={(e) =>
                onChange({
                  ...step,
                  description: e.target.value || undefined,
                })
              }
              rows={2}
              className={inputCls}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <span className={labelCls}>Completion</span>
              <select
                value={step.completionMode}
                onChange={(e) =>
                  onChange({
                    ...step,
                    completionMode: e.target.value as TourCompletionMode,
                  })
                }
                className={inputCls}
                aria-label="Completion mode"
              >
                {COMPLETION_MODES.map((mode) => (
                  <option key={mode.value} value={mode.value}>
                    {mode.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className={labelCls}>Step visibility</span>
              <select
                value={step.visibility}
                onChange={(e) =>
                  onChange({
                    ...step,
                    visibility: e.target.value as DocVisibility,
                  })
                }
                className={inputCls}
                aria-label="Step visibility"
              >
                {VISIBILITIES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-end gap-2 pb-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={step.optional}
                onChange={(e) => onChange({ ...step, optional: e.target.checked })}
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              Optional step
            </label>
          </div>

          {/* Target picker */}
          <fieldset className="rounded-xl border border-border p-4">
            <legend className="px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
              Target resource
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className={labelCls}>Type</span>
                <select
                  value={target.type}
                  onChange={(e) => setTargetType(e.target.value as TourTargetType)}
                  className={inputCls}
                  aria-label="Target type"
                >
                  {TOUR_TARGET_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              {target.type === "story-section" ? (
                <div>
                  <span className={labelCls}>Section</span>
                  <Select
                    value={target.section}
                    onChange={(v) =>
                      setTarget({ type: "story-section", section: v as never })
                    }
                    options={STORY_SECTION_OPTIONS}
                    ariaLabel="Story section"
                  />
                </div>
              ) : null}
              {target.type === "story-block" ? (
                <div>
                  <span className={labelCls}>Block</span>
                  <Select
                    value={target.blockId}
                    onChange={(v) => setTarget({ type: "story-block", blockId: v })}
                    options={storyBlocks}
                    placeholder={storyBlocks.length ? "Select block…" : "No story blocks"}
                    ariaLabel="Story block"
                  />
                </div>
              ) : null}
              {(target.type === "documentation-page" ||
                target.type === "documentation-block") && (
                <div>
                  <span className={labelCls}>Page</span>
                  <Select
                    value={pageSlug}
                    onChange={(v) => {
                      if (target.type === "documentation-page") {
                        setTarget({ type: "documentation-page", pageSlug: v });
                      } else {
                        setTarget({
                          type: "documentation-block",
                          pageSlug: v,
                          blockId: "",
                        });
                      }
                    }}
                    options={pages}
                    placeholder={pages.length ? "Select page…" : "No doc pages"}
                    ariaLabel="Documentation page"
                  />
                </div>
              )}
              {target.type === "documentation-block" ? (
                <div>
                  <span className={labelCls}>Block</span>
                  <Select
                    value={target.blockId}
                    onChange={(v) =>
                      setTarget({
                        type: "documentation-block",
                        pageSlug: target.pageSlug,
                        blockId: v,
                      })
                    }
                    options={blocks}
                    placeholder={
                      blocks.length ? "Select block…" : "Select a page first"
                    }
                    ariaLabel="Documentation block"
                  />
                </div>
              ) : null}
              {(target.type === "architecture-diagram" ||
                target.type === "architecture-node" ||
                target.type === "architecture-flow") && (
                <div>
                  <span className={labelCls}>Diagram</span>
                  <Select
                    value={diagramSlug}
                    onChange={(v) => {
                      if (target.type === "architecture-diagram") {
                        setTarget({ type: "architecture-diagram", diagramSlug: v });
                      } else if (target.type === "architecture-node") {
                        setTarget({
                          type: "architecture-node",
                          diagramSlug: v,
                          nodeId: "",
                        });
                      } else {
                        setTarget({
                          type: "architecture-flow",
                          diagramSlug: v,
                          flowId: "",
                        });
                      }
                    }}
                    options={diagrams}
                    placeholder={
                      diagrams.length ? "Select diagram…" : "No diagrams"
                    }
                    ariaLabel="Architecture diagram"
                  />
                </div>
              )}
              {target.type === "architecture-node" ? (
                <div>
                  <span className={labelCls}>Node</span>
                  <Select
                    value={target.nodeId}
                    onChange={(v) =>
                      setTarget({
                        type: "architecture-node",
                        diagramSlug: target.diagramSlug,
                        nodeId: v,
                      })
                    }
                    options={nodes.options}
                    placeholder={
                      nodes.options.length
                        ? "Select node…"
                        : "Select a diagram first"
                    }
                    ariaLabel="Architecture node"
                  />
                  {nodes.diagram?.nodes.find((n) => n.id === target.nodeId)
                    ?.description ? (
                    <p className="mt-1 text-xs text-muted">
                      {
                        nodes.diagram.nodes.find((n) => n.id === target.nodeId)
                          ?.description
                      }
                    </p>
                  ) : null}
                </div>
              ) : null}
              {target.type === "architecture-flow" ? (
                <div>
                  <span className={labelCls}>Flow</span>
                  <Select
                    value={target.flowId}
                    onChange={(v) =>
                      setTarget({
                        type: "architecture-flow",
                        diagramSlug: target.diagramSlug,
                        flowId: v,
                      })
                    }
                    options={flows}
                    placeholder={
                      flows.length ? "Select flow…" : "Select a diagram first"
                    }
                    ariaLabel="Architecture flow"
                  />
                </div>
              ) : null}
              {target.type === "api-endpoint" ? (
                <div>
                  <span className={labelCls}>Endpoint</span>
                  <Select
                    value={target.endpointId}
                    onChange={(v) =>
                      setTarget({ type: "api-endpoint", endpointId: v })
                    }
                    options={endpoints}
                    placeholder={
                      endpoints.length ? "Select endpoint…" : "No API endpoints"
                    }
                    ariaLabel="API endpoint"
                  />
                </div>
              ) : null}
              {target.type === "external-link" ? (
                <div>
                  <span className={labelCls}>URL</span>
                  <input
                    value={target.url}
                    onChange={(e) =>
                      setTarget({ type: "external-link", url: e.target.value })
                    }
                    placeholder="https://…"
                    className={inputCls}
                    aria-label="External link URL"
                  />
                </div>
              ) : null}
              {target.type === "project-overview" ||
              target.type === "monitoring-status" ||
              target.type === "custom-content" ? (
                <p className="self-end text-xs text-muted">
                  {target.type === "project-overview"
                    ? "Links to the project overview."
                    : target.type === "monitoring-status"
                      ? "Shows the public status summary."
                      : "No external resource — content blocks only."}
                </p>
              ) : null}
            </div>
          </fieldset>

          {/* Content blocks */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className={labelCls}>Content blocks</span>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    addBlock(e.target.value as (typeof CONTENT_TYPES)[number]);
                  }
                }}
                className="rounded-lg border border-border bg-background px-2 py-1 text-xs text-muted outline-none focus:border-accent"
                aria-label="Add content block"
              >
                <option value="">+ Add block…</option>
                {CONTENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            {step.content.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted">
                No content blocks — the step will show only its target preview.
              </p>
            ) : (
              <div className="space-y-2">
                {step.content.map((block) => (
                  <ContentBlockEditor
                    key={block.id}
                    block={block}
                    onChange={(next) =>
                      onChange({
                        ...step,
                        content: step.content.map((b) =>
                          b.id === block.id ? next : b,
                        ),
                      })
                    }
                    onRemove={() =>
                      onChange({
                        ...step,
                        content: step.content.filter((b) => b.id !== block.id),
                      })
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
