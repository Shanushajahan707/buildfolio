"use client";

import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import type { ProjectLink, ProjectTechnology } from "@/types/project";
import type { AdminProjectSection } from "@/types/admin";
import {
  ADMIN_LINK_KINDS,
  ADMIN_TECHNOLOGY_CATEGORIES,
} from "@/types/admin";
import { Field, IconButton, SelectInput, TextInput } from "./fields";

export function TechnologiesEditor({
  value,
  onChange,
}: {
  value: ProjectTechnology[];
  onChange: (next: ProjectTechnology[]) => void;
}) {
  const update = (index: number, patch: Partial<ProjectTechnology>) => {
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  return (
    <div className="flex flex-col gap-2">
      {value.map((tech, index) => (
        <div key={index} className="flex items-center gap-2">
          <div className="flex-1">
            <TextInput
              value={tech.name}
              onChange={(event) => update(index, { name: event.target.value })}
              placeholder="Technology name"
              aria-label={`Technology ${index + 1} name`}
            />
          </div>
          <div className="w-36">
            <SelectInput
              value={tech.category}
              onChange={(event) =>
                update(index, { category: event.target.value as ProjectTechnology["category"] })
              }
              options={ADMIN_TECHNOLOGY_CATEGORIES}
              aria-label={`Technology ${index + 1} category`}
            />
          </div>
          <IconButton
            label="Remove technology"
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...value, { name: "", category: "frontend" }])}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <Plus className="h-3.5 w-3.5" /> Add technology
      </button>
    </div>
  );
}

export function LinksEditor({
  value,
  onChange,
}: {
  value: ProjectLink[];
  onChange: (next: ProjectLink[]) => void;
}) {
  const update = (index: number, patch: Partial<ProjectLink>) => {
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  return (
    <div className="flex flex-col gap-2">
      {value.map((link, index) => (
        <div key={index} className="flex items-center gap-2">
          <div className="w-28">
            <SelectInput
              value={link.kind}
              onChange={(event) =>
                update(index, { kind: event.target.value as ProjectLink["kind"] })
              }
              options={ADMIN_LINK_KINDS}
              aria-label={`Link ${index + 1} kind`}
            />
          </div>
          <div className="w-36">
            <TextInput
              value={link.label}
              onChange={(event) => update(index, { label: event.target.value })}
              placeholder="Label"
              aria-label={`Link ${index + 1} label`}
            />
          </div>
          <div className="flex-1">
            <TextInput
              value={link.url}
              onChange={(event) => update(index, { url: event.target.value })}
              placeholder="https://…"
              inputMode="url"
              aria-label={`Link ${index + 1} url`}
            />
          </div>
          <IconButton
            label="Remove link"
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...value, { label: "", url: "", kind: "other" }])}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <Plus className="h-3.5 w-3.5" /> Add link
      </button>
    </div>
  );
}

export function ImagesEditor({
  value,
  onChange,
}: {
  value: NonNullable<AdminProjectSection["images"]>;
  onChange: (next: NonNullable<AdminProjectSection["images"]>) => void;
}) {
  const update = (index: number, patch: Partial<(typeof value)[number]>) => {
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  return (
    <div className="flex flex-col gap-2">
      {value.map((image, index) => (
        <div key={index} className="flex items-center gap-2">
          <div className="flex-1">
            <TextInput
              value={image.url}
              onChange={(event) => update(index, { url: event.target.value })}
              placeholder="Image URL"
              inputMode="url"
              aria-label={`Image ${index + 1} url`}
            />
          </div>
          <div className="w-36">
            <TextInput
              value={image.alt}
              onChange={(event) => update(index, { alt: event.target.value })}
              placeholder="Alt text"
              aria-label={`Image ${index + 1} alt text`}
            />
          </div>
          <div className="w-36">
            <TextInput
              value={image.caption ?? ""}
              onChange={(event) => update(index, { caption: event.target.value })}
              placeholder="Caption"
              aria-label={`Image ${index + 1} caption`}
            />
          </div>
          <IconButton
            label="Remove image"
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...value, { url: "", alt: "" }])}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <Plus className="h-3.5 w-3.5" /> Add image
      </button>
    </div>
  );
}

export function SectionCard({
  index,
  section,
  onChange,
  onRemove,
  onMove,
}: {
  index: number;
  section: AdminProjectSection;
  onChange: (next: AdminProjectSection) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  const patch = (next: Partial<AdminProjectSection>) => onChange({ ...section, ...next });

  return (
    <div className="rounded-xl border border-border bg-background/60 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="font-mono text-xs uppercase tracking-wider text-muted">
          Section {index + 1}
        </span>
        <div className="flex items-center gap-1.5">
          <IconButton
            label="Move section up"
            onClick={() => onMove(-1)}
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label="Move section down"
            onClick={() => onMove(1)}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Remove section" onClick={onRemove} danger>
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Type">
          <SelectInput
            value={section.type}
            onChange={(event) =>
              patch({ type: event.target.value as AdminProjectSection["type"] })
            }
            options={[
              "rich-text",
              "gallery",
              "links",
              "quote",
              "custom",
            ]}
            aria-label={`Section ${index + 1} type`}
          />
        </Field>
        <Field label="Title (optional)">
          <TextInput
            value={section.title ?? ""}
            onChange={(event) => patch({ title: event.target.value })}
            placeholder="Section title"
            aria-label={`Section ${index + 1} title`}
          />
        </Field>
      </div>
      {section.type !== "links" ? (
        <div className="mt-3">
          <Field label={section.type === "gallery" ? "Caption / note (optional)" : "Body"}>
            <TextInput
              value={section.body ?? ""}
              onChange={(event) => patch({ body: event.target.value })}
              placeholder={
                section.type === "gallery"
                  ? "Optional caption for the gallery"
                  : section.type === "quote"
                    ? "The quote text"
                    : "Section content"
              }
              aria-label={`Section ${index + 1} body`}
            />
          </Field>
        </div>
      ) : null}
      {section.type === "gallery" ? (
        <div className="mt-3">
          <Field label="Images">
            <ImagesEditor
              value={section.images ?? []}
              onChange={(images) => patch({ images })}
            />
          </Field>
        </div>
      ) : null}
      {section.type === "links" ? (
        <div className="mt-3">
          <Field label="Links">
            <LinksEditor
              value={section.links ?? []}
              onChange={(links) => patch({ links })}
            />
          </Field>
        </div>
      ) : null}
    </div>
  );
}

export function SectionsEditor({
  value,
  onChange,
}: {
  value: AdminProjectSection[];
  onChange: (next: AdminProjectSection[]) => void;
}) {
  const addSection = () => {
    onChange([
      ...value,
      { id: crypto.randomUUID(), type: "rich-text", title: "", body: "" },
    ]);
  };

  return (
    <div className="flex flex-col gap-3">
      {value.map((section, index) => (
        <SectionCard
          key={section.id}
          index={index}
          section={section}
          onChange={(next) => onChange(value.map((item, i) => (i === index ? next : item)))}
          onRemove={() => onChange(value.filter((_, i) => i !== index))}
          onMove={(direction) => {
            const target = index + direction;
            if (target < 0 || target >= value.length) return;
            const next = [...value];
            [next[index], next[target]] = [next[target], next[index]];
            onChange(next);
          }}
        />
      ))}
      <button
        type="button"
        onClick={addSection}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <Plus className="h-3.5 w-3.5" /> Add section
      </button>
    </div>
  );
}
