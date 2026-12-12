import type { DocVisibility } from "@/types/documentation";
import type { ProjectGalleryItem, StorySectionKey } from "@/types/project";
import type { TourAudience, TourDifficulty, TourStepContent } from "@/types/tour";

export type LearningPathStatus = "draft" | "published" | "archived";

export type LearningItemType =
  | "project"
  | "project-story"
  | "documentation"
  | "architecture"
  | "guided-tour"
  | "playground"
  | "external-link"
  | "custom-content"
  | "knowledge-check"
  | "practical-exercise";

export type KnowledgeQuestionKind =
  | "single-choice"
  | "multiple-choice"
  | "true-false"
  | "short-text";

export type ExerciseCriterionKind =
  | "manual"
  | "resource-opened"
  | "tour-completed"
  | "playground-completed"
  | "knowledge-check-passed"
  | "reflection-answered";

export interface KnowledgeQuestionOption {
  id: string;
  label: string;
}

export interface KnowledgeQuestion {
  id: string;
  prompt: string;
  kind: KnowledgeQuestionKind;
  options: KnowledgeQuestionOption[];
  correctOptionIds: string[];
  acceptedAnswers: string[];
  explanation?: string;
  hint?: string;
  points: number;
}

export interface ExerciseCriterion {
  id: string;
  label: string;
  kind: ExerciseCriterionKind;
  required: boolean;
}

export type LearningResource =
  | { type: "project"; projectSlug: string }
  | { type: "project-story"; projectSlug: string; section?: StorySectionKey }
  | { type: "documentation"; projectSlug: string; pageSlug: string }
  | { type: "architecture"; projectSlug: string; diagramSlug?: string }
  | { type: "guided-tour"; projectSlug: string; tourSlug: string }
  | { type: "playground"; projectSlug: string; playgroundSlug: string }
  | { type: "external-link"; url: string; label?: string }
  | { type: "custom-content"; content: TourStepContent[] }
  | {
      type: "knowledge-check";
      questions: KnowledgeQuestion[];
      passScorePercent?: number;
    }
  | {
      type: "practical-exercise";
      projectSlug?: string;
      instructions: string;
      criteria: ExerciseCriterion[];
      reflectionPrompt?: string;
    };

export interface LearningPathItem {
  id: string;
  title: string;
  description?: string;
  type: LearningItemType;
  order: number;
  required: boolean;
  estimatedDurationMinutes?: number;
  resource: LearningResource;
  instructions?: string;
  completionCriteria?: string[];
}

export interface LearningPathSection {
  id: string;
  title: string;
  description?: string;
  order: number;
  items: LearningPathItem[];
}

export interface LearningPathSeo {
  title?: string;
  description?: string;
}

export interface LearningPath {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  coverImage?: ProjectGalleryItem;
  category?: string;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string;
  estimatedDurationMinutes?: number;
  visibility: DocVisibility;
  status: LearningPathStatus;
  featured: boolean;
  order: number;
  tags: string[];
  prerequisites: string[];
  objectives: string[];
  outcomes: string[];
  sections: LearningPathSection[];
  seo?: LearningPathSeo;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface LearningPathWrite {
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  coverImage?: ProjectGalleryItem;
  category?: string;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string;
  estimatedDurationMinutes?: number;
  visibility: DocVisibility;
  featured: boolean;
  order: number;
  tags: string[];
  prerequisites: string[];
  objectives: string[];
  outcomes: string[];
  sections: LearningPathSection[];
  seo?: LearningPathSeo;
}

export type LearningPathPatch = Partial<LearningPathWrite>;

export interface LearningPathReferenceIssue {
  sectionId: string;
  sectionTitle: string;
  itemId: string;
  itemTitle: string;
  message: string;
}

// ---- Public API DTOs (mirror backend public.dto.ts) ----

export interface PublicLearningPathImage {
  url: string;
  alt: string;
  caption: string | null;
  publicId: string | null;
}

export interface PublicLearningPathSummary {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicLearningPathImage | null;
  category: string | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  estimatedDurationMinutes: number | null;
  tags: string[];
  sectionCount: number;
  itemCount: number;
  featured: boolean;
  publishedAt: string | null;
}

export interface PublicLearningPathsListResponse {
  items: PublicLearningPathSummary[];
  categories: string[];
  total: number;
  page: number;
  totalPages: number;
}

export interface PublicKnowledgeQuestionOption {
  id: string;
  label: string;
}

/** Answer keys are intentionally absent — revealed only after submission. */
export interface PublicKnowledgeQuestion {
  id: string;
  prompt: string;
  kind: KnowledgeQuestionKind;
  options: PublicKnowledgeQuestionOption[];
  hint: string | null;
  points: number;
}

export interface PublicLearningItemResource {
  kind:
    | "link"
    | "custom-content"
    | "knowledge-check"
    | "practical-exercise";
  href: string | null;
  external: boolean;
  projectSlug: string | null;
  projectTitle: string | null;
  resourceTitle: string | null;
  content: TourStepContent[] | null;
  questions: PublicKnowledgeQuestion[] | null;
  passScorePercent: number | null;
  instructions: string | null;
  criteria: ExerciseCriterion[] | null;
  reflectionPrompt: string | null;
}

export interface PublicLearningPathItem {
  id: string;
  sectionId: string;
  title: string;
  description: string | null;
  type: LearningItemType;
  order: number;
  required: boolean;
  estimatedDurationMinutes: number | null;
  instructions: string | null;
  completionCriteria: string[];
  available: boolean;
  unavailableReason: string | null;
  resource: PublicLearningItemResource;
}

export interface PublicLearningPathSection {
  id: string;
  title: string;
  description: string | null;
  order: number;
  items: PublicLearningPathItem[];
}

export interface PublicLearningPathDetail {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicLearningPathImage | null;
  category: string | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  estimatedDurationMinutes: number | null;
  visibility: "public" | "unlisted";
  tags: string[];
  prerequisites: string[];
  objectives: string[];
  outcomes: string[];
  sectionCount: number;
  itemCount: number;
  sections: PublicLearningPathSection[];
  publishedAt: string | null;
}

export interface PublicLearningPathItemResult {
  pathSlug: string;
  item: PublicLearningPathItem;
}

export interface LearningAssessmentQuestionResult {
  questionId: string;
  correct: boolean;
  earnedPoints: number;
  maxPoints: number;
  correctOptionIds: string[] | null;
  explanation: string | null;
}

export interface LearningAssessmentResult {
  itemId: string;
  score: number;
  totalPoints: number;
  percent: number;
  passed: boolean;
  passScorePercent: number;
  results: LearningAssessmentQuestionResult[];
}
