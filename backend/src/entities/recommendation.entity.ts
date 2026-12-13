import type { ProjectApproach, ProjectCategory } from './project.entity.js';
import type { DocVisibility } from './documentation.entity.js';

/**
 * Phase 24 — personalized discovery & recommendation engine.
 *
 * Visitor preferences are anonymous, browser-local, and versioned. They are
 * validated server-side on every recommendation request; the client never
 * sends scores or raw MongoDB filters.
 */

export const DISCOVERY_PREFERENCE_VERSION = 1;

export const DISCOVERY_CONTENT_TYPES = [
  'project',
  'learning-path',
  'guided-tour',
  'playground',
  'documentation',
  'architecture',
] as const;
export type DiscoveryContentType = (typeof DISCOVERY_CONTENT_TYPES)[number];

/**
 * Difficulty preferences accept both vocabularies already present in the
 * domain: project `complexity` values and tour/path/playground `difficulty`
 * values. Each resource type only matches against its own field.
 */
export const DISCOVERY_DIFFICULTY_LEVELS = [
  'simple',
  'moderate',
  'advanced',
  'beginner',
  'intermediate',
] as const;
export type DiscoveryDifficultyLevel =
  (typeof DISCOVERY_DIFFICULTY_LEVELS)[number];

export const DISCOVERY_LIMITS = {
  maxTechnologies: 12,
  maxCategories: 6,
  maxDevelopmentApproaches: 4,
  maxDifficultyLevels: 5,
  maxTopics: 12,
  maxContentTypes: 6,
  maxExcludedProjectIds: 50,
  technologyMaxLength: 80,
  topicMaxLength: 80,
  maxRecentSlugs: 5,
  maxRecommendedProjects: 12,
  maxRecommendedLearningPaths: 8,
  maxRecommendedResources: 8,
} as const;

export interface VisitorDiscoveryInterests {
  technologies: string[];
  categories: ProjectCategory[];
  developmentApproaches: ProjectApproach[];
  difficultyLevels: DiscoveryDifficultyLevel[];
  topics: string[];
}

export interface VisitorDiscoveryPreferences {
  version: number;
  interests: VisitorDiscoveryInterests;
  preferredContentTypes: DiscoveryContentType[];
  excludedProjectIds: string[];
  updatedAt: string;
}

export const EMPTY_VISITOR_DISCOVERY_PREFERENCES: VisitorDiscoveryPreferences = {
  version: DISCOVERY_PREFERENCE_VERSION,
  interests: {
    technologies: [],
    categories: [],
    developmentApproaches: [],
    difficultyLevels: [],
    topics: [],
  },
  preferredContentTypes: [],
  excludedProjectIds: [],
  updatedAt: new Date(0).toISOString(),
};

export function hasDiscoveryPreferences(
  preferences: VisitorDiscoveryPreferences,
): boolean {
  const interests = preferences.interests;
  return (
    interests.technologies.length > 0 ||
    interests.categories.length > 0 ||
    interests.developmentApproaches.length > 0 ||
    interests.difficultyLevels.length > 0 ||
    interests.topics.length > 0 ||
    preferences.preferredContentTypes.length > 0
  );
}

export const RECOMMENDATION_REASON_CODES = [
  'technology_match',
  'category_match',
  'topic_match',
  'approach_match',
  'difficulty_match',
  'content_type_match',
  'related_resource',
  'featured',
  'editor_selected',
] as const;
export type RecommendationReasonCode =
  (typeof RECOMMENDATION_REASON_CODES)[number];

export interface RecommendationReason {
  code: RecommendationReasonCode;
  label: string;
}

/**
 * Configurable scoring weights. Raw points sum to at most 100 before the
 * optional context `relatedBoost`, which is clamped so final scores stay in
 * the 0–100 range.
 */
export interface RecommendationWeights {
  technology: number;
  category: number;
  topic: number;
  approach: number;
  difficulty: number;
  contentType: number;
  featured: number;
  editorSelected: number;
  relatedBoost: number;
}

export const DEFAULT_RECOMMENDATION_WEIGHTS: RecommendationWeights = {
  technology: 30,
  category: 20,
  topic: 15,
  approach: 10,
  difficulty: 10,
  contentType: 10,
  featured: 5,
  editorSelected: 8,
  relatedBoost: 12,
};

export interface DiscoveryLimits {
  projectsPerSection: number;
  learningPathsPerSection: number;
  resourcesPerSection: number;
  minScore: number;
}

export const DEFAULT_DISCOVERY_LIMITS: DiscoveryLimits = {
  projectsPerSection: 8,
  learningPathsPerSection: 6,
  resourcesPerSection: 6,
  minScore: 10,
};

export interface DiscoveryConfig {
  weights: RecommendationWeights;
  limits: DiscoveryLimits;
  updatedAt: Date;
}

export const DISCOVERY_OVERRIDE_RESOURCE_TYPES = [
  'project',
  'learning-path',
] as const;
export type DiscoveryOverrideResourceType =
  (typeof DISCOVERY_OVERRIDE_RESOURCE_TYPES)[number];

export interface DiscoveryOverride {
  resourceType: DiscoveryOverrideResourceType;
  slug: string;
  excluded: boolean;
  pinned: boolean;
  /** Higher priority surfaces the resource earlier among equal scores. */
  priority: number;
  updatedAt: Date;
}

export type { DocVisibility };
