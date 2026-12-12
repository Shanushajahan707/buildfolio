"use client";

import { useState } from "react";
import type { TourStepContent } from "@/types/tour";
import type { ProjectGalleryItem } from "@/types/project";
import { inputCls, labelCls, newItemId } from "./ResourcePicker";

const CONTENT_TYPES = [
  "text",
  "image",
  "video",
  "code",
  "callout",
  "checklist",
  "link",
] as const;

type ContentType = (typeof CONTENT_TYPES)[number];

function defaultBlock(type: ContentType): TourStepContent {
  const base = { id: newItemId("block") };
  switch (type) {
    case "text":
      return { ...base, type, text: "" };
    case "image":
      return { ...base, type, image: { url: "", alt: "" } };
    case "video":
      return { ...base, type, url: "" };
    case "code":
      return { ...base, type, code: "" };
    case "callout":
      return { ...base, type, text: "", tone: "info" };
    case "checklist":
      return { ...base, type, items: [] };
    case "link":
      return { ...base, type, label: "", url: "" };
  }
}

function blockTitle(block: TourStepContent): string {
  switch (block.type) {
    case "text":
      return block.text.slice(0, 48) || "Text";
    case "image":
      return block.image.alt || "Image";
    case "video":
      return "Video";
    case "code":
      return `Code (${block.language ?? "text"})`;
    case "callout":
      return "Callout";
    case "checklist":
      return `Checklist (${block.items.length})`;
    case "link":
      return `Link: ${block.label || block.url}`;
  }
}

function GalleryItemEditor({
  image,
  onChange,
}: {
  image: ProjectGalleryItem;
  onChange: (image: ProjectGalleryItem) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <input
        value={image.url}
        onChange={(event) => onChange({ ...image, url: event.target.value })}
        className={inputCls}
        placeholder="Image URL"
        aria-label="Image URL"
      />
      <input
        value={image.alt}
        onChange={(event) => onChange({ ...image, alt: event.target.value })}
        className={inputCls}
        placeholder="Alt text"
        aria-label="Image alt text"
      />
      <input
        value={image.caption ?? ""}
        onChange={(event) =>
          onChange({ ...image, caption: event.target.value || undefined })
        }
        className={inputCls}
        placeholder="Caption (optional)"
        aria-label="Image caption"
      />
    </div>
  );
}

function BlockEditor({
  block,
  onChange,
  onRemove,
}: {
  block: TourStepContent;
  onChange: (block: TourStepContent) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-border bg-background/60">
      <div className="flex items-center gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex-1 truncate text-left text-sm text-foreground"
        >
          <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-primary">
            {block.type}
          </span>
          {blockTitle(block)}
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
            <GalleryItemEditor
              image={block.image}
              onChange={(image) => onChange({ ...block, image })}
            />
          ) : null}
          {block.type === "video" ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={block.url}
                onChange={(e) => onChange({ ...block, url: e.target.value })}
                className={inputCls}
                placeholder="Video URL"
                aria-label="Video URL"
              />
              <input
                value={block.caption ?? ""}
                onChange={(e) =>
                  onChange({
                    ...block,
                    caption: e.target.value || undefined,
                  })
                }
                className={inputCls}
                placeholder="Caption (optional)"
                aria-label="Video caption"
              />
            </div>
          ) : null}
          {block.type === "code" ? (
            <div className="space-y-2">
              <input
                value={block.language ?? ""}
                onChange={(e) =>
                  onChange({
                    ...block,
                    language: e.target.value || undefined,
                  })
                }
                className={inputCls}
                placeholder="Language (e.g. typescript)"
                aria-label="Code language"
              />
              <textarea
                value={block.code}
                onChange={(e) => onChange({ ...block, code: e.target.value })}
                rows={5}
                className={`${inputCls} font-mono`}
                aria-label="Code content"
              />
            </div>
          ) : null}
          {block.type === "callout" ? (
            <div className="space-y-2">
              <textarea
                value={block.text}
                onChange={(e) => onChange({ ...block, text: e.target.value })}
                rows={3}
                className={inputCls}
                aria-label="Callout text"
              />
              <select
                value={block.tone ?? "info"}
                onChange={(e) =>
                  onChange({
                    ...block,
                    tone: e.target.value as
                      | "info"
                      | "success"
                      | "warning"
                      | "danger",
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
            </div>
          ) : null}
          {block.type === "checklist" ? (
            <textarea
              value={block.items.join("\n")}
              onChange={(e) =>
                onChange({
                  ...block,
                  items: e.target.value
                    .split("\n")
                    .map((line) => line.trim())
                    .filter((line) => line.length > 0),
                })
              }
              rows={4}
              className={inputCls}
              placeholder="One item per line"
              aria-label="Checklist items"
            />
          ) : null}
          {block.type === "link" ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={block.label}
                onChange={(e) => onChange({ ...block, label: e.target.value })}
                className={inputCls}
                placeholder="Label"
                aria-label="Link label"
              />
              <input
                value={block.url}
                onChange={(e) => onChange({ ...block, url: e.target.value })}
                className={inputCls}
                placeholder="URL"
                aria-label="Link URL"
              />
              <input
                value={block.description ?? ""}
                onChange={(e) =>
                  onChange({
                    ...block,
                    description: e.target.value || undefined,
                  })
                }
                className={inputCls}
                placeholder="Description (optional)"
                aria-label="Link description"
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function ContentBlocksEditor({
  content,
  onChange,
}: {
  content: TourStepContent[];
  onChange: (content: TourStepContent[]) => void;
}) {
  return (
    <div className="space-y-2">
      <p className={labelCls}>Content blocks</p>
      {content.map((block) => (
        <BlockEditor
          key={block.id}
          block={block}
          onChange={(next) =>
            onChange(content.map((b) => (b.id === block.id ? next : b)))
          }
          onRemove={() => onChange(content.filter((b) => b.id !== block.id))}
        />
      ))}
      <div className="flex flex-wrap gap-1.5">
        {CONTENT_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => onChange([...content, defaultBlock(type)])}
            className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            + {type}
          </button>
        ))}
      </div>
    </div>
  );
}
