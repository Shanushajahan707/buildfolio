import type {
  ProjectCategory,
  ProjectStatus,
  ProjectTechnology,
  PublicProjectSummary,
  RelatedProject,
} from "@/types/project";
import type { TourAudience, TourDifficulty } from "@/types/tour";

export const DISCOVERY_CONTENT_TYPES = [
  "project",
  "learning-path",
  "guided-tour",
  "playground",
  "documentation",
  "architecture",
] as const;
export type DiscoveryContentType = (typeof DISCOVERY_CONTENT_TYPES)[number];

export const DISCOVERY_DIFFICULTY_LEVELS = [
  "simple",
  "moderate",
  "advanced",
  "beginner",
  "intermediate",
] as const;
export type DiscoveryDifficultyLevel =
  (typeof DISCOVERY_DIFFICULTY_LEVELS)[number];

export const DISCOVERY_PREFERENCE_VERSION = 1;

export const DISCOVERY_LIMITS = {
  maxTechnologies: 12,
  maxCategories: 6,
  maxDevelopmentApproaches: 4,
  maxDifficultyLevels: 5,
  maxTopics: 12,
  maxContentTypes: 6,
  maxExcludedProjectIds: 50,
} as const;

export interface VisitorDiscoveryInterests {
  technologies: string[];
  categories: ProjectCategory[];
  developmentApproaches: string[];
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

export const EMPTY_DISCOVERY_PREFERENCES: VisitorDiscoveryPreferences = {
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

export interface DiscoveryMetadata {
  technologies: { name: string; category: string; count: number }[];
  categories: { category: ProjectCategory; count: number }[];
  developmentApproaches: { approach: string; count: number }[];
  complexities: { complexity: string; count: number }[];
  difficulties: string[];
  contentTypes: DiscoveryContentType[];
  learningPathCategories: string[];
  limits: typeof DISCOVERY_LIMITS;
}

export interface RecommendationReason {
  code: string;
  label: string;
}

export interface RecommendedProject {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  shortDescription: string;
  category: ProjectCategory;
  status: ProjectStatus;
  technologies: ProjectTechnology[];
  accentColor: string;
  isFeatured: boolean;
  displayOrder: number;
  publishedAt: string | null;
  updatedAt?: string | null;
  reasons: RecommendationReason[];
  href: string;
}

export interface RecommendedLearningPath {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: {
    url: string;
    alt: string;
    caption: string | null;
    publicId: string | null;
  } | null;
  category: string | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  estimatedDurationMinutes: number | null;
  tags: string[];
  featured: boolean;
  publishedAt: string | null;
  reasons: RecommendationReason[];
  href: string;
}

export interface RecommendedResource {
  type: "guided-tour" | "playground" | "documentation" | "architecture";
  projectSlug: string;
  projectTitle: string;
  slug: string | null;
  title: string;
  description: string | null;
  href: string;
  reasons: RecommendationReason[];
}

export interface DiscoveryRecommendations {
  mode: "personalized" | "general";
  projects: RecommendedProject[];
  learningPaths: RecommendedLearningPath[];
  resources: RecommendedResource[];
}

export interface ProjectDiscoveryResources {
  tours: {
    slug: string;
    title: string;
    subtitle: string | null;
    difficulty: TourDifficulty;
    stepCount: number;
    href: string;
  }[];
  playgrounds: {
    slug: string;
    title: string;
    subtitle: string | null;
    playgroundType: string;
    moduleCount: number;
    href: string;
  }[];
  learningPaths: {
    slug: string;
    title: string;
    subtitle: string | null;
    difficulty: TourDifficulty;
    href: string;
  }[];
  documentation: { title: string | null; href: string } | null;
  architecture: { title: string | null; href: string } | null;
}

export interface ProjectDiscovery {
  project: PublicProjectSummary;
  relatedProjects: (RelatedProject & {
    reasons: RecommendationReason[];
    href: string;
  })[];
  resources: ProjectDiscoveryResources;
}

export interface LearningPathRelated {
  path: {
    slug: string;
    title: string;
    subtitle: string | null;
    description: string | null;
    coverImage: {
      url: string;
      alt: string;
      caption?: string;
      publicId?: string;
    } | null;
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
  };
  relatedPaths: RecommendedLearningPath[];
  projects: RecommendedProject[];
}
