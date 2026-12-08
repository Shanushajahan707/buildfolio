import type { DocVisibility } from './documentation.entity.js';
import type { ProjectGalleryItem } from './project.entity.js';
import type { CalloutTone, StorySectionKey } from './story.entity.js';

export const TOUR_DIFFICULTIES = [
  'beginner',
  'intermediate',
  'advanced',
] as const;
export type TourDifficulty = (typeof TOUR_DIFFICULTIES)[number];

export const TOUR_AUDIENCES = [
  'general',
  'developer',
  'technical',
  'recruiter',
  'custom',
] as const;
export type TourAudience = (typeof TOUR_AUDIENCES)[number];

export const TOUR_STATUSES = ['draft', 'published', 'archived'] as const;
export type TourStatus = (typeof TOUR_STATUSES)[number];

export const TOUR_TARGET_TYPES = [
  'project-overview',
  'story-section',
  'story-block',
  'documentation-page',
  'documentation-block',
  'architecture-diagram',
  'architecture-node',
  'architecture-flow',
  'api-endpoint',
  'monitoring-status',
  'external-link',
  'custom-content',
] as const;
export type TourTargetType = (typeof TOUR_TARGET_TYPES)[number];

export const TOUR_COMPLETION_MODES = ['manual', 'auto'] as const;
export type TourCompletionMode = (typeof TOUR_COMPLETION_MODES)[number];

export const TOUR_STEP_CONTENT_TYPES = [
  'text',
  'image',
  'video',
  'code',
  'callout',
  'checklist',
  'link',
] as const;
export type TourStepContentType = (typeof TOUR_STEP_CONTENT_TYPES)[number];

export const TOUR_LIMITS = {
  maxToursPerProject: 20,
  maxStepsPerTour: 50,
  maxContentBlocksPerStep: 10,
  titleMaxLength: 160,
  subtitleMaxLength: 240,
  descriptionMaxLength: 2000,
  stepTitleMaxLength: 160,
  stepDescriptionMaxLength: 4000,
  textMaxLength: 8000,
  codeMaxLength: 20000,
  checklistMaxItems: 20,
  checklistItemMaxLength: 300,
  maxEstimatedDurationMinutes: 24 * 60,
} as const;

/**
 * A tour step target is a strongly typed reference to an existing project
 * resource. References are validated against the owning project before a
 * tour is published; drafts may contain incomplete references.
 */
export type TourTarget =
  | { type: 'project-overview' }
  | { type: 'story-section'; section: StorySectionKey }
  | { type: 'story-block'; blockId: string }
  | { type: 'documentation-page'; pageSlug: string }
  | { type: 'documentation-block'; pageSlug: string; blockId: string }
  | { type: 'architecture-diagram'; diagramSlug: string }
  | { type: 'architecture-node'; diagramSlug: string; nodeId: string }
  | { type: 'architecture-flow'; diagramSlug: string; flowId: string }
  | { type: 'api-endpoint'; endpointId: string }
  | { type: 'monitoring-status' }
  | { type: 'external-link'; url: string }
  | { type: 'custom-content' };

interface TourStepContentBase {
  id: string;
}

export type TourStepContent = TourStepContentBase &
  (
    | { type: 'text'; text: string }
    | { type: 'image'; image: ProjectGalleryItem }
    | { type: 'video'; url: string; caption?: string | undefined }
    | {
        type: 'code';
        code: string;
        language?: string | undefined;
        caption?: string | undefined;
      }
    | { type: 'callout'; text: string; tone?: CalloutTone | undefined }
    | { type: 'checklist'; items: string[] }
    | {
        type: 'link';
        label: string;
        url: string;
        description?: string | undefined;
      }
  );

export interface TourStep {
  id: string;
  title: string;
  description?: string | undefined;
  estimatedDurationMinutes?: number | undefined;
  order: number;
  content: TourStepContent[];
  target: TourTarget;
  completionMode: TourCompletionMode;
  optional: boolean;
  visibility: DocVisibility;
}

export interface ProjectTour {
  id: string;
  projectId: string;
  projectSlug: string;
  slug: string;
  title: string;
  subtitle?: string | undefined;
  description?: string | undefined;
  coverImage?: ProjectGalleryItem | undefined;
  estimatedDurationMinutes?: number | undefined;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string | undefined;
  visibility: DocVisibility;
  status: TourStatus;
  featured: boolean;
  order: number;
  steps: TourStep[];
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
}

export interface ProjectTourWrite {
  slug: string;
  title: string;
  subtitle?: string | undefined;
  description?: string | undefined;
  coverImage?: ProjectGalleryItem | undefined;
  estimatedDurationMinutes?: number | undefined;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string | undefined;
  visibility: DocVisibility;
  featured: boolean;
  order: number;
  steps: TourStep[];
}

export type ProjectTourPatch = {
  [K in keyof ProjectTourWrite]?: ProjectTourWrite[K] | undefined;
};
