import type { Document } from 'mongodb';
import type { DocVisibility } from '../entities/documentation.entity.js';
import type { ProjectGalleryItem } from '../entities/project.entity.js';
import type { CalloutTone, StorySectionKey } from '../entities/story.entity.js';
import type {
  ProjectTour,
  TourAudience,
  TourCompletionMode,
  TourDifficulty,
  TourStatus,
  TourStep,
  TourStepContent,
  TourTarget,
  TourTargetType,
} from '../entities/tour.entity.js';
import { TOUR_TARGET_TYPES } from '../entities/tour.entity.js';

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asStringOrUndefined(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

function asDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function asRequiredDate(value: unknown, fallback: Date): Date {
  return asDate(value) ?? fallback;
}

function asNumberOrUndefined(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function toGalleryItem(value: unknown): ProjectGalleryItem | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const record = value as Record<string, unknown>;
  const url = asString(record.url);
  if (!url) return undefined;
  const item: ProjectGalleryItem = { url, alt: asString(record.alt) };
  const caption = asStringOrUndefined(record.caption);
  if (caption) item.caption = caption;
  const publicId = asStringOrUndefined(record.publicId);
  if (publicId) item.publicId = publicId;
  return item;
}

const STORY_SECTION_KEYS: readonly StorySectionKey[] = [
  'journey',
  'timeline',
  'architecture',
  'blocks',
  'metrics',
  'versions',
];

function toTourTarget(value: unknown): TourTarget {
  if (typeof value !== 'object' || value === null) {
    return { type: 'custom-content' };
  }
  const record = value as Record<string, unknown>;
  const type = asOneOf<TourTargetType>(record.type, TOUR_TARGET_TYPES, 'custom-content');
  switch (type) {
    case 'story-section':
      return {
        type,
        section: asOneOf<StorySectionKey>(
          record.section,
          STORY_SECTION_KEYS,
          'journey',
        ),
      };
    case 'story-block':
      return { type, blockId: asString(record.blockId) };
    case 'documentation-page':
      return { type, pageSlug: asString(record.pageSlug) };
    case 'documentation-block':
      return {
        type,
        pageSlug: asString(record.pageSlug),
        blockId: asString(record.blockId),
      };
    case 'architecture-diagram':
      return { type, diagramSlug: asString(record.diagramSlug) };
    case 'architecture-node':
      return {
        type,
        diagramSlug: asString(record.diagramSlug),
        nodeId: asString(record.nodeId),
      };
    case 'architecture-flow':
      return {
        type,
        diagramSlug: asString(record.diagramSlug),
        flowId: asString(record.flowId),
      };
    case 'api-endpoint':
      return { type, endpointId: asString(record.endpointId) };
    case 'external-link':
      return { type, url: asString(record.url) };
    default:
      return { type };
  }
}

function toTourStepContent(value: unknown): TourStepContent | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  const id = asString(record.id);
  if (!id) return null;
  const base = { id };
  switch (record.type) {
    case 'text':
      return { ...base, type: 'text', text: asString(record.text) };
    case 'image': {
      const image = toGalleryItem(record.image);
      return image ? { ...base, type: 'image', image } : null;
    }
    case 'video': {
      const url = asString(record.url);
      if (!url) return null;
      const caption = asStringOrUndefined(record.caption);
      return caption
        ? { ...base, type: 'video', url, caption }
        : { ...base, type: 'video', url };
    }
    case 'code': {
      const code = asString(record.code);
      if (!code) return null;
      const out: {
        id: string;
        type: 'code';
        code: string;
        language?: string;
        caption?: string;
      } = { id: base.id, type: 'code', code };
      const language = asStringOrUndefined(record.language);
      const caption = asStringOrUndefined(record.caption);
      if (language) out.language = language;
      if (caption) out.caption = caption;
      return out;
    }
    case 'callout': {
      const text = asString(record.text);
      if (!text) return null;
      const out: {
        id: string;
        type: 'callout';
        text: string;
        tone?: CalloutTone;
      } = { id: base.id, type: 'callout', text };
      out.tone = asOneOf<CalloutTone>(
        record.tone,
        ['info', 'success', 'warning', 'danger'] as const,
        'info',
      );
      return out;
    }
    case 'checklist': {
      const items = Array.isArray(record.items)
        ? record.items.filter((item): item is string => typeof item === 'string')
        : [];
      return { ...base, type: 'checklist', items };
    }
    case 'link': {
      const label = asString(record.label);
      const url = asString(record.url);
      if (!label || !url) return null;
      const description = asStringOrUndefined(record.description);
      return description
        ? { ...base, type: 'link', label, url, description }
        : { ...base, type: 'link', label, url };
    }
    default:
      return null;
  }
}

function toTourStep(value: unknown): TourStep | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  const id = asString(record.id);
  const title = asString(record.title);
  if (!id || !title) return null;
  const content = Array.isArray(record.content)
    ? record.content
        .map(toTourStepContent)
        .filter((block): block is TourStepContent => block !== null)
    : [];
  const step: TourStep = {
    id,
    title,
    order: asNumberOrUndefined(record.order) ?? 0,
    content,
    target: toTourTarget(record.target),
    completionMode: asOneOf<TourCompletionMode>(
      record.completionMode,
      ['manual', 'auto'] as const,
      'manual',
    ),
    optional: asBoolean(record.optional, false),
    visibility: asOneOf<DocVisibility>(
      record.visibility,
      ['public', 'unlisted', 'private'] as const,
      'public',
    ),
  };
  const description = asStringOrUndefined(record.description);
  if (description) step.description = description;
  const duration = asNumberOrUndefined(record.estimatedDurationMinutes);
  if (duration !== undefined) step.estimatedDurationMinutes = duration;
  return step;
}

export function toProjectTour(doc: Document): ProjectTour {
  const now = new Date();
  const steps = Array.isArray(doc.steps)
    ? doc.steps
        .map(toTourStep)
        .filter((step): step is TourStep => step !== null)
        .sort((a, b) => a.order - b.order)
    : [];
  const coverImage = toGalleryItem(doc.coverImage);
  const tour: ProjectTour = {
    id: asString(doc.id),
    projectId: asString(doc.projectId),
    projectSlug: asString(doc.projectSlug),
    slug: asString(doc.slug),
    title: asString(doc.title),
    difficulty: asOneOf<TourDifficulty>(
      doc.difficulty,
      ['beginner', 'intermediate', 'advanced'] as const,
      'beginner',
    ),
    audience: asOneOf<TourAudience>(
      doc.audience,
      ['general', 'developer', 'technical', 'recruiter', 'custom'] as const,
      'general',
    ),
    visibility: asOneOf<DocVisibility>(
      doc.visibility,
      ['public', 'unlisted', 'private'] as const,
      'private',
    ),
    status: asOneOf<TourStatus>(
      doc.status,
      ['draft', 'published', 'archived'] as const,
      'draft',
    ),
    featured: asBoolean(doc.featured, false),
    order: asNumberOrUndefined(doc.order) ?? 0,
    steps,
    createdAt: asRequiredDate(doc.createdAt, now),
    updatedAt: asRequiredDate(doc.updatedAt, now),
    publishedAt: asDate(doc.publishedAt),
  };
  const subtitle = asStringOrUndefined(doc.subtitle);
  if (subtitle) tour.subtitle = subtitle;
  const description = asStringOrUndefined(doc.description);
  if (description) tour.description = description;
  if (coverImage) tour.coverImage = coverImage;
  const duration = asNumberOrUndefined(doc.estimatedDurationMinutes);
  if (duration !== undefined) tour.estimatedDurationMinutes = duration;
  const audienceLabel = asStringOrUndefined(doc.audienceLabel);
  if (audienceLabel) tour.audienceLabel = audienceLabel;
  return tour;
}
