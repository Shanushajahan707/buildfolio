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
import {
  API_METHODS,
  API_PARAMETER_TYPES,
  DOC_BLOCK_TYPES,
  DOC_PAGE_STATUSES,
  DOC_VISIBILITIES,
} from '../entities/documentation.entity.js';
import type {
  ApiDocumentation,
  ApiEndpoint,
  ApiEnvironment,
  ApiParameter,
  ApiResponseExample,
  DocBlock,
  DocTable,
  DocumentationGroup,
  DocumentationPage,
  JsonValue,
  ProjectDocumentation,
} from '../entities/documentation.entity.js';
import {
  ARCHITECTURE_CARDINALITIES,
  ARCHITECTURE_DIAGRAM_TYPES,
  ARCHITECTURE_EDGE_DIRECTIONS,
  ARCHITECTURE_NODE_CATEGORIES,
  ARCHITECTURE_RELATIONSHIP_TYPES,
  ARCHITECTURE_STYLES,
} from '../entities/architecture.entity.js';
import type {
  ArchitectureAnnotation,
  ArchitectureDiagram,
  ArchitectureEdge,
  ArchitectureFlow,
  ArchitectureLegendItem,
  ArchitectureNode,
  ArchitectureNodeField,
  ArchitectureProfile,
  JsonMetadataValue,
} from '../entities/architecture.entity.js';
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

const DOC_BLOCK_TYPE_SET = new Set<string>(DOC_BLOCK_TYPES);
const DOC_STATUS_SET = new Set<string>(DOC_PAGE_STATUSES);
const DOC_VISIBILITY_SET = new Set<string>(DOC_VISIBILITIES);
const API_METHOD_SET = new Set<string>(API_METHODS);
const API_PARAM_TYPE_SET = new Set<string>(API_PARAMETER_TYPES);
const API_PARAM_LOCATION_SET = new Set<string>(['path', 'query', 'header']);

function toJsonValue(value: unknown): JsonValue | undefined {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .map((entry) => toJsonValue(entry))
      .filter((entry): entry is JsonValue => entry !== undefined);
  }
  if (typeof value === 'object') {
    const result: { [key: string]: JsonValue } = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      const cleaned = toJsonValue(entry);
      if (cleaned !== undefined) {
        result[key] = cleaned;
      }
    }
    return result;
  }
  return undefined;
}

function toDocTable(value: unknown): DocTable | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.headers) || !Array.isArray(record.rows)) {
    return null;
  }
  const headers = record.headers
    .map((entry) => asString(entry).trim())
    .filter((entry) => entry.length > 0);
  const rows = record.rows
    .map((row) =>
      Array.isArray(row)
        ? row.map((cell) => asString(cell))
        : [],
    )
    .filter((row) => row.length > 0);
  return headers.length > 0 && rows.length > 0 ? { headers, rows } : null;
}

function toDocBlock(item: unknown): DocBlock | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const type = asString(record.type);
  if (!id || !DOC_BLOCK_TYPE_SET.has(type)) {
    return null;
  }
  const title = toOptionalString(record.title);
  const base = { id, ...(title ? { title } : {}) };
  const text = asString(record.text);
  const url = asString(record.url);
  switch (type) {
    case 'heading': {
      if (!text) return null;
      const level = record.level;
      return {
        ...base,
        type: 'heading',
        text,
        ...(level === 2 || level === 3 || level === 4 ? { level } : {}),
      } as DocBlock;
    }
    case 'paragraph':
      return text ? ({ ...base, type: 'paragraph', text } as DocBlock) : null;
    case 'code': {
      const code = asString(record.code);
      if (!code) return null;
      const language = toOptionalString(record.language);
      const caption = toOptionalString(record.caption);
      return {
        ...base,
        type: 'code',
        code,
        ...(language ? { language } : {}),
        ...(caption ? { caption } : {}),
      } as DocBlock;
    }
    case 'image': {
      const image = toGalleryItem(record.image);
      return image ? ({ ...base, type: 'image', image } as DocBlock) : null;
    }
    case 'gallery': {
      if (!Array.isArray(record.images)) return null;
      const images = asArray(record.images, toGalleryItem);
      return images.length > 0
        ? ({ ...base, type: 'gallery', images } as DocBlock)
        : null;
    }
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
          } as DocBlock)
        : null;
    case 'list': {
      if (!Array.isArray(record.items)) return null;
      const items = (record.items as unknown[])
        .map((entry) => asString(entry).trim())
        .filter((entry) => entry.length > 0);
      if (items.length === 0) return null;
      return {
        ...base,
        type: 'list',
        ...(record.ordered === true ? { ordered: true } : {}),
        items,
      } as DocBlock;
    }
    case 'table': {
      const table = toDocTable(record.table);
      return table ? ({ ...base, type: 'table', table } as DocBlock) : null;
    }
    case 'quote':
      return text
        ? ({
            ...base,
            type: 'quote',
            text,
            ...(toOptionalString(record.author)
              ? { author: toOptionalString(record.author) }
              : {}),
            ...(toOptionalString(record.source)
              ? { source: toOptionalString(record.source) }
              : {}),
          } as DocBlock)
        : null;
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
          } as DocBlock)
        : null;
    }
    case 'divider':
      return { ...base, type: 'divider' } as DocBlock;
    case 'endpoint-reference': {
      const endpointId = asString(record.endpointId);
      return endpointId
        ? ({ ...base, type: 'endpoint-reference', endpointId } as DocBlock)
        : null;
    }
    case 'architecture-diagram': {
      const diagramSlug = asString(record.diagramSlug);
      return diagramSlug
        ? ({ ...base, type: 'architecture-diagram', diagramSlug } as DocBlock)
        : null;
    }
    default:
      return null;
  }
}

function toDocPage(item: unknown): DocumentationPage | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const slug = asString(record.slug);
  const title = asString(record.title);
  if (!id || !slug || !title) {
    return null;
  }
  const status = DOC_STATUS_SET.has(asString(record.status))
    ? (asString(record.status) as DocumentationPage['status'])
    : 'draft';
  const visibility = DOC_VISIBILITY_SET.has(asString(record.visibility))
    ? (asString(record.visibility) as DocumentationPage['visibility'])
    : 'public';
  const order = typeof record.order === 'number' ? record.order : undefined;
  const description = toOptionalString(record.description);
  return {
    id,
    slug,
    title,
    ...(description ? { description } : {}),
    ...(order !== undefined ? { order } : {}),
    status,
    visibility,
    content: Array.isArray(record.content)
      ? asArray(record.content, toDocBlock)
      : [],
  };
}

function toDocumentationGroup(item: unknown): DocumentationGroup | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const title = asString(record.title);
  if (!id || !title || !Array.isArray(record.pages)) {
    return null;
  }
  const order = typeof record.order === 'number' ? record.order : undefined;
  const description = toOptionalString(record.description);
  return {
    id,
    title,
    ...(description ? { description } : {}),
    ...(order !== undefined ? { order } : {}),
    pages: asArray(record.pages, toDocPage),
  };
}

function toApiParameter(item: unknown): ApiParameter | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const name = asString(record.name);
  const location = asString(record.location);
  if (!id || !name || !API_PARAM_LOCATION_SET.has(location)) {
    return null;
  }
  const description = toOptionalString(record.description);
  const example = toOptionalString(record.example);
  return {
    id,
    name,
    location: location as ApiParameter['location'],
    ...(description ? { description } : {}),
    ...(record.required === true ? { required: true } : {}),
    ...(API_PARAM_TYPE_SET.has(asString(record.type))
      ? { type: asString(record.type) as ApiParameter['type'] }
      : {}),
    ...(example ? { example } : {}),
  };
}

function toApiResponse(item: unknown): ApiResponseExample | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const status = typeof record.status === 'number' ? record.status : NaN;
  if (!Number.isInteger(status) || status < 100 || status > 599) {
    return null;
  }
  const description = toOptionalString(record.description);
  const body = toJsonValue(record.body);
  return {
    status,
    ...(description ? { description } : {}),
    ...(body !== undefined ? { body } : {}),
  };
}

function toApiEndpoint(item: unknown): ApiEndpoint | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const group = asString(record.group);
  const name = asString(record.name);
  const method = asString(record.method);
  const path = asString(record.path);
  if (!id || !group || !name || !path || !API_METHOD_SET.has(method)) {
    return null;
  }
  const description = toOptionalString(record.description);
  const exampleRequest = toJsonValue(record.exampleRequest);
  const exampleResponse = toJsonValue(record.exampleResponse);
  const requestBodyDescription = toOptionalString(record.requestBodyDescription);
  return {
    id,
    group,
    name,
    ...(description ? { description } : {}),
    method: method as ApiEndpoint['method'],
    path,
    authenticationRequired: record.authenticationRequired === true,
    deprecated: record.deprecated === true,
    tags: toStringArray(record.tags, 20) ?? [],
    parameters: Array.isArray(record.parameters)
      ? asArray(record.parameters, toApiParameter)
      : [],
    ...(requestBodyDescription ? { requestBodyDescription } : {}),
    ...(exampleRequest !== undefined ? { exampleRequest } : {}),
    ...(exampleResponse !== undefined ? { exampleResponse } : {}),
    responses: Array.isArray(record.responses)
      ? asArray(record.responses, toApiResponse)
      : [],
    executable: record.executable === true,
  };
}

function toApiEnvironment(item: unknown): ApiEnvironment | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const name = asString(record.name);
  const baseUrl = asString(record.baseUrl);
  if (!id || !name || !baseUrl) {
    return null;
  }
  const description = toOptionalString(record.description);
  return {
    id,
    name,
    baseUrl,
    ...(description ? { description } : {}),
    ...(record.isDefault === true ? { isDefault: true } : {}),
  };
}

function toApiDocumentation(value: unknown): ApiDocumentation | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const globalHeaders = Array.isArray(record.globalHeaders)
    ? record.globalHeaders
        .map((entry) => {
          if (typeof entry !== 'object' || entry === null) return null;
          const header = entry as Record<string, unknown>;
          const name = asString(header.name).trim();
          const headerValue = asString(header.value);
          return name ? { name, value: headerValue } : null;
        })
        .filter((entry): entry is { name: string; value: string } => entry !== null)
    : [];
  const title = toOptionalString(record.title);
  const description = toOptionalString(record.description);
  const baseUrl = toOptionalString(record.baseUrl);
  const authentication = toOptionalString(record.authentication);
  const securityNotes = toOptionalString(record.securityNotes);
  const api: ApiDocumentation = {
    enabled: record.enabled === true,
    globalHeaders,
    environments: Array.isArray(record.environments)
      ? asArray(record.environments, toApiEnvironment)
      : [],
    endpoints: Array.isArray(record.endpoints)
      ? asArray(record.endpoints, toApiEndpoint)
      : [],
  };
  if (title) api.title = title;
  if (description) api.description = description;
  if (baseUrl) api.baseUrl = baseUrl;
  if (authentication) api.authentication = authentication;
  if (securityNotes) api.securityNotes = securityNotes;
  return api;
}

function toDocumentation(value: unknown): ProjectDocumentation | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const visibility = DOC_VISIBILITY_SET.has(asString(record.visibility))
    ? (asString(record.visibility) as ProjectDocumentation['visibility'])
    : 'public';
  const groups = Array.isArray(record.groups)
    ? asArray(record.groups, toDocumentationGroup)
    : [];
  const title = toOptionalString(record.title);
  const description = toOptionalString(record.description);
  const introduction = toOptionalString(record.introduction);
  const version = toOptionalString(record.version);
  const lastUpdated = toOptionalString(record.lastUpdated);
  const estimatedReadingTime =
    typeof record.estimatedReadingTime === 'number' &&
    Number.isFinite(record.estimatedReadingTime)
      ? Math.max(0, Math.round(record.estimatedReadingTime))
      : undefined;
  const api = toApiDocumentation(record.api);
  return {
    enabled: record.enabled === true,
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    ...(introduction ? { introduction } : {}),
    ...(version ? { version } : {}),
    ...(lastUpdated ? { lastUpdated } : {}),
    ...(estimatedReadingTime !== undefined ? { estimatedReadingTime } : {}),
    visibility,
    groups,
    ...(api ? { api } : {}),
  };
}

const ARCH_STYLE_SET = new Set<string>(ARCHITECTURE_STYLES);
const ARCH_DIAGRAM_TYPE_SET = new Set<string>(ARCHITECTURE_DIAGRAM_TYPES);
const ARCH_NODE_CATEGORY_SET = new Set<string>(ARCHITECTURE_NODE_CATEGORIES);
const ARCH_RELATIONSHIP_SET = new Set<string>(ARCHITECTURE_RELATIONSHIP_TYPES);
const ARCH_DIRECTION_SET = new Set<string>(ARCHITECTURE_EDGE_DIRECTIONS);
const ARCH_CARDINALITY_SET = new Set<string>(ARCHITECTURE_CARDINALITIES);

function toMetadataValue(value: unknown): JsonMetadataValue | undefined {
  const json = toJsonValue(value);
  return json === undefined ? undefined : (json as JsonMetadataValue);
}

function toNodeField(item: unknown): ArchitectureNodeField | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const name = asString(record.name).trim();
  const type = asString(record.type).trim();
  if (!name || !type) {
    return null;
  }
  const references = toOptionalString(record.references);
  return {
    name,
    type,
    ...(record.required === true ? { required: true } : {}),
    ...(record.primaryKey === true ? { primaryKey: true } : {}),
    ...(references ? { references } : {}),
  };
}

function toArchitectureNode(item: unknown): ArchitectureNode | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const label = asString(record.label);
  if (!id || !label) {
    return null;
  }
  const category = ARCH_NODE_CATEGORY_SET.has(asString(record.category))
    ? (asString(record.category) as ArchitectureNode['category'])
    : 'custom';
  const position =
    typeof record.position === 'object' && record.position !== null
      ? (record.position as Record<string, unknown>)
      : {};
  const x = typeof position.x === 'number' && Number.isFinite(position.x) ? position.x : 0;
  const y = typeof position.y === 'number' && Number.isFinite(position.y) ? position.y : 0;
  const metadata =
    typeof record.metadata === 'object' && record.metadata !== null
      ? (Object.fromEntries(
          Object.entries(record.metadata as Record<string, unknown>)
            .map(([key, value]) => [key, toMetadataValue(value)] as const)
            .filter((entry): entry is readonly [string, JsonMetadataValue] => entry[1] !== undefined),
        ) as { [key: string]: JsonMetadataValue })
      : undefined;
  const image = toGalleryItem(record.image);
  const docPageSlug = toOptionalString(record.docPageSlug);
  const apiEndpointId = toOptionalString(record.apiEndpointId);
  const technology = toOptionalString(record.technology);
  const icon = toOptionalString(record.icon);
  const description = toOptionalString(record.description);
  const visibility = DOC_VISIBILITY_SET.has(asString(record.visibility))
    ? (asString(record.visibility) as ArchitectureNode['visibility'])
    : 'public';
  return {
    id,
    label,
    category,
    position: { x, y },
    visibility,
    ...(description ? { description } : {}),
    ...(technology ? { technology } : {}),
    ...(icon ? { icon } : {}),
    ...(image ? { image } : {}),
    ...(metadata && Object.keys(metadata).length > 0 ? { metadata } : {}),
    ...(docPageSlug ? { docPageSlug } : {}),
    ...(apiEndpointId ? { apiEndpointId } : {}),
    ...(Array.isArray(record.fields)
      ? { fields: asArray(record.fields, toNodeField) }
      : {}),
  };
}

function toArchitectureEdge(item: unknown): ArchitectureEdge | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const source = asString(record.source);
  const target = asString(record.target);
  if (!id || !source || !target) {
    return null;
  }
  const type = ARCH_RELATIONSHIP_SET.has(asString(record.type))
    ? (asString(record.type) as ArchitectureEdge['type'])
    : 'custom';
  const direction = ARCH_DIRECTION_SET.has(asString(record.direction))
    ? (asString(record.direction) as ArchitectureEdge['direction'])
    : 'forward';
  const label = toOptionalString(record.label);
  const description = toOptionalString(record.description);
  const cardinality = ARCH_CARDINALITY_SET.has(asString(record.cardinality))
    ? (asString(record.cardinality) as ArchitectureEdge['cardinality'])
    : undefined;
  return {
    id,
    source,
    target,
    type,
    direction,
    ...(label ? { label } : {}),
    ...(description ? { description } : {}),
    ...(cardinality ? { cardinality } : {}),
    ...(record.animated === true ? { animated: true } : {}),
  };
}

function toArchitectureLegendItem(item: unknown): ArchitectureLegendItem | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const label = asString(record.label);
  if (!id || !label) {
    return null;
  }
  const color = toOptionalString(record.color);
  const description = toOptionalString(record.description);
  return {
    id,
    label,
    ...(color ? { color } : {}),
    ...(description ? { description } : {}),
  };
}

function toArchitectureAnnotation(item: unknown): ArchitectureAnnotation | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const text = asString(record.text);
  if (!id || !text) {
    return null;
  }
  const nodeId = toOptionalString(record.nodeId);
  return { id, text, ...(nodeId ? { nodeId } : {}) };
}

function toArchitectureFlow(item: unknown): ArchitectureFlow | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const title = asString(record.title);
  if (!id || !title || !Array.isArray(record.steps)) {
    return null;
  }
  const steps = record.steps
    .map((step) => {
      if (typeof step !== 'object' || step === null) {
        return null;
      }
      const entry = step as Record<string, unknown>;
      const nodeId = asString(entry.nodeId);
      const explanation = asString(entry.explanation);
      if (!nodeId || !explanation) {
        return null;
      }
      const edgeId = toOptionalString(entry.edgeId);
      return { nodeId, explanation, ...(edgeId ? { edgeId } : {}) };
    })
    .filter((step): step is NonNullable<typeof step> => step !== null);
  if (steps.length === 0) {
    return null;
  }
  const description = toOptionalString(record.description);
  return {
    id,
    title,
    steps,
    ...(description ? { description } : {}),
  };
}

function toArchitectureDiagram(item: unknown): ArchitectureDiagram | null {
  if (typeof item !== 'object' || item === null) {
    return null;
  }
  const record = item as Record<string, unknown>;
  const id = asString(record.id);
  const slug = asString(record.slug);
  const title = asString(record.title);
  if (!id || !slug || !title) {
    return null;
  }
  const type = ARCH_DIAGRAM_TYPE_SET.has(asString(record.type))
    ? (asString(record.type) as ArchitectureDiagram['type'])
    : 'custom';
  const visibility = DOC_VISIBILITY_SET.has(asString(record.visibility))
    ? (asString(record.visibility) as ArchitectureDiagram['visibility'])
    : 'public';
  const order = typeof record.order === 'number' ? record.order : undefined;
  const description = toOptionalString(record.description);
  const templateId = toOptionalString(record.templateId);
  const legend = Array.isArray(record.legend)
    ? asArray(record.legend, toArchitectureLegendItem)
    : [];
  const annotations = Array.isArray(record.annotations)
    ? asArray(record.annotations, toArchitectureAnnotation)
    : [];
  const flows = Array.isArray(record.flows)
    ? asArray(record.flows, toArchitectureFlow)
    : [];
  return {
    id,
    slug,
    title,
    type,
    visibility,
    nodes: Array.isArray(record.nodes)
      ? asArray(record.nodes, toArchitectureNode)
      : [],
    edges: Array.isArray(record.edges)
      ? asArray(record.edges, toArchitectureEdge)
      : [],
    ...(description ? { description } : {}),
    ...(order !== undefined ? { order } : {}),
    ...(templateId ? { templateId } : {}),
    ...(legend.length > 0 ? { legend } : {}),
    ...(annotations.length > 0 ? { annotations } : {}),
    ...(flows.length > 0 ? { flows } : {}),
  };
}

function toArchitectureProfile(value: unknown): ArchitectureProfile | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const visibility = DOC_VISIBILITY_SET.has(asString(record.visibility))
    ? (asString(record.visibility) as ArchitectureProfile['visibility'])
    : 'public';
  const style = ARCH_STYLE_SET.has(asString(record.style))
    ? (asString(record.style) as ArchitectureProfile['style'])
    : undefined;
  const complexity = PROJECT_COMPLEXITIES.includes(
    record.complexity as ProjectComplexity,
  )
    ? (record.complexity as ArchitectureProfile['complexity'])
    : undefined;
  const title = toOptionalString(record.title);
  const summary = toOptionalString(record.summary);
  const description = toOptionalString(record.description);
  const lastUpdated = toOptionalString(record.lastUpdated);
  const diagrams = Array.isArray(record.diagrams)
    ? asArray(record.diagrams, toArchitectureDiagram)
    : [];
  return {
    enabled: record.enabled === true,
    visibility,
    diagrams,
    ...(title ? { title } : {}),
    ...(summary ? { summary } : {}),
    ...(description ? { description } : {}),
    ...(style ? { style } : {}),
    ...(complexity ? { complexity } : {}),
    ...(lastUpdated ? { lastUpdated } : {}),
  };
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
    documentation: toDocumentation(doc.documentation),
    architecture: toArchitectureProfile(doc.architecture),
    seo: toSeo(doc.seo),
    internalNotes: typeof doc.internalNotes === 'string' ? doc.internalNotes : null,
    createdAt: asDate(doc.createdAt) ?? new Date(0),
    updatedAt: asDate(doc.updatedAt) ?? new Date(0),
  };
}
