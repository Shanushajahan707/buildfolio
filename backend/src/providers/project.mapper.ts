import type { Document, ObjectId } from 'mongodb';
import {
  PROJECT_APPROACHES,
  PROJECT_COMPLEXITIES,
} from '../entities/project.entity.js';
import type {
  CalloutTone,
  MilestoneCategory,
  MilestoneStatus,
  ProjectArchitecture,
  ProjectJourney,
  ProjectMetric,
  ProjectMilestone,
  ProjectStory,
  ProjectVersion,
  StoryArchitectureItem,
  StoryBlock,
  StoryBlockType,
  StoryComparisonColumn,
  StorySectionKey,
  StoryTimelineItem,
} from '../entities/story.entity.js';
import { STORY_SECTION_KEYS } from '../entities/story.entity.js';
import type { ProjectSeo } from '../entities/seo.entity.js';
import type {
  Project,
  ProjectApproach,
  ProjectCategory,
  ProjectComplexity,
  ProjectGalleryItem,
  ProjectLink,
  ProjectLinkKind,
  ProjectSection,
  ProjectSectionType,
  ProjectStatus,
  ProjectTechnology,
  ProjectVisibility,
  ProjectPublicationState,
  TechnologyCategory,
} from '../entities/project.entity.js';

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function asArray<T>(value: unknown, map: (item: unknown) => T | null): T[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map(map).filter((item): item is T => item !== null);
}

function toTechnology(item: unknown): ProjectTechnology | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const name = asString(record.name);
  if (!name) {
    return null;
  }
  return {
    name,
    category: asString(record.category, 'tool') as TechnologyCategory,
  };
}

function toLink(item: unknown): ProjectLink | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const label = asString(record.label);
  const url = asString(record.url);
  if (!label || !url) {
    return null;
  }
  return {
    label,
    url,
    kind: asString(record.kind, 'other') as ProjectLinkKind,
  };
}

function toGalleryItem(item: unknown): ProjectGalleryItem | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const url = asString(record.url);
  if (!url) {
    return null;
  }
  const caption = asString(record.caption);
  const publicId = asString(record.publicId);
  return {
    url,
    alt: asString(record.alt),
    ...(caption ? { caption } : {}),
    ...(publicId ? { publicId } : {}),
  };
}

function toSection(item: unknown): ProjectSection | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const type = asString(record.type, 'custom') as ProjectSectionType;
  if (!id) {
    return null;
  }
  const title = asString(record.title);
  const body = asString(record.body);
  return {
    id,
    type,
    ...(title ? { title } : {}),
    ...(body ? { body } : {}),
    ...(Array.isArray(record.links) ? { links: asArray(record.links, toLink) } : {}),
    ...(Array.isArray(record.images)
      ? { images: asArray(record.images, toGalleryItem) }
      : {}),
  };
}

function toOptionalString(value: unknown): string | undefined {
  const text = asString(value);
  return text ? text : undefined;
}

function toMilestone(item: unknown): ProjectMilestone | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const title = asString(record.title);
  if (!id || !title) {
    return null;
  }
  const date = asString(record.date);
  return {
    id,
    title,
    ...(toOptionalString(record.description)
      ? { description: toOptionalString(record.description) }
      : {}),
    ...(date ? { date } : {}),
    category: asString(record.category, 'other') as MilestoneCategory,
    status: asString(record.status, 'planned') as MilestoneStatus,
    ...(Array.isArray(record.technologies)
      ? { technologies: asArray(record.technologies, toTechnology) }
      : {}),
    ...(Array.isArray(record.images)
      ? { images: asArray(record.images, toGalleryItem) }
      : {}),
    ...(Array.isArray(record.links) ? { links: asArray(record.links, toLink) } : {}),
  };
}

const ARCHITECTURE_TEXT_KEYS = [
  'overview',
  'frontend',
  'backend',
  'database',
  'authentication',
  'apiCommunication',
  'integrations',
  'deployment',
] as const;

function toArchitecture(value: unknown): ProjectArchitecture | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const result: ProjectArchitecture = {};
  for (const key of ARCHITECTURE_TEXT_KEYS) {
    const text = toOptionalString(record[key]);
    if (text) {
      result[key] = text;
    }
  }
  if (Array.isArray(record.diagrams)) {
    const diagrams = asArray(record.diagrams, toGalleryItem);
    if (diagrams.length > 0) {
      result.diagrams = diagrams;
    }
  }
  return Object.keys(result).length > 0 ? result : null;
}

const JOURNEY_KEYS = [
  'inspiration',
  'problem',
  'technologyChoice',
  'approach',
  'challenges',
  'solutions',
  'learnings',
  'improvements',
] as const;

function toJourney(value: unknown): ProjectJourney | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const result: ProjectJourney = {};
  for (const key of JOURNEY_KEYS) {
    const text = toOptionalString(record[key]);
    if (text) {
      result[key] = text;
    }
  }
  return Object.keys(result).length > 0 ? result : null;
}

function toMetric(item: unknown): ProjectMetric | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const label = asString(record.label);
  const value = asString(record.value);
  if (!id || !label || !value) {
    return null;
  }
  const description = toOptionalString(record.description);
  return { id, label, value, ...(description ? { description } : {}) };
}

function toVersion(item: unknown): ProjectVersion | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const version = asString(record.version);
  const title = asString(record.title);
  if (!id || !version || !title) {
    return null;
  }
  const stringList = (key: string): string[] | undefined => {
    if (!Array.isArray(record[key])) return undefined;
    const list = record[key] as unknown[];
    const cleaned = list
      .map((entry) => asString(entry).trim())
      .filter((entry) => entry.length > 0);
    return cleaned.length > 0 ? cleaned : undefined;
  };
  const description = toOptionalString(record.description);
  const releaseDate = asString(record.releaseDate);
  return {
    id,
    version,
    title,
    ...(description ? { description } : {}),
    ...(releaseDate ? { releaseDate } : {}),
    ...(stringList('features') ? { features: stringList('features') } : {}),
    ...(stringList('improvements') ? { improvements: stringList('improvements') } : {}),
    ...(stringList('bugFixes') ? { bugFixes: stringList('bugFixes') } : {}),
    ...(Array.isArray(record.media)
      ? { media: asArray(record.media, toGalleryItem) }
      : {}),
  };
}

function toTimelineItem(item: unknown): StoryTimelineItem | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const title = asString(record.title);
  if (!title) {
    return null;
  }
  const id = asString(record.id);
  const description = toOptionalString(record.description);
  const date = asString(record.date);
  return {
    ...(id ? { id } : {}),
    title,
    ...(description ? { description } : {}),
    ...(date ? { date } : {}),
  };
}

function toArchitectureItem(item: unknown): StoryArchitectureItem | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const label = asString(record.label);
  if (!label) {
    return null;
  }
  const id = asString(record.id);
  const description = toOptionalString(record.description);
  return {
    ...(id ? { id } : {}),
    label,
    ...(description ? { description } : {}),
  };
}

function toComparisonColumn(item: unknown): StoryComparisonColumn | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const title = asString(record.title);
  if (!title || !Array.isArray(record.items)) {
    return null;
  }
  const items = (record.items as unknown[])
    .map((entry) => asString(entry).trim())
    .filter((entry) => entry.length > 0);
  return items.length > 0 ? { title, items } : null;
}

function toStoryBlock(item: unknown): StoryBlock | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const type = asString(record.type) as StoryBlockType;
  if (!id || !type) {
    return null;
  }
  const title = toOptionalString(record.title);
  const base = { id, type, ...(title ? { title } : {}) };
  const text = asString(record.text);
  const url = asString(record.url);
  const code = asString(record.code);
  switch (type) {
    case 'text':
      return text ? ({ ...base, type: 'text', text } as StoryBlock) : null;
    case 'heading': {
      if (!text) return null;
      const level = record.level;
      return {
        ...base,
        type: 'heading',
        text,
        ...(level === 2 || level === 3 || level === 4 ? { level } : {}),
      } as StoryBlock;
    }
    case 'image': {
      const image = toGalleryItem(record.image);
      return image ? ({ ...base, type: 'image', image } as StoryBlock) : null;
    }
    case 'gallery': {
      if (!Array.isArray(record.images)) return null;
      const images = asArray(record.images, toGalleryItem);
      return images.length > 0
        ? ({ ...base, type: 'gallery', images } as StoryBlock)
        : null;
    }
    case 'video':
      return url ? ({ ...base, type: 'video', url, ...(toOptionalString(record.caption) ? { caption: toOptionalString(record.caption) } : {}) } as StoryBlock) : null;
    case 'code':
      return code
        ? ({
            ...base,
            type: 'code',
            code,
            ...(toOptionalString(record.language)
              ? { language: toOptionalString(record.language) }
              : {}),
            ...(toOptionalString(record.caption)
              ? { caption: toOptionalString(record.caption) }
              : {}),
          } as StoryBlock)
        : null;
    case 'quote':
      return text
        ? ({
            ...base,
            type: 'quote',
            text,
            ...(toOptionalString(record.author) ? { author: toOptionalString(record.author) } : {}),
            ...(toOptionalString(record.source) ? { source: toOptionalString(record.source) } : {}),
          } as StoryBlock)
        : null;
    case 'callout':
      return text
        ? ({
            ...base,
            type: 'callout',
            text,
            ...(record.tone === 'info' ||
            record.tone === 'success' ||
            record.tone === 'warning' ||
            record.tone === 'danger'
              ? { tone: record.tone as CalloutTone }
              : {}),
          } as StoryBlock)
        : null;
    case 'timeline': {
      if (!Array.isArray(record.items)) return null;
      const items = asArray(record.items, toTimelineItem);
      return items.length > 0
        ? ({ ...base, type: 'timeline', items } as StoryBlock)
        : null;
    }
    case 'architecture': {
      const overview = toOptionalString(record.overview);
      const items = Array.isArray(record.items)
        ? asArray(record.items, toArchitectureItem)
        : [];
      const diagrams = Array.isArray(record.diagrams)
        ? asArray(record.diagrams, toGalleryItem)
        : [];
      if (!overview && items.length === 0 && diagrams.length === 0) return null;
      return {
        ...base,
        type: 'architecture',
        ...(overview ? { overview } : {}),
        items,
        ...(diagrams.length > 0 ? { diagrams } : {}),
      } as StoryBlock;
    }
    case 'feature': {
      const heading = asString(record.heading);
      if (!heading) return null;
      const media = toGalleryItem(record.media);
      const description = toOptionalString(record.description);
      return {
        ...base,
        type: 'feature',
        heading,
        ...(description ? { description } : {}),
        ...(media ? { media } : {}),
      } as StoryBlock;
    }
    case 'comparison': {
      if (!Array.isArray(record.columns)) return null;
      const columns = asArray(record.columns, toComparisonColumn);
      return columns.length >= 2
        ? ({ ...base, type: 'comparison', columns } as StoryBlock)
        : null;
    }
    case 'link': {
      const label = asString(record.label);
      return label && url
        ? ({
            ...base,
            type: 'link',
            label,
            url,
            ...(toOptionalString(record.description)
              ? { description: toOptionalString(record.description) }
              : {}),
          } as StoryBlock)
        : null;
    }
    default:
      return null;
  }
}

function toStorySectionKeys(value: unknown): StorySectionKey[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const valid = new Set<string>(STORY_SECTION_KEYS);
  const seen = new Set<string>();
  const result: StorySectionKey[] = [];
  for (const entry of value) {
    const key = asString(entry);
    if (valid.has(key) && !seen.has(key)) {
      seen.add(key);
      result.push(key as StorySectionKey);
    }
  }
  return result;
}

function toStory(value: unknown): ProjectStory | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const timeline = Array.isArray(record.timeline)
    ? asArray(record.timeline, toMilestone)
    : [];
  const metrics = Array.isArray(record.metrics)
    ? asArray(record.metrics, toMetric)
    : [];
  const versions = Array.isArray(record.versions)
    ? asArray(record.versions, toVersion)
    : [];
  const blocks = Array.isArray(record.blocks)
    ? asArray(record.blocks, toStoryBlock)
    : [];
  const architecture = toArchitecture(record.architecture);
  const journey = toJourney(record.journey);
  const sectionOrder = toStorySectionKeys(record.sectionOrder);
  const hiddenSections = toStorySectionKeys(record.hiddenSections);

  const story: ProjectStory = {};
  if (sectionOrder.length > 0) story.sectionOrder = sectionOrder;
  if (hiddenSections.length > 0) story.hiddenSections = hiddenSections;
  if (timeline.length > 0) story.timeline = timeline;
  if (architecture) story.architecture = architecture;
  if (journey) story.journey = journey;
  if (metrics.length > 0) story.metrics = metrics;
  if (versions.length > 0) story.versions = versions;
  if (blocks.length > 0) story.blocks = blocks;
  return Object.keys(story).length > 0 ? story : null;
}

function toStringArray(value: unknown, max = 40): string[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const cleaned = value
    .map((entry) => asString(entry).trim())
    .filter((entry) => entry.length > 0)
    .slice(0, max);
  return cleaned.length > 0 ? cleaned : undefined;
}

function toSeo(value: unknown): ProjectSeo | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const seo: ProjectSeo = {};
  const textKeys = [
    'metaTitle',
    'metaDescription',
    'canonicalUrl',
    'ogTitle',
    'ogDescription',
    'ogImage',
    'twitterTitle',
    'twitterDescription',
    'twitterImage',
    'imageAltText',
  ] as const;
  for (const key of textKeys) {
    const text = toOptionalString(record[key]);
    if (text) {
      seo[key] = text;
    }
  }
  const focusKeywords = toStringArray(record.focusKeywords, 10);
  if (focusKeywords) seo.focusKeywords = focusKeywords;
  const secondaryKeywords = toStringArray(record.secondaryKeywords, 20);
  if (secondaryKeywords) seo.secondaryKeywords = secondaryKeywords;
  if (typeof record.robotsIndex === 'boolean') seo.robotsIndex = record.robotsIndex;
  if (typeof record.robotsFollow === 'boolean') seo.robotsFollow = record.robotsFollow;
  if (typeof record.structuredDataEnabled === 'boolean') {
    seo.structuredDataEnabled = record.structuredDataEnabled;
  }
  return Object.keys(seo).length > 0 ? seo : null;
}

export function toProject(doc: Document): Project {
  const id = doc._id as ObjectId;
  return {
    id: typeof id?.toHexString === 'function' ? id.toHexString() : String(id),
    slug: asString(doc.slug),
    title: asString(doc.title),
    tagline: asString(doc.tagline),
    shortDescription: asString(doc.shortDescription),
    fullDescription: asString(doc.fullDescription),
    category: asString(doc.category, 'personal') as ProjectCategory,
    status: asString(doc.status, 'idea') as ProjectStatus,
    visibility: asString(doc.visibility, 'private') as ProjectVisibility,
    publication: asString(doc.publication, 'draft') as ProjectPublicationState,
    technologies: asArray(doc.technologies, toTechnology),
    accentColor: asString(doc.accentColor, '#2dd4bf'),
    isFeatured: doc.isFeatured === true,
    displayOrder: typeof doc.displayOrder === 'number' ? doc.displayOrder : 0,
    publishedAt: asDate(doc.publishedAt),
    ...(PROJECT_APPROACHES.includes(doc.approach as ProjectApproach)
      ? { approach: doc.approach as ProjectApproach }
      : {}),
    ...(PROJECT_COMPLEXITIES.includes(doc.complexity as ProjectComplexity)
      ? { complexity: doc.complexity as ProjectComplexity }
      : {}),
    themeSlug: typeof doc.themeSlug === 'string' ? doc.themeSlug : null,
    links: asArray(doc.links, toLink),
    sections: asArray(doc.sections, toSection),
    story: toStory(doc.story),
    seo: toSeo(doc.seo),
    internalNotes: typeof doc.internalNotes === 'string' ? doc.internalNotes : null,
    createdAt: asDate(doc.createdAt) ?? new Date(0),
    updatedAt: asDate(doc.updatedAt) ?? new Date(0),
  };
}
