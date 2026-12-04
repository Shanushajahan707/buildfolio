import type { Document, ObjectId } from 'mongodb';
import type {
  Project,
  ProjectCategory,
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
    themeSlug: typeof doc.themeSlug === 'string' ? doc.themeSlug : null,
    links: asArray(doc.links, toLink),
    sections: asArray(doc.sections, toSection),
    internalNotes: typeof doc.internalNotes === 'string' ? doc.internalNotes : null,
    createdAt: asDate(doc.createdAt) ?? new Date(0),
    updatedAt: asDate(doc.updatedAt) ?? new Date(0),
  };
}
