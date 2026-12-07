"use client";

import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import type {
  ApiEndpoint,
  DocBlock,
  DocBlockType,
  DocTable,
} from "@/types/documentation";
import { DOC_BLOCK_TYPE_OPTIONS } from "@/types/documentation";
import type { CalloutTone } from "@/types/project";
import {
  CheckboxField,
  Field,
  IconButton,
  SelectInput,
  TextArea,
  TextInput,
} from "../editor/fields";
import { MediaGalleryEditor } from "../editor/media-gallery-editor";

const CALLOUT_TONES: CalloutTone[] = ["info", "success", "warning", "danger"];

export function emptyDocBlock(type: DocBlockType): DocBlock {
  const base = { id: crypto.randomUUID() };
  switch (type) {
    case "heading":
      return { ...base, type: "heading", text: "", level: 2 };
    case "paragraph":
      return { ...base, type: "paragraph", text: "" };
    case "code":
      return { ...base, type: "code", code: "", language: "" };
    case "image":
      return { ...base, type: "image", image: { url: "", alt: "" } };
    case "gallery":
      return { ...base, type: "gallery", images: [] };
    case "callout":
      return { ...base, type: "callout", text: "", tone: "info" };
    case "list":
      return { ...base, type: "list", ordered: false, items: [""] };
    case "table":
      return { ...base, type: "table", table: { headers: [""], rows: [[""]] } };
    case "quote":
      return { ...base, type: "quote", text: "" };
    case "link":
      return { ...base, type: "link", label: "", url: "" };
    case "divider":
      return { ...base, type: "divider" };
    case "endpoint-reference":
      return { ...base, type: "endpoint-reference", endpointId: "" };
    case "architecture-diagram":
      return { ...base, type: "architecture-diagram", diagramSlug: "" };
  }
}

function blockLabel(block: DocBlock): string {
  const option = DOC_BLOCK_TYPE_OPTIONS.find((entry) => entry.value === block.type);
  return option?.label ?? block.type;
}

function tableToText(table: DocTable): { headers: string; rows: string } {
  return {
    headers: table.headers.join(", "),
    rows: table.rows.map((row) => row.join(" | ")).join("\n"),
  };
}

function textToTable(headers: string, rows: string): DocTable {
  return {
    headers: headers
      .split(",")
      .map((cell) => cell.trim())
      .filter((cell) => cell.length > 0),
    rows: rows
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) =>
        line
          .split("|")
          .map((cell) => cell.trim()),
      ),
  };
}

function DocBlockFields({
  block,
  onChange,
  endpoints,
  diagrams = [],
  projectSlug,
}: {
  block: DocBlock;
  onChange: (next: DocBlock) => void;
  endpoints: ApiEndpoint[];
  diagrams?: { slug: string; title: string }[];
  projectSlug: string;
}) {
  const patch = (next: Partial<DocBlock>) => onChange({ ...block, ...next } as DocBlock);

  switch (block.type) {
    case "heading":
      return (
        <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          <Field label="Level">
            <SelectInput
              value={String(block.level ?? 2)}
              onChange={(event) =>
                patch({ level: Number(event.target.value) as 2 | 3 | 4 })
              }
              options={["2", "3", "4"]}
            />
          </Field>
          <Field label="Text">
            <TextInput
              value={block.text}
              onChange={(event) => patch({ text: event.target.value })}
              placeholder="Heading text"
            />
          </Field>
        </div>
      );
    case "paragraph":
      return (
        <Field label="Text">
          <TextArea
            value={block.text}
            onChange={(event) => patch({ text: event.target.value })}
            rows={5}
            placeholder="Paragraph text"
          />
        </Field>
      );
    case "code":
      return (
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Language">
              <TextInput
                value={block.language ?? ""}
                onChange={(event) => patch({ language: event.target.value })}
                placeholder="ts, bash, json…"
              />
            </Field>
            <Field label="Caption (optional)">
              <TextInput
                value={block.caption ?? ""}
                onChange={(event) => patch({ caption: event.target.value })}
              />
            </Field>
          </div>
          <Field label="Code">
            <TextArea
              value={block.code}
              onChange={(event) => patch({ code: event.target.value })}
              rows={8}
              className="font-mono text-xs"
              placeholder="Code snippet"
            />
          </Field>
        </div>
      );
    case "image": {
      const images = block.image.url ? [block.image] : [];
      return (
        <Field label="Image">
          <MediaGalleryEditor
            value={images}
            onChange={(next) =>
              patch({ image: next[0] ?? { url: "", alt: "" } })
            }
            projectSlug={projectSlug}
          />
        </Field>
      );
    }
    case "gallery":
      return (
        <Field label="Images">
          <MediaGalleryEditor
            value={block.images}
            onChange={(images) => patch({ images })}
            projectSlug={projectSlug}
          />
        </Field>
      );
    case "callout":
      return (
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
            <Field label="Tone">
              <SelectInput
                value={block.tone ?? "info"}
                onChange={(event) =>
                  patch({ tone: event.target.value as CalloutTone })
                }
                options={CALLOUT_TONES}
              />
            </Field>
          </div>
          <Field label="Text">
            <TextArea
              value={block.text}
              onChange={(event) => patch({ text: event.target.value })}
              rows={4}
            />
          </Field>
        </div>
      );
    case "list": {
      const text = block.items.join("\n");
      return (
        <div className="grid gap-3">
          <CheckboxField
            label="Ordered (numbered) list"
            checked={block.ordered === true}
            onChange={(event) => patch({ ordered: event.target.checked })}
          />
          <Field label="Items (one per line)">
            <TextArea
              value={text}
              onChange={(event) =>
                patch({
                  items: event.target.value
                    .split("\n")
                    .map((line) => line.trim())
                    .filter((line) => line.length > 0),
                })
              }
              rows={5}
            />
          </Field>
        </div>
      );
    }
    case "table": {
      const { headers, rows } = tableToText(block.table);
      return (
        <div className="grid gap-3">
          <Field label="Headers (comma-separated)">
            <TextInput
              value={headers}
              onChange={(event) =>
                patch({
                  table: textToTable(event.target.value, rows),
                })
              }
            />
          </Field>
          <Field label="Rows (one per line, cells separated by |)">
            <TextArea
              value={rows}
              onChange={(event) =>
                patch({
                  table: textToTable(headers, event.target.value),
                })
              }
              rows={5}
              className="font-mono text-xs"
            />
          </Field>
        </div>
      );
    }
    case "quote":
      return (
        <div className="grid gap-3">
          <Field label="Quote">
            <TextArea
              value={block.text}
              onChange={(event) => patch({ text: event.target.value })}
              rows={4}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Author (optional)">
              <TextInput
                value={block.author ?? ""}
                onChange={(event) => patch({ author: event.target.value })}
              />
            </Field>
            <Field label="Source (optional)">
              <TextInput
                value={block.source ?? ""}
                onChange={(event) => patch({ source: event.target.value })}
              />
            </Field>
          </div>
        </div>
      );
    case "link":
      return (
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Label">
              <TextInput
                value={block.label}
                onChange={(event) => patch({ label: event.target.value })}
              />
            </Field>
            <Field label="URL">
              <TextInput
                value={block.url}
                onChange={(event) => patch({ url: event.target.value })}
                placeholder="https://…"
                inputMode="url"
              />
            </Field>
          </div>
          <Field label="Description (optional)">
            <TextInput
              value={block.description ?? ""}
              onChange={(event) => patch({ description: event.target.value })}
            />
          </Field>
        </div>
      );
    case "endpoint-reference":
      return (
        <Field label="API endpoint">
          <select
            value={block.endpointId}
            onChange={(event) => patch({ endpointId: event.target.value })}
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent"
          >
            {endpoints.length === 0 ? <option value="">No endpoints configured</option> : null}
            {endpoints.map((endpoint) => (
              <option key={endpoint.id} value={endpoint.id}>
                {endpoint.method} {endpoint.path} — {endpoint.name}
              </option>
            ))}
          </select>
          {endpoints.length === 0 ? (
            <span className="text-xs text-muted/70">
              Configure API endpoints below first.
            </span>
          ) : null}
        </Field>
      );
    case "architecture-diagram":
      return (
        <Field label="Architecture diagram">
          <select
            value={block.diagramSlug}
            onChange={(event) => patch({ diagramSlug: event.target.value })}
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent"
          >
            <option value="">Select a diagram…</option>
            {diagrams.map((diagram) => (
              <option key={diagram.slug} value={diagram.slug}>
                {diagram.title} ({diagram.slug})
              </option>
            ))}
          </select>
          {diagrams.length === 0 ? (
            <span className="text-xs text-muted/70">
              No architecture diagrams configured yet — add them under the
              project&apos;s Architecture section.
            </span>
          ) : null}
        </Field>
      );
    case "divider":
      return <p className="text-sm text-muted">No settings for a divider.</p>;
    default:
      return null;
  }
}

export function DocBlockEditor({
  block,
  index,
  total,
  onChange,
  onRemove,
  onMove,
  endpoints,
  diagrams = [],
  projectSlug,
}: {
  block: DocBlock;
  index: number;
  total: number;
  onChange: (next: DocBlock) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
  endpoints: ApiEndpoint[];
  diagrams?: { slug: string; title: string }[];
  projectSlug: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-background/60 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="font-mono text-xs uppercase tracking-wider text-muted">
          {blockLabel(block)} · Block {index + 1}
        </span>
        <div className="flex items-center gap-1.5">
          <IconButton
            label="Move block up"
            onClick={() => onMove(-1)}
            disabled={index === 0}
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label="Move block down"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Remove block" onClick={onRemove} danger>
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>
      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
          <Field label="Type">
            <SelectInput
              value={block.type}
              onChange={(event) =>
                onChange(emptyDocBlock(event.target.value as DocBlockType))
              }
              options={DOC_BLOCK_TYPE_OPTIONS.map((option) => option.value)}
            />
          </Field>
          <Field label="Title (optional)">
            <TextInput
              value={block.title ?? ""}
              onChange={(event) => onChange({ ...block, title: event.target.value })}
              placeholder="Block title"
            />
          </Field>
        </div>
        <DocBlockFields
          block={block}
          onChange={onChange}
          endpoints={endpoints}
          diagrams={diagrams}
          projectSlug={projectSlug}
        />
      </div>
    </div>
  );
}
