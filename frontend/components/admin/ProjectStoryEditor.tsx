"use client";

import { forwardRef, useCallback, useImperativeHandle, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import type {
  AdminProject,
  AdminProjectPatch,
} from "@/types/admin";
import type {
  CalloutTone,
  MilestoneCategory,
  MilestoneStatus,
  ProjectGalleryItem,
  ProjectLink,
  ProjectMetric,
  ProjectMilestone,
  ProjectStory,
  ProjectTechnology,
  ProjectVersion,
  StoryArchitectureItem,
  StoryBlock,
  StoryBlockType,
  StoryComparisonColumn,
  StorySectionKey,
  StoryTimelineItem,
} from "@/types/project";
import { ApiError, updateProject } from "@/lib/admin/client";
import { Field, IconButton, SelectInput, TextArea, TextInput } from "./editor/fields";
import { MediaGalleryEditor } from "./editor/media-gallery-editor";
import { LinksEditor, TechnologiesEditor } from "./editor/list-editors";
import { useToast } from "./toast";

const SECTION_KEYS: StorySectionKey[] = [
  "journey",
  "timeline",
  "architecture",
  "blocks",
  "metrics",
  "versions",
];

const SECTION_LABELS: Record<StorySectionKey, string> = {
  journey: "Development journey",
  timeline: "Development timeline",
  architecture: "Technical architecture",
  blocks: "Content blocks",
  metrics: "Statistics",
  versions: "Version history",
};

const BLOCK_TYPES: { value: StoryBlockType; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "heading", label: "Heading" },
  { value: "image", label: "Image" },
  { value: "gallery", label: "Image gallery" },
  { value: "video", label: "Video" },
  { value: "code", label: "Code snippet" },
  { value: "quote", label: "Quote" },
  { value: "callout", label: "Callout" },
  { value: "timeline", label: "Timeline" },
  { value: "architecture", label: "Architecture diagram" },
  { value: "feature", label: "Feature showcase" },
  { value: "comparison", label: "Comparison" },
  { value: "link", label: "External link" },
];

const MILESTONE_CATEGORIES: MilestoneCategory[] = [
  "idea",
  "research",
  "design",
  "backend",
  "frontend",
  "testing",
  "deployment",
  "update",
  "other",
];

const MILESTONE_STATUSES: MilestoneStatus[] = ["completed", "in-progress", "planned"];

const CALLOUT_TONES: CalloutTone[] = ["info", "success", "warning", "danger"];

const JOURNEY_FIELDS: { key: keyof NonNullable<ProjectStory["journey"]>; label: string }[] = [
  { key: "inspiration", label: "What inspired this project?" },
  { key: "problem", label: "What problem does it solve?" },
  { key: "technologyChoice", label: "Why did I choose this technology?" },
  { key: "approach", label: "How did I approach development?" },
  { key: "challenges", label: "What were the biggest challenges?" },
  { key: "solutions", label: "How did I solve those challenges?" },
  { key: "learnings", label: "What did I learn?" },
  { key: "improvements", label: "What would I improve next time?" },
];

const ARCHITECTURE_FIELDS: {
  key: keyof Omit<NonNullable<ProjectStory["architecture"]>, "diagrams">;
  label: string;
}[] = [
  { key: "overview", label: "Architecture overview" },
  { key: "frontend", label: "Frontend architecture" },
  { key: "backend", label: "Backend architecture" },
  { key: "database", label: "Database design" },
  { key: "authentication", label: "Authentication flow" },
  { key: "apiCommunication", label: "API communication" },
  { key: "integrations", label: "Third-party integrations" },
  { key: "deployment", label: "Deployment architecture" },
];

function emptyStory(): ProjectStory {
  return {
    sectionOrder: [...SECTION_KEYS],
    hiddenSections: [],
    timeline: [],
    architecture: {},
    journey: {},
    metrics: [],
    versions: [],
    blocks: [],
  };
}

function listToLines(list: string[] | undefined): string {
  return (list ?? []).join("\n");
}

function textToList(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function cleanMediaList(images: ProjectGalleryItem[] | undefined): ProjectGalleryItem[] | undefined {
  if (!images) return undefined;
  const cleaned = images
    .filter((image) => image.url.trim())
    .map((image) => ({
      url: image.url.trim(),
      alt: image.alt.trim(),
      ...(image.caption?.trim() ? { caption: image.caption.trim() } : {}),
      ...(image.publicId ? { publicId: image.publicId } : {}),
    }));
  return cleaned.length > 0 ? cleaned : undefined;
}

function cleanLinks(links: ProjectLink[] | undefined): ProjectLink[] | undefined {
  if (!links) return undefined;
  const cleaned = links
    .filter((link) => link.url.trim())
    .map((link) => ({
      label: link.label.trim() || link.url.trim(),
      url: link.url.trim(),
      kind: link.kind,
    }));
  return cleaned.length > 0 ? cleaned : undefined;
}

function cleanTechnologies(
  technologies: ProjectTechnology[] | undefined,
): ProjectTechnology[] | undefined {
  if (!technologies) return undefined;
  const cleaned = technologies
    .filter((tech) => tech.name.trim())
    .map((tech) => ({ name: tech.name.trim(), category: tech.category }));
  return cleaned.length > 0 ? cleaned : undefined;
}

function cleanGalleryItem(image: ProjectGalleryItem | undefined): ProjectGalleryItem | undefined {
  if (!image?.url.trim()) return undefined;
  return {
    url: image.url.trim(),
    alt: image.alt.trim(),
    ...(image.caption?.trim() ? { caption: image.caption.trim() } : {}),
    ...(image.publicId ? { publicId: image.publicId } : {}),
  };
}

function cleanTimeline(items: StoryTimelineItem[] | undefined): StoryTimelineItem[] | undefined {
  if (!items) return undefined;
  const cleaned = items
    .filter((item) => item.title.trim())
    .map((item) => ({
      ...(item.id ? { id: item.id } : {}),
      title: item.title.trim(),
      ...(item.description?.trim() ? { description: item.description } : {}),
      ...(item.date ? { date: item.date } : {}),
    }));
  return cleaned.length > 0 ? cleaned : undefined;
}

function cleanArchitectureItems(
  items: StoryArchitectureItem[] | undefined,
): StoryArchitectureItem[] | undefined {
  if (!items) return undefined;
  const cleaned = items
    .filter((item) => item.label.trim())
    .map((item) => ({
      ...(item.id ? { id: item.id } : {}),
      label: item.label.trim(),
      ...(item.description?.trim() ? { description: item.description } : {}),
    }));
  return cleaned.length > 0 ? cleaned : undefined;
}

function cleanComparisonColumns(
  columns: StoryComparisonColumn[] | undefined,
): StoryComparisonColumn[] | undefined {
  if (!columns) return undefined;
  const cleaned = columns
    .filter((column) => column.title.trim() && column.items.length > 0)
    .map((column) => ({
      title: column.title.trim(),
      items: column.items.map((item) => item.trim()).filter((item) => item.length > 0),
    }))
    .filter((column) => column.items.length > 0);
  return cleaned.length >= 2 ? cleaned : undefined;
}

function cleanBlock(block: StoryBlock): StoryBlock | null {
  const base = {
    id: block.id,
    type: block.type,
    ...(block.title?.trim() ? { title: block.title.trim() } : {}),
  };
  switch (block.type) {
    case "text":
      return block.text.trim() ? { ...base, type: "text", text: block.text } : null;
    case "heading":
      return block.text.trim()
        ? { ...base, type: "heading", text: block.text.trim(), ...(block.level ? { level: block.level } : {}) }
        : null;
    case "image": {
      const image = cleanGalleryItem(block.image);
      return image ? { ...base, type: "image", image } : null;
    }
    case "gallery": {
      const images = cleanMediaList(block.images);
      return images ? { ...base, type: "gallery", images } : null;
    }
    case "video":
      return block.url.trim()
        ? {
            ...base,
            type: "video",
            url: block.url.trim(),
            ...(block.caption?.trim() ? { caption: block.caption.trim() } : {}),
          }
        : null;
    case "code":
      return block.code.trim()
        ? {
            ...base,
            type: "code",
            code: block.code,
            ...(block.language?.trim() ? { language: block.language.trim() } : {}),
            ...(block.caption?.trim() ? { caption: block.caption.trim() } : {}),
          }
        : null;
    case "quote":
      return block.text.trim()
        ? {
            ...base,
            type: "quote",
            text: block.text,
            ...(block.author?.trim() ? { author: block.author.trim() } : {}),
            ...(block.source?.trim() ? { source: block.source.trim() } : {}),
          }
        : null;
    case "callout":
      return block.text.trim()
        ? {
            ...base,
            type: "callout",
            text: block.text,
            ...(block.tone ? { tone: block.tone } : {}),
          }
        : null;
    case "timeline": {
      const items = cleanTimeline(block.items);
      return items ? { ...base, type: "timeline", items } : null;
    }
    case "architecture": {
      const overview = block.overview?.trim();
      const items = cleanArchitectureItems(block.items);
      const diagrams = cleanMediaList(block.diagrams);
      if (!overview && !items && !diagrams) return null;
      return {
        ...base,
        type: "architecture",
        ...(overview ? { overview: block.overview } : {}),
        ...(items ? { items } : {}),
        ...(diagrams ? { diagrams } : {}),
      };
    }
    case "feature":
      return block.heading.trim()
        ? {
            ...base,
            type: "feature",
            heading: block.heading.trim(),
            ...(block.description?.trim() ? { description: block.description } : {}),
            ...(cleanGalleryItem(block.media) ? { media: cleanGalleryItem(block.media) } : {}),
          }
        : null;
    case "comparison": {
      const columns = cleanComparisonColumns(block.columns);
      return columns ? { ...base, type: "comparison", columns } : null;
    }
    case "link":
      return block.label.trim() && block.url.trim()
        ? {
            ...base,
            type: "link",
            label: block.label.trim(),
            url: block.url.trim(),
            ...(block.description?.trim() ? { description: block.description.trim() } : {}),
          }
        : null;
    default:
      return null;
  }
}

function cleanStory(story: ProjectStory): ProjectStory | null {
  const result: ProjectStory = {};

  const order = (story.sectionOrder ?? []).filter((key) => SECTION_KEYS.includes(key));
  if (order.length > 0) result.sectionOrder = order;
  const hidden = (story.hiddenSections ?? []).filter((key) => SECTION_KEYS.includes(key));
  if (hidden.length > 0) result.hiddenSections = hidden;

  const timeline = (story.timeline ?? [])
    .filter((milestone) => milestone.title.trim())
    .map((milestone) => ({
      id: milestone.id || crypto.randomUUID(),
      title: milestone.title.trim(),
      ...(milestone.description?.trim() ? { description: milestone.description } : {}),
      ...(milestone.date ? { date: milestone.date } : {}),
      category: milestone.category,
      status: milestone.status,
      ...(cleanTechnologies(milestone.technologies)
        ? { technologies: cleanTechnologies(milestone.technologies) }
        : {}),
      ...(cleanMediaList(milestone.images) ? { images: cleanMediaList(milestone.images) } : {}),
      ...(cleanLinks(milestone.links) ? { links: cleanLinks(milestone.links) } : {}),
    }));
  if (timeline.length > 0) result.timeline = timeline;

  const architecture = story.architecture;
  if (architecture) {
    const cleaned: NonNullable<ProjectStory["architecture"]> = {};
    for (const { key } of ARCHITECTURE_FIELDS) {
      const value = architecture[key];
      if (value?.trim()) cleaned[key] = value;
    }
    const diagrams = cleanMediaList(architecture.diagrams);
    if (diagrams) cleaned.diagrams = diagrams;
    if (Object.keys(cleaned).length > 0) result.architecture = cleaned;
  }

  const journey = story.journey;
  if (journey) {
    const cleaned: NonNullable<ProjectStory["journey"]> = {};
    for (const { key } of JOURNEY_FIELDS) {
      const value = journey[key];
      if (value?.trim()) cleaned[key] = value;
    }
    if (Object.keys(cleaned).length > 0) result.journey = cleaned;
  }

  const metrics = (story.metrics ?? [])
    .filter((metric) => metric.label.trim() && metric.value.trim())
    .map((metric) => ({
      id: metric.id || crypto.randomUUID(),
      label: metric.label.trim(),
      value: metric.value.trim(),
      ...(metric.description?.trim() ? { description: metric.description.trim() } : {}),
    }));
  if (metrics.length > 0) result.metrics = metrics;

  const cleanList = (list: string[] | undefined): string[] | undefined => {
    if (!list) return undefined;
    const cleaned = list.map((item) => item.trim()).filter((item) => item.length > 0);
    return cleaned.length > 0 ? cleaned : undefined;
  };

  const versions = (story.versions ?? [])
    .filter((version) => version.version.trim() && version.title.trim())
    .map((version) => ({
      id: version.id || crypto.randomUUID(),
      version: version.version.trim(),
      title: version.title.trim(),
      ...(version.description?.trim() ? { description: version.description } : {}),
      ...(version.releaseDate ? { releaseDate: version.releaseDate } : {}),
      ...(cleanList(version.features) ? { features: cleanList(version.features) } : {}),
      ...(cleanList(version.improvements)
        ? { improvements: cleanList(version.improvements) }
        : {}),
      ...(cleanList(version.bugFixes) ? { bugFixes: cleanList(version.bugFixes) } : {}),
      ...(cleanMediaList(version.media) ? { media: cleanMediaList(version.media) } : {}),
    }));
  if (versions.length > 0) result.versions = versions;

  const blocks = (story.blocks ?? [])
    .map(cleanBlock)
    .filter((block): block is StoryBlock => block !== null);
  if (blocks.length > 0) result.blocks = blocks;

  return Object.keys(result).length > 0 ? result : null;
}

function CollapsibleItem({
  index,
  listLength,
  label,
  summary,
  defaultOpen = false,
  onMove,
  onRemove,
  children,
}: {
  index: number;
  listLength: number;
  label: string;
  summary: string;
  defaultOpen?: boolean;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-border bg-background/60">
      <div className="flex items-center gap-2 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="shrink-0 font-mono text-xs uppercase tracking-wider text-muted">
            {label}
          </span>
          <span className="truncate text-sm text-foreground">{summary}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          <MoveButtons index={index} length={listLength} onMove={onMove} />
          <RemoveButton onClick={onRemove} />
        </div>
      </div>
      {open ? <div className="border-t border-border p-4">{children}</div> : null}
    </div>
  );
}

function milestoneSummary(milestone: ProjectMilestone): string {
  const parts = [
    milestone.title.trim() || "Untitled",
    milestone.category,
    milestone.status,
  ];
  if (milestone.date) parts.push(milestone.date);
  return parts.join(" · ");
}

function metricSummary(metric: ProjectMetric): string {
  if (!metric.label.trim() && !metric.value.trim()) return "Empty metric";
  return `${metric.label.trim() || "Metric"} = ${metric.value.trim() || "—"}`;
}

function versionSummary(version: ProjectVersion): string {
  const title = version.title.trim() || "Untitled release";
  const ver = version.version.trim() ? `v${version.version.trim()}` : "";
  return [ver, title, version.releaseDate ?? ""].filter(Boolean).join(" · ");
}

function blockSummary(block: StoryBlock): string {
  const label = BLOCK_TYPES.find((type) => type.value === block.type)?.label ?? block.type;
  const detail =
    ("title" in block && block.title?.trim()) ||
    ("heading" in block && block.heading?.trim()) ||
    ("label" in block && block.label?.trim()) ||
    ("text" in block && block.text.trim().slice(0, 60)) ||
    ("url" in block && block.url.trim()) ||
    "";
  return detail ? `${label} — ${detail}` : label;
}

function isBlockEmpty(block: StoryBlock): boolean {
  switch (block.type) {
    case "text":
    case "heading":
    case "quote":
    case "callout":
      return !block.text.trim();
    case "code":
      return !block.code.trim();
    case "image":
      return !block.image.url.trim();
    case "gallery":
      return block.images.length === 0;
    case "video":
    case "link":
      return !block.url.trim();
    case "timeline":
      return block.items.length === 0;
    case "architecture":
      return !block.overview?.trim() && (block.items?.length ?? 0) === 0;
    case "feature":
      return !block.heading.trim();
    case "comparison":
      return block.columns.every((column) => column.items.length === 0);
    default:
      return false;
  }
}

function Card({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <h3 className="font-display text-xl text-foreground">{title}</h3>
      {hint ? <p className="mt-1 text-sm text-muted">{hint}</p> : null}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </section>
  );
}

function MoveButtons({
  index,
  length,
  onMove,
}: {
  index: number;
  length: number;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <IconButton label="Move up" onClick={() => onMove(-1)} disabled={index === 0}>
        <ChevronUp className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Move down"
        onClick={() => onMove(1)}
        disabled={index === length - 1}
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </IconButton>
    </div>
  );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <IconButton label="Remove" onClick={onClick} danger>
      <Trash2 className="h-3.5 w-3.5" />
    </IconButton>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
    >
      <Plus className="h-3.5 w-3.5" /> {label}
    </button>
  );
}

function SingleImageField({
  image,
  onChange,
  projectSlug,
  onBusyChange,
  label,
}: {
  image: ProjectGalleryItem | undefined;
  onChange: (image: ProjectGalleryItem | undefined) => void;
  projectSlug: string;
  onBusyChange: (busy: boolean) => void;
  label: string;
}) {
  const value = image ? [image] : [];
  return (
    <Field label={label}>
      <MediaGalleryEditor
        value={value}
        onChange={(next) => onChange(next[0])}
        projectSlug={projectSlug}
        onBusyChange={onBusyChange}
      />
    </Field>
  );
}

export interface ProjectStoryEditorHandle {
  save: () => Promise<boolean>;
}

export const ProjectStoryEditor = forwardRef<
  ProjectStoryEditorHandle,
  { project: AdminProject }
>(function ProjectStoryEditor({ project }, ref) {
  const toast = useToast();
  const [story, setStory] = useState<ProjectStory>(() => project.story ?? emptyStory());
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [mediaBusy, setMediaBusy] = useState(false);

  const patch = (next: Partial<ProjectStory>) => {
    setStory((current) => ({ ...current, ...next }));
    setSavedAt(null);
  };

  const move = <T,>(list: T[], index: number, direction: -1 | 1): T[] => {
    const target = index + direction;
    if (target < 0 || target >= list.length) return list;
    const next = [...list];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  };

  const toggleSection = (key: StorySectionKey) => {
    const hidden = new Set(story.hiddenSections ?? []);
    if (hidden.has(key)) {
      hidden.delete(key);
    } else {
      hidden.add(key);
    }
    patch({ hiddenSections: [...hidden] });
  };

  const moveSection = (key: StorySectionKey, direction: -1 | 1) => {
    const order = [...(story.sectionOrder ?? SECTION_KEYS)];
    const index = order.indexOf(key);
    patch({ sectionOrder: move(order, index, direction) });
  };

  const performSave = useCallback(async (): Promise<boolean> => {
    setError(null);
    setPending(true);
    try {
      const cleaned = cleanStory(story);
      const payload: AdminProjectPatch = { story: cleaned };
      await updateProject(project.slug, payload);
      toast.success("Story saved");
      setSavedAt(new Date().toLocaleTimeString());
      return true;
    } catch (err) {
      const message =
        err instanceof ApiError
          ? (() => {
              const details = err.details as
                | { issues?: { path: string | (string | number)[]; message: string }[] }
                | undefined;
              const issueText = details?.issues
                ?.slice(0, 3)
                .map(
                  (issue) =>
                    `${Array.isArray(issue.path) ? issue.path.join(".") : issue.path}: ${issue.message}`,
                )
                .join("; ");
              return issueText ? `${err.message} (${issueText})` : err.message;
            })()
          : "Failed to save the story.";
      setError(message);
      toast.error(message);
      return false;
    } finally {
      setPending(false);
    }
  }, [story, project.slug, toast]);

  useImperativeHandle(ref, () => ({ save: performSave }), [performSave]);

  const timeline = story.timeline ?? [];
  const metrics = story.metrics ?? [];
  const versions = story.versions ?? [];
  const blocks = story.blocks ?? [];
  const journey = story.journey ?? {};
  const architecture = story.architecture ?? {};
  const order = story.sectionOrder ?? SECTION_KEYS;
  const hidden = new Set(story.hiddenSections ?? []);

  const setMilestone = (index: number, next: ProjectMilestone) => {
    patch({ timeline: timeline.map((item, i) => (i === index ? next : item)) });
  };

  const setMetric = (index: number, next: ProjectMetric) => {
    patch({ metrics: metrics.map((item, i) => (i === index ? next : item)) });
  };

  const setVersion = (index: number, next: ProjectVersion) => {
    patch({ versions: versions.map((item, i) => (i === index ? next : item)) });
  };

  const setBlock = (index: number, next: StoryBlock) => {
    patch({ blocks: blocks.map((item, i) => (i === index ? next : item)) });
  };

  const addBlock = (type: StoryBlockType) => {
    const base: StoryBlock = (() => {
      switch (type) {
        case "text":
          return { id: crypto.randomUUID(), type: "text", text: "" };
        case "heading":
          return { id: crypto.randomUUID(), type: "heading", text: "", level: 3 };
        case "image":
          return { id: crypto.randomUUID(), type: "image", image: { url: "", alt: "" } };
        case "gallery":
          return { id: crypto.randomUUID(), type: "gallery", images: [] };
        case "video":
          return { id: crypto.randomUUID(), type: "video", url: "" };
        case "code":
          return { id: crypto.randomUUID(), type: "code", code: "" };
        case "quote":
          return { id: crypto.randomUUID(), type: "quote", text: "" };
        case "callout":
          return { id: crypto.randomUUID(), type: "callout", text: "", tone: "info" };
        case "timeline":
          return { id: crypto.randomUUID(), type: "timeline", items: [] };
        case "architecture":
          return { id: crypto.randomUUID(), type: "architecture", items: [] };
        case "feature":
          return { id: crypto.randomUUID(), type: "feature", heading: "" };
        case "comparison":
          return {
            id: crypto.randomUUID(),
            type: "comparison",
            columns: [
              { title: "Before", items: [] },
              { title: "After", items: [] },
            ],
          };
        case "link":
          return { id: crypto.randomUUID(), type: "link", label: "", url: "" };
      }
    })();
    patch({ blocks: [...blocks, base] });
  };

  return (
    <div className="flex flex-col gap-6">
      <Card title="Story overview" hint="Optional sections — leave anything empty to hide it.">
        <Field label="Section order & visibility">
          <div className="flex flex-col gap-2">
            {order.map((key, index) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 px-3 py-2"
              >
                <span className="text-sm text-foreground">{SECTION_LABELS[key]}</span>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-muted">
                    <input
                      type="checkbox"
                      checked={!hidden.has(key)}
                      onChange={() => toggleSection(key)}
                      className="h-3.5 w-3.5 accent-[#2dd4bf]"
                    />
                    Visible
                  </label>
                  <IconButton
                    label="Move section up"
                    onClick={() => moveSection(key, -1)}
                    disabled={index === 0}
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </IconButton>
                  <IconButton
                    label="Move section down"
                    onClick={() => moveSection(key, 1)}
                    disabled={index === order.length - 1}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </IconButton>
                </div>
              </div>
            ))}
          </div>
        </Field>
      </Card>

      <Card title="Development journey" hint="Every field is optional.">
        <div className="grid gap-4 sm:grid-cols-2">
          {JOURNEY_FIELDS.map(({ key, label }) => (
            <Field key={key} label={label}>
              <TextArea
                rows={4}
                value={journey[key] ?? ""}
                onChange={(event) =>
                  patch({ journey: { ...journey, [key]: event.target.value } })
                }
              />
            </Field>
          ))}
        </div>
      </Card>

      <Card
        title="Development timeline"
        hint="Chronological milestones — idea, design, builds, releases."
      >
        <div className="flex flex-col gap-4">
          {timeline.map((milestone, index) => (
            <CollapsibleItem
              key={milestone.id}
              index={index}
              listLength={timeline.length}
              label={`Milestone ${index + 1}`}
              summary={milestoneSummary(milestone)}
              defaultOpen={!milestone.title.trim()}
              onMove={(direction) =>
                patch({ timeline: move(timeline, index, direction) })
              }
              onRemove={() =>
                patch({ timeline: timeline.filter((_, i) => i !== index) })
              }
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Title">
                  <TextInput
                    value={milestone.title}
                    onChange={(event) =>
                      setMilestone(index, { ...milestone, title: event.target.value })
                    }
                  />
                </Field>
                <Field label="Date">
                  <TextInput
                    type="date"
                    value={milestone.date ?? ""}
                    onChange={(event) =>
                      setMilestone(index, { ...milestone, date: event.target.value || null })
                    }
                  />
                </Field>
                <Field label="Category">
                  <SelectInput
                    value={milestone.category}
                    onChange={(event) =>
                      setMilestone(index, {
                        ...milestone,
                        category: event.target.value as MilestoneCategory,
                      })
                    }
                    options={MILESTONE_CATEGORIES}
                  />
                </Field>
                <Field label="Status">
                  <SelectInput
                    value={milestone.status}
                    onChange={(event) =>
                      setMilestone(index, {
                        ...milestone,
                        status: event.target.value as MilestoneStatus,
                      })
                    }
                    options={MILESTONE_STATUSES}
                  />
                </Field>
              </div>
              <div className="mt-3">
                <Field label="Description">
                  <TextArea
                    rows={3}
                    value={milestone.description ?? ""}
                    onChange={(event) =>
                      setMilestone(index, { ...milestone, description: event.target.value })
                    }
                  />
                </Field>
              </div>
              <div className="mt-3">
                <Field label="Technologies used">
                  <TechnologiesEditor
                    value={milestone.technologies ?? []}
                    onChange={(technologies) =>
                      setMilestone(index, { ...milestone, technologies })
                    }
                  />
                </Field>
              </div>
              <div className="mt-3">
                <Field label="Media">
                  <MediaGalleryEditor
                    value={milestone.images ?? []}
                    onChange={(images) => setMilestone(index, { ...milestone, images })}
                    projectSlug={project.slug}
                    onBusyChange={setMediaBusy}
                  />
                </Field>
              </div>
              <div className="mt-3">
                <Field label="Links">
                  <LinksEditor
                    value={milestone.links ?? []}
                    onChange={(links) => setMilestone(index, { ...milestone, links })}
                  />
                </Field>
              </div>
            </CollapsibleItem>
          ))}
          <AddButton
            label="Add milestone"
            onClick={() =>
              patch({
                timeline: [
                  ...timeline,
                  {
                    id: crypto.randomUUID(),
                    title: "",
                    category: "other",
                    status: "planned",
                  },
                ],
              })
            }
          />
        </div>
      </Card>

      <Card
        title="Technical architecture"
        hint="Explain how the project works internally. Diagrams upload via Cloudinary."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {ARCHITECTURE_FIELDS.map(({ key, label }) => (
            <Field key={key} label={label}>
              <TextArea
                rows={4}
                value={architecture[key] ?? ""}
                onChange={(event) =>
                  patch({ architecture: { ...architecture, [key]: event.target.value } })
                }
              />
            </Field>
          ))}
        </div>
        <Field label="Architecture diagrams">
          <MediaGalleryEditor
            value={architecture.diagrams ?? []}
            onChange={(diagrams) => patch({ architecture: { ...architecture, diagrams } })}
            projectSlug={project.slug}
            onBusyChange={setMediaBusy}
          />
        </Field>
      </Card>

      <Card
        title="Content blocks"
        hint="Reusable storytelling blocks rendered in order on the public page."
      >
        <div className="flex flex-col gap-4">
          {blocks.map((block, index) => (
            <BlockCard
              key={block.id}
              index={index}
              block={block}
              total={blocks.length}
              projectSlug={project.slug}
              onChange={(next) => setBlock(index, next)}
              onRemove={() => patch({ blocks: blocks.filter((_, i) => i !== index) })}
              onMove={(direction) =>
                patch({ blocks: move(blocks, index, direction) })
              }
              onBusyChange={setMediaBusy}
            />
          ))}
          <div className="flex flex-wrap gap-2">
            {BLOCK_TYPES.map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => addBlock(type.value)}
                className="rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
              >
                + {type.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card title="Statistics & impact" hint="Free-form metrics — numbers are not required.">
        <div className="flex flex-col gap-3">
          {metrics.map((metric, index) => (
            <CollapsibleItem
              key={metric.id}
              index={index}
              listLength={metrics.length}
              label={`Metric ${index + 1}`}
              summary={metricSummary(metric)}
              defaultOpen={!metric.label.trim() && !metric.value.trim()}
              onMove={(direction) =>
                patch({ metrics: move(metrics, index, direction) })
              }
              onRemove={() =>
                patch({ metrics: metrics.filter((_, i) => i !== index) })
              }
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Label">
                  <TextInput
                    value={metric.label}
                    onChange={(event) =>
                      setMetric(index, { ...metric, label: event.target.value })
                    }
                    placeholder="Development duration"
                  />
                </Field>
                <Field label="Value">
                  <TextInput
                    value={metric.value}
                    onChange={(event) =>
                      setMetric(index, { ...metric, value: event.target.value })
                    }
                    placeholder="6 months"
                  />
                </Field>
                <Field label="Description (optional)">
                  <TextInput
                    value={metric.description ?? ""}
                    onChange={(event) =>
                      setMetric(index, { ...metric, description: event.target.value })
                    }
                  />
                </Field>
              </div>
            </CollapsibleItem>
          ))}
          <AddButton
            label="Add metric"
            onClick={() =>
              patch({
                metrics: [
                  ...metrics,
                  { id: crypto.randomUUID(), label: "", value: "" },
                ],
              })
            }
          />
        </div>
      </Card>

      <Card title="Version history" hint="How the project evolved over time.">
        <div className="flex flex-col gap-4">
          {versions.map((version, index) => (
            <CollapsibleItem
              key={version.id}
              index={index}
              listLength={versions.length}
              label={`Version ${index + 1}`}
              summary={versionSummary(version)}
              defaultOpen={!version.version.trim() && !version.title.trim()}
              onMove={(direction) =>
                patch({ versions: move(versions, index, direction) })
              }
              onRemove={() =>
                patch({ versions: versions.filter((_, i) => i !== index) })
              }
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Version">
                  <TextInput
                    value={version.version}
                    onChange={(event) =>
                      setVersion(index, { ...version, version: event.target.value })
                    }
                    placeholder="1.0.0"
                  />
                </Field>
                <Field label="Release title">
                  <TextInput
                    value={version.title}
                    onChange={(event) =>
                      setVersion(index, { ...version, title: event.target.value })
                    }
                  />
                </Field>
                <Field label="Release date">
                  <TextInput
                    type="date"
                    value={version.releaseDate ?? ""}
                    onChange={(event) =>
                      setVersion(index, {
                        ...version,
                        releaseDate: event.target.value || null,
                      })
                    }
                  />
                </Field>
              </div>
              <div className="mt-3">
                <Field label="Description">
                  <TextArea
                    rows={3}
                    value={version.description ?? ""}
                    onChange={(event) =>
                      setVersion(index, { ...version, description: event.target.value })
                    }
                  />
                </Field>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <Field label="New features (one per line)">
                  <TextArea
                    rows={3}
                    value={listToLines(version.features)}
                    onChange={(event) =>
                      setVersion(index, {
                        ...version,
                        features: textToList(event.target.value),
                      })
                    }
                  />
                </Field>
                <Field label="Improvements (one per line)">
                  <TextArea
                    rows={3}
                    value={listToLines(version.improvements)}
                    onChange={(event) =>
                      setVersion(index, {
                        ...version,
                        improvements: textToList(event.target.value),
                      })
                    }
                  />
                </Field>
                <Field label="Bug fixes (one per line)">
                  <TextArea
                    rows={3}
                    value={listToLines(version.bugFixes)}
                    onChange={(event) =>
                      setVersion(index, {
                        ...version,
                        bugFixes: textToList(event.target.value),
                      })
                    }
                  />
                </Field>
              </div>
              <div className="mt-3">
                <Field label="Media">
                  <MediaGalleryEditor
                    value={version.media ?? []}
                    onChange={(media) => setVersion(index, { ...version, media })}
                    projectSlug={project.slug}
                    onBusyChange={setMediaBusy}
                  />
                </Field>
              </div>
            </CollapsibleItem>
          ))}
          <AddButton
            label="Add version"
            onClick={() =>
              patch({
                versions: [
                  ...versions,
                  { id: crypto.randomUUID(), version: "", title: "" },
                ],
              })
            }
          />
        </div>
      </Card>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </p>
      ) : null}

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => void performSave()}
          disabled={pending || mediaBusy}
          className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-background transition-opacity disabled:opacity-50"
        >
          {pending ? "Saving…" : mediaBusy ? "Uploading media…" : "Save story"}
        </button>
        {savedAt ? <span className="text-sm text-accent">Saved at {savedAt}</span> : null}
      </div>
    </div>
  );
});

function BlockCard({
  index,
  block,
  total,
  projectSlug,
  onChange,
  onRemove,
  onMove,
  onBusyChange,
}: {
  index: number;
  block: StoryBlock;
  total: number;
  projectSlug: string;
  onChange: (next: StoryBlock) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const patch = (next: Partial<StoryBlock>) => onChange({ ...block, ...next } as StoryBlock);

  const changeType = (type: StoryBlockType) => {
    const next = addBlockOfType(type);
    onChange(next);
  };

  const addBlockOfType = (type: StoryBlockType): StoryBlock => {
    const id = block.id;
    const title = block.title;
    const base = { id, ...(title ? { title } : {}) };
    switch (type) {
      case "text":
        return { ...base, type: "text", text: "" };
      case "heading":
        return { ...base, type: "heading", text: "", level: 3 };
      case "image":
        return { ...base, type: "image", image: { url: "", alt: "" } };
      case "gallery":
        return { ...base, type: "gallery", images: [] };
      case "video":
        return { ...base, type: "video", url: "" };
      case "code":
        return { ...base, type: "code", code: "" };
      case "quote":
        return { ...base, type: "quote", text: "" };
      case "callout":
        return { ...base, type: "callout", text: "", tone: "info" };
      case "timeline":
        return { ...base, type: "timeline", items: [] };
      case "architecture":
        return { ...base, type: "architecture", items: [] };
      case "feature":
        return { ...base, type: "feature", heading: "" };
      case "comparison":
        return {
          ...base,
          type: "comparison",
          columns: [
            { title: "Before", items: [] },
            { title: "After", items: [] },
          ],
        };
      case "link":
        return { ...base, type: "link", label: "", url: "" };
    }
  };

  return (
    <CollapsibleItem
      index={index}
      listLength={total}
      label={`Block ${index + 1}`}
      summary={blockSummary(block)}
      defaultOpen={isBlockEmpty(block)}
      onMove={onMove}
      onRemove={onRemove}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Type">
          <SelectInput
            value={block.type}
            onChange={(event) => changeType(event.target.value as StoryBlockType)}
            options={BLOCK_TYPES.map((type) => type.value)}
          />
        </Field>
        <Field label="Title (optional)">
          <TextInput
            value={block.title ?? ""}
            onChange={(event) => patch({ title: event.target.value })}
          />
        </Field>
      </div>
      <BlockFields
        block={block}
        patch={patch}
        projectSlug={projectSlug}
        onBusyChange={onBusyChange}
      />
    </CollapsibleItem>
  );
}

function BlockFields({
  block,
  patch,
  projectSlug,
  onBusyChange,
}: {
  block: StoryBlock;
  patch: (next: Partial<StoryBlock>) => void;
  projectSlug: string;
  onBusyChange: (busy: boolean) => void;
}) {
  switch (block.type) {
    case "text":
      return (
        <div className="mt-3">
          <Field label="Text">
            <TextArea
              rows={4}
              value={block.text}
              onChange={(event) => patch({ text: event.target.value })}
            />
          </Field>
        </div>
      );
    case "heading":
      return (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Heading text">
            <TextInput
              value={block.text}
              onChange={(event) => patch({ text: event.target.value })}
            />
          </Field>
          <Field label="Level">
            <SelectInput
              value={String(block.level ?? 3)}
              onChange={(event) =>
                patch({ level: Number(event.target.value) as 2 | 3 | 4 })
              }
              options={["2", "3", "4"]}
            />
          </Field>
        </div>
      );
    case "image":
      return (
        <div className="mt-3">
          <SingleImageField
            image={block.image}
            onChange={(image) => {
              if (image) patch({ image });
            }}
            projectSlug={projectSlug}
            onBusyChange={onBusyChange}
            label="Image"
          />
        </div>
      );
    case "gallery":
      return (
        <div className="mt-3">
          <Field label="Images">
            <MediaGalleryEditor
              value={block.images}
              onChange={(images) => patch({ images })}
              projectSlug={projectSlug}
              onBusyChange={onBusyChange}
            />
          </Field>
        </div>
      );
    case "video":
      return (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Video URL (YouTube, Vimeo, or direct file)">
            <TextInput
              value={block.url}
              onChange={(event) => patch({ url: event.target.value })}
              placeholder="https://…"
              inputMode="url"
            />
          </Field>
          <Field label="Caption (optional)">
            <TextInput
              value={block.caption ?? ""}
              onChange={(event) => patch({ caption: event.target.value })}
            />
          </Field>
        </div>
      );
    case "code":
      return (
        <div className="mt-3 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Language">
              <TextInput
                value={block.language ?? ""}
                onChange={(event) => patch({ language: event.target.value })}
                placeholder="typescript"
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
              rows={6}
              value={block.code}
              onChange={(event) => patch({ code: event.target.value })}
              className="font-mono text-xs"
            />
          </Field>
        </div>
      );
    case "quote":
      return (
        <div className="mt-3 grid gap-3">
          <Field label="Quote">
            <TextArea
              rows={3}
              value={block.text}
              onChange={(event) => patch({ text: event.target.value })}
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
    case "callout":
      return (
        <div className="mt-3 grid gap-3">
          <Field label="Tone">
            <SelectInput
              value={block.tone ?? "info"}
              onChange={(event) =>
                patch({ tone: event.target.value as CalloutTone })
              }
              options={CALLOUT_TONES}
            />
          </Field>
          <Field label="Text">
            <TextArea
              rows={3}
              value={block.text}
              onChange={(event) => patch({ text: event.target.value })}
            />
          </Field>
        </div>
      );
    case "timeline":
      return (
        <div className="mt-3 flex flex-col gap-3">
          {(block.items ?? []).map((item, itemIndex) => (
            <div
              key={item.id ?? itemIndex}
              className="rounded-lg border border-border bg-background/60 p-3"
            >
              <div className="grid gap-2 sm:grid-cols-2">
                <TextInput
                  value={item.title}
                  onChange={(event) =>
                    patch({
                      items: (block.items ?? []).map((entry, i) =>
                        i === itemIndex ? { ...entry, title: event.target.value } : entry,
                      ),
                    })
                  }
                  placeholder="Milestone title"
                  aria-label={`Timeline item ${itemIndex + 1} title`}
                />
                <TextInput
                  type="date"
                  value={item.date ?? ""}
                  onChange={(event) =>
                    patch({
                      items: (block.items ?? []).map((entry, i) =>
                        i === itemIndex
                          ? { ...entry, date: event.target.value || null }
                          : entry,
                      ),
                    })
                  }
                  aria-label={`Timeline item ${itemIndex + 1} date`}
                />
              </div>
              <div className="mt-2">
                <TextArea
                  rows={2}
                  value={item.description ?? ""}
                  onChange={(event) =>
                    patch({
                      items: (block.items ?? []).map((entry, i) =>
                        i === itemIndex
                          ? { ...entry, description: event.target.value }
                          : entry,
                      ),
                    })
                  }
                  placeholder="Description (optional)"
                />
              </div>
              <div className="mt-2 flex justify-end">
                <IconButton
                  label="Remove timeline item"
                  danger
                  onClick={() =>
                    patch({
                      items: (block.items ?? []).filter((_, i) => i !== itemIndex),
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            </div>
          ))}
          <AddButton
            label="Add timeline item"
            onClick={() =>
              patch({
                items: [
                  ...(block.items ?? []),
                  { title: "", date: null },
                ],
              })
            }
          />
        </div>
      );
    case "architecture":
      return (
        <div className="mt-3 flex flex-col gap-3">
          <Field label="Overview">
            <TextArea
              rows={3}
              value={block.overview ?? ""}
              onChange={(event) => patch({ overview: event.target.value })}
            />
          </Field>
          {(block.items ?? []).map((item, itemIndex) => (
            <div
              key={item.id ?? itemIndex}
              className="rounded-lg border border-border bg-background/60 p-3"
            >
              <div className="grid gap-2 sm:grid-cols-2">
                <TextInput
                  value={item.label}
                  onChange={(event) =>
                    patch({
                      items: (block.items ?? []).map((entry, i) =>
                        i === itemIndex ? { ...entry, label: event.target.value } : entry,
                      ),
                    })
                  }
                  placeholder="Component label"
                  aria-label={`Architecture item ${itemIndex + 1} label`}
                />
                <TextInput
                  value={item.description ?? ""}
                  onChange={(event) =>
                    patch({
                      items: (block.items ?? []).map((entry, i) =>
                        i === itemIndex
                          ? { ...entry, description: event.target.value }
                          : entry,
                      ),
                    })
                  }
                  placeholder="Description (optional)"
                  aria-label={`Architecture item ${itemIndex + 1} description`}
                />
              </div>
              <div className="mt-2 flex justify-end">
                <IconButton
                  label="Remove architecture item"
                  danger
                  onClick={() =>
                    patch({
                      items: (block.items ?? []).filter((_, i) => i !== itemIndex),
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <AddButton
              label="Add component"
              onClick={() =>
                patch({
                  items: [...(block.items ?? []), { label: "" }],
                })
              }
            />
          </div>
          <Field label="Diagrams">
            <MediaGalleryEditor
              value={block.diagrams ?? []}
              onChange={(diagrams) => patch({ diagrams })}
              projectSlug={projectSlug}
              onBusyChange={onBusyChange}
            />
          </Field>
        </div>
      );
    case "feature":
      return (
        <div className="mt-3 flex flex-col gap-3">
          <Field label="Feature name">
            <TextInput
              value={block.heading}
              onChange={(event) => patch({ heading: event.target.value })}
            />
          </Field>
          <Field label="Description">
            <TextArea
              rows={3}
              value={block.description ?? ""}
              onChange={(event) => patch({ description: event.target.value })}
            />
          </Field>
          <SingleImageField
            image={block.media}
            onChange={(media) => patch({ media })}
            projectSlug={projectSlug}
            onBusyChange={onBusyChange}
            label="Image (optional)"
          />
        </div>
      );
    case "comparison":
      return (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(block.columns ?? []).map((column, columnIndex) => (
            <div
              key={columnIndex}
              className="rounded-lg border border-border bg-background/60 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <TextInput
                  value={column.title}
                  onChange={(event) =>
                    patch({
                      columns: (block.columns ?? []).map((entry, i) =>
                        i === columnIndex ? { ...entry, title: event.target.value } : entry,
                      ),
                    })
                  }
                  placeholder="Column title"
                  aria-label={`Column ${columnIndex + 1} title`}
                />
                <IconButton
                  label="Remove column"
                  danger
                  disabled={(block.columns ?? []).length <= 2}
                  onClick={() =>
                    patch({
                      columns: (block.columns ?? []).filter((_, i) => i !== columnIndex),
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
              <div className="mt-2">
                <TextArea
                  rows={4}
                  value={column.items.join("\n")}
                  onChange={(event) =>
                    patch({
                      columns: (block.columns ?? []).map((entry, i) =>
                        i === columnIndex
                          ? {
                              ...entry,
                              items: event.target.value
                                .split("\n")
                                .map((line) => line.trim())
                                .filter((line) => line.length > 0),
                            }
                          : entry,
                      ),
                    })
                  }
                  placeholder="One item per line"
                />
              </div>
            </div>
          ))}
          <div className="sm:col-span-2">
            <AddButton
              label="Add column"
              onClick={() =>
                patch({
                  columns: [
                    ...(block.columns ?? []),
                    { title: "", items: [] },
                  ],
                })
              }
            />
          </div>
        </div>
      );
    case "link":
      return (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
          <div className="sm:col-span-2">
            <Field label="Description (optional)">
              <TextInput
                value={block.description ?? ""}
                onChange={(event) => patch({ description: event.target.value })}
              />
            </Field>
          </div>
        </div>
      );
    default:
      return null;
  }
}
