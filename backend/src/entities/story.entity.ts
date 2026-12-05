import type { ProjectGalleryItem, ProjectLink, ProjectTechnology } from './project.entity.js';

export const MILESTONE_CATEGORIES = [
  'idea',
  'research',
  'design',
  'backend',
  'frontend',
  'testing',
  'deployment',
  'update',
  'other',
] as const;
export type MilestoneCategory = (typeof MILESTONE_CATEGORIES)[number];

export const MILESTONE_STATUSES = ['completed', 'in-progress', 'planned'] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export const STORY_SECTION_KEYS = [
  'journey',
  'timeline',
  'architecture',
  'blocks',
  'metrics',
  'versions',
] as const;
export type StorySectionKey = (typeof STORY_SECTION_KEYS)[number];

export const CALLOUT_TONES = ['info', 'success', 'warning', 'danger'] as const;
export type CalloutTone = (typeof CALLOUT_TONES)[number];

export const STORY_BLOCK_TYPES = [
  'text',
  'heading',
  'image',
  'gallery',
  'video',
  'code',
  'quote',
  'callout',
  'timeline',
  'architecture',
  'feature',
  'comparison',
  'link',
] as const;
export type StoryBlockType = (typeof STORY_BLOCK_TYPES)[number];

export interface ProjectMilestone {
  id: string;
  title: string;
  description?: string | undefined;
  date?: string | null | undefined;
  category: MilestoneCategory;
  status: MilestoneStatus;
  technologies?: ProjectTechnology[] | undefined;
  images?: ProjectGalleryItem[] | undefined;
  links?: ProjectLink[] | undefined;
}

export interface ProjectArchitecture {
  overview?: string | undefined;
  frontend?: string | undefined;
  backend?: string | undefined;
  database?: string | undefined;
  authentication?: string | undefined;
  apiCommunication?: string | undefined;
  integrations?: string | undefined;
  deployment?: string | undefined;
  diagrams?: ProjectGalleryItem[] | undefined;
}

export interface ProjectJourney {
  inspiration?: string | undefined;
  problem?: string | undefined;
  technologyChoice?: string | undefined;
  approach?: string | undefined;
  challenges?: string | undefined;
  solutions?: string | undefined;
  learnings?: string | undefined;
  improvements?: string | undefined;
}

export interface ProjectMetric {
  id: string;
  label: string;
  value: string;
  description?: string | undefined;
}

export interface ProjectVersion {
  id: string;
  version: string;
  title: string;
  description?: string | undefined;
  releaseDate?: string | null | undefined;
  features?: string[] | undefined;
  improvements?: string[] | undefined;
  bugFixes?: string[] | undefined;
  media?: ProjectGalleryItem[] | undefined;
}

export interface StoryTimelineItem {
  id?: string | undefined;
  title: string;
  description?: string | undefined;
  date?: string | null | undefined;
}

export interface StoryArchitectureItem {
  id?: string | undefined;
  label: string;
  description?: string | undefined;
}

export interface StoryComparisonColumn {
  title: string;
  items: string[];
}

interface StoryBlockBase {
  id: string;
  title?: string | undefined;
}

export type StoryBlock = StoryBlockBase &
  (
    | { type: 'text'; text: string }
    | { type: 'heading'; text: string; level?: 2 | 3 | 4 | undefined }
    | { type: 'image'; image: ProjectGalleryItem }
    | { type: 'gallery'; images: ProjectGalleryItem[] }
    | { type: 'video'; url: string; caption?: string | undefined }
    | { type: 'code'; code: string; language?: string | undefined; caption?: string | undefined }
    | { type: 'quote'; text: string; author?: string | undefined; source?: string | undefined }
    | { type: 'callout'; text: string; tone?: CalloutTone | undefined }
    | { type: 'timeline'; items: StoryTimelineItem[] }
    | {
        type: 'architecture';
        overview?: string | undefined;
        items?: StoryArchitectureItem[] | undefined;
        diagrams?: ProjectGalleryItem[] | undefined;
      }
    | {
        type: 'feature';
        heading: string;
        description?: string | undefined;
        media?: ProjectGalleryItem | undefined;
      }
    | { type: 'comparison'; columns: StoryComparisonColumn[] }
    | { type: 'link'; label: string; url: string; description?: string | undefined }
  );

export interface ProjectStory {
  sectionOrder?: StorySectionKey[] | undefined;
  hiddenSections?: StorySectionKey[] | undefined;
  timeline?: ProjectMilestone[] | undefined;
  architecture?: ProjectArchitecture | undefined;
  journey?: ProjectJourney | undefined;
  metrics?: ProjectMetric[] | undefined;
  versions?: ProjectVersion[] | undefined;
  blocks?: StoryBlock[] | undefined;
}
