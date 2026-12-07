import type { ProjectSeo } from './seo.entity.js';
import type { ProjectStory } from './story.entity.js';
import type { ProjectDocumentation } from './documentation.entity.js';
import type { ArchitectureProfile } from './architecture.entity.js';

export const PROJECT_CATEGORIES = [
  'personal',
  'client',
  'business',
  'experimental',
  'learning',
  'open-source',
] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const PROJECT_STATUSES = [
  'idea',
  'planning',
  'development',
  'completed',
  'live',
  'maintaining',
  'archived',
  'discontinued',
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_APPROACHES = [
  'coded',
  'ai-assisted',
  'vibe-coded',
  'hybrid',
] as const;
export type ProjectApproach = (typeof PROJECT_APPROACHES)[number];

export const PROJECT_COMPLEXITIES = ['simple', 'moderate', 'advanced'] as const;
export type ProjectComplexity = (typeof PROJECT_COMPLEXITIES)[number];

export const PROJECT_VISIBILITIES = ['private', 'unlisted', 'public'] as const;
export type ProjectVisibility = (typeof PROJECT_VISIBILITIES)[number];

export const PROJECT_PUBLICATION_STATES = ['draft', 'published', 'archived'] as const;
export type ProjectPublicationState = (typeof PROJECT_PUBLICATION_STATES)[number];

export const TECHNOLOGY_CATEGORIES = [
  'frontend',
  'backend',
  'database',
  'infrastructure',
  'tool',
  'design',
] as const;
export type TechnologyCategory = (typeof TECHNOLOGY_CATEGORIES)[number];

export const PROJECT_LINK_KINDS = ['live', 'source', 'docs', 'demo', 'other'] as const;
export type ProjectLinkKind = (typeof PROJECT_LINK_KINDS)[number];

export const PROJECT_SECTION_TYPES = [
  'rich-text',
  'gallery',
  'links',
  'quote',
  'custom',
] as const;
export type ProjectSectionType = (typeof PROJECT_SECTION_TYPES)[number];

export interface ProjectTechnology {
  name: string;
  category: TechnologyCategory;
}

export interface ProjectLink {
  label: string;
  url: string;
  kind: ProjectLinkKind;
}

export interface ProjectGalleryItem {
  url: string;
  alt: string;
  caption?: string | undefined;
  publicId?: string | undefined;
}

export interface ProjectSection {
  id: string;
  type: ProjectSectionType;
  title?: string | undefined;
  body?: string | undefined;
  links?: ProjectLink[] | undefined;
  images?: ProjectGalleryItem[] | undefined;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  category: ProjectCategory;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  publication: ProjectPublicationState;
  technologies: ProjectTechnology[];
  accentColor: string;
  isFeatured: boolean;
  displayOrder: number;
  approach?: ProjectApproach | null | undefined;
  complexity?: ProjectComplexity | null | undefined;
  publishedAt: Date | null;
  themeSlug: string | null;
  links: ProjectLink[];
  sections: ProjectSection[];
  story: ProjectStory | null;
  documentation: ProjectDocumentation | null;
  architecture: ArchitectureProfile | null;
  seo: ProjectSeo | null;
  internalNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}
