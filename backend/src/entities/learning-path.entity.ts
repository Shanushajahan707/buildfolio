import type { DocVisibility } from './documentation.entity.js';
import type { ProjectGalleryItem } from './project.entity.js';
import type { StorySectionKey } from './story.entity.js';
import type { TourAudience, TourDifficulty } from './tour.entity.js';
import type { TourStepContent } from './tour.entity.js';

export const LEARNING_PATH_STATUSES = [
  'draft',
  'published',
  'archived',
] as const;
export type LearningPathStatus = (typeof LEARNING_PATH_STATUSES)[number];

export const LEARNING_ITEM_TYPES = [
  'project',
  'project-story',
  'documentation',
  'architecture',
  'guided-tour',
  'playground',
  'external-link',
  'custom-content',
  'knowledge-check',
  'practical-exercise',
] as const;
export type LearningItemType = (typeof LEARNING_ITEM_TYPES)[number];

export const KNOWLEDGE_QUESTION_KINDS = [
  'single-choice',
  'multiple-choice',
  'true-false',
  'short-text',
] as const;
export type KnowledgeQuestionKind =
  (typeof KNOWLEDGE_QUESTION_KINDS)[number];

export const EXERCISE_CRITERION_KINDS = [
  'manual',
  'resource-opened',
  'tour-completed',
  'playground-completed',
  'knowledge-check-passed',
  'reflection-answered',
] as const;
export type ExerciseCriterionKind =
  (typeof EXERCISE_CRITERION_KINDS)[number];

export const LEARNING_PATH_LIMITS = {
  maxLearningPaths: 100,
  maxSectionsPerPath: 30,
  maxItemsPerSection: 50,
  maxItemsPerPath: 300,
  maxQuestionsPerCheck: 30,
  maxOptionsPerQuestion: 8,
  maxCriteriaPerExercise: 12,
  maxContentBlocksPerItem: 20,
  titleMaxLength: 160,
  subtitleMaxLength: 240,
  descriptionMaxLength: 4000,
  sectionTitleMaxLength: 160,
  sectionDescriptionMaxLength: 1000,
  itemTitleMaxLength: 200,
  itemDescriptionMaxLength: 2000,
  instructionsMaxLength: 8000,
  questionPromptMaxLength: 1000,
  optionLabelMaxLength: 500,
  explanationMaxLength: 2000,
  hintMaxLength: 500,
  acceptedAnswerMaxLength: 500,
  maxTags: 20,
  maxPrerequisites: 20,
  maxObjectives: 30,
  maxOutcomes: 30,
  tagMaxLength: 60,
  listItemMaxLength: 500,
  maxEstimatedDurationMinutes: 24 * 60,
  maxPointsPerQuestion: 100,
} as const;

export interface KnowledgeQuestionOption {
  id: string;
  label: string;
}

/**
 * A knowledge-check question. `correctOptionIds` / `acceptedAnswers` are
 * answer keys: they are stored server-side, stripped from public DTOs, and
 * only revealed through the assessment submit endpoint after submission.
 */
export interface KnowledgeQuestion {
  id: string;
  prompt: string;
  kind: KnowledgeQuestionKind;
  options: KnowledgeQuestionOption[];
  correctOptionIds: string[];
  /** Lowercased normalized accepted answers for `short-text` questions. */
  acceptedAnswers: string[];
  explanation?: string | undefined;
  hint?: string | undefined;
  points: number;
}

export interface ExerciseCriterion {
  id: string;
  label: string;
  kind: ExerciseCriterionKind;
  required: boolean;
}

/**
 * A strongly typed reference to an existing project-scoped resource, an
 * external URL, inline structured content, a knowledge check, or a
 * practical exercise. `project`/`project-story`/`documentation`/`architecture`
 * targets resolve against live project data; references are validated before
 * a path is published.
 */
export type LearningResource =
  | { type: 'project'; projectSlug: string }
  | {
      type: 'project-story';
      projectSlug: string;
      section?: StorySectionKey | undefined;
    }
  | { type: 'documentation'; projectSlug: string; pageSlug: string }
  | {
      type: 'architecture';
      projectSlug: string;
      diagramSlug?: string | undefined;
    }
  | { type: 'guided-tour'; projectSlug: string; tourSlug: string }
  | { type: 'playground'; projectSlug: string; playgroundSlug: string }
  | { type: 'external-link'; url: string; label?: string | undefined }
  | { type: 'custom-content'; content: TourStepContent[] }
  | {
      type: 'knowledge-check';
      questions: KnowledgeQuestion[];
      passScorePercent?: number | undefined;
    }
  | {
      type: 'practical-exercise';
      projectSlug?: string | undefined;
      instructions: string;
      criteria: ExerciseCriterion[];
      reflectionPrompt?: string | undefined;
    };

export interface LearningPathItem {
  id: string;
  title: string;
  description?: string | undefined;
  type: LearningItemType;
  order: number;
  required: boolean;
  estimatedDurationMinutes?: number | undefined;
  resource: LearningResource;
  instructions?: string | undefined;
  completionCriteria?: string[] | undefined;
}

export interface LearningPathSection {
  id: string;
  title: string;
  description?: string | undefined;
  order: number;
  items: LearningPathItem[];
}

export interface LearningPathSeo {
  title?: string | undefined;
  description?: string | undefined;
}

export interface LearningPath {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | undefined;
  description?: string | undefined;
  coverImage?: ProjectGalleryItem | undefined;
  category?: string | undefined;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string | undefined;
  estimatedDurationMinutes?: number | undefined;
  visibility: DocVisibility;
  status: LearningPathStatus;
  featured: boolean;
  order: number;
  tags: string[];
  prerequisites: string[];
  objectives: string[];
  outcomes: string[];
  sections: LearningPathSection[];
  seo?: LearningPathSeo | undefined;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
}

export interface LearningPathWrite {
  slug: string;
  title: string;
  subtitle?: string | undefined;
  description?: string | undefined;
  coverImage?: ProjectGalleryItem | undefined;
  category?: string | undefined;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string | undefined;
  estimatedDurationMinutes?: number | undefined;
  visibility: DocVisibility;
  featured: boolean;
  order: number;
  tags: string[];
  prerequisites: string[];
  objectives: string[];
  outcomes: string[];
  sections: LearningPathSection[];
  seo?: LearningPathSeo | undefined;
}

export type LearningPathPatch = {
  [K in keyof LearningPathWrite]?: LearningPathWrite[K] | undefined;
};
