import type {
  ProjectApproach,
  ProjectCategory,
  ProjectComplexity,
  ProjectLink,
  ProjectSection,
  ProjectStatus,
  ProjectTechnology,
} from './project.entity.js';
import type { ProjectStory } from './story.entity.js';
import type { ResolvedProjectSeo } from './seo.entity.js';
import type { ThemeTokens } from './theme.entity.js';
import type { QuestionInputType } from './question.entity.js';
import type {
  DiscussionCategory,
  FeedbackCategory,
  FeedbackStatus,
} from './community.entity.js';
import type {
  ApiMethod,
  ApiParameterType,
  DocBlock,
  DocPageStatus,
  DocVisibility,
  JsonValue,
} from './documentation.entity.js';
import type {
  ArchitectureCardinality,
  ArchitectureDiagramType,
  ArchitectureEdgeDirection,
  ArchitectureNodeCategory,
  ArchitectureNodeField,
  ArchitectureRelationshipType,
  ArchitectureStyle,
  JsonMetadataValue,
} from './architecture.entity.js';
import type { StoryBlockType, StorySectionKey } from './story.entity.js';
import type {
  TourAudience,
  TourCompletionMode,
  TourDifficulty,
  TourStepContent,
  TourTarget,
} from './tour.entity.js';
import type {
  PlaygroundModuleConfig,
  PlaygroundModuleType,
  PlaygroundType,
} from './playground.entity.js';
import type {
  ExerciseCriterion,
  KnowledgeQuestionKind,
  LearningItemType,
} from './learning-path.entity.js';

export interface PublicProjectSummaryDto {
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
  updatedAt: string | null;
}

export interface PublicProjectAnswerDto {
  questionKey: string;
  label: string;
  value: string;
}

export interface PublicProjectDocsSummaryDto {
  title: string | null;
}

export interface PublicProjectArchitectureSummaryDto {
  title: string | null;
}

export interface PublicProjectDetailDto extends PublicProjectSummaryDto {
  fullDescription: string;
  links: ProjectLink[];
  sections: ProjectSection[];
  story: ProjectStory | null;
  documentation: PublicProjectDocsSummaryDto | null;
  architecture: PublicProjectArchitectureSummaryDto | null;
  seo: ResolvedProjectSeo;
  answers: PublicProjectAnswerDto[];
  theme: PublicThemeDto | null;
}

export interface PublicProjectListDto {
  items: PublicProjectSummaryDto[];
  nextCursor: string | null;
}

export interface PublicProjectCategoryDto {
  category: ProjectCategory;
  count: number;
}

export interface PublicProjectTechnologyDto {
  name: string;
  category: string;
  count: number;
}

export interface ExploreProjectListDto {
  items: PublicProjectSummaryDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  nextCursor: string | null;
}

export interface PublicProjectSuggestionDto {
  slug: string;
  title: string;
  tagline: string;
}

export interface PublicProjectSuggestionListDto {
  items: PublicProjectSuggestionDto[];
}

export interface DiscoveryStatusFacetDto {
  status: ProjectStatus;
  count: number;
}

export interface DiscoveryApproachFacetDto {
  approach: ProjectApproach;
  count: number;
}

export interface DiscoveryComplexityFacetDto {
  complexity: ProjectComplexity;
  count: number;
}

export interface DiscoveryYearFacetDto {
  year: number;
  count: number;
}

export interface DiscoveryFacetsDto {
  technologies: PublicProjectTechnologyDto[];
  categories: PublicProjectCategoryDto[];
  statuses: DiscoveryStatusFacetDto[];
  approaches: DiscoveryApproachFacetDto[];
  complexities: DiscoveryComplexityFacetDto[];
  years: DiscoveryYearFacetDto[];
}

export interface PublicTechnologyDetailDto {
  name: string;
  count: number;
  categories: PublicProjectCategoryDto[];
  relatedTechnologies: PublicProjectTechnologyDto[];
  projects: PublicProjectSummaryDto[];
  page: number;
  totalPages: number;
}

export interface RelatedProjectDto extends PublicProjectSummaryDto {
  sharedTechnologies: string[];
}

export interface RelatedProjectsDto {
  items: RelatedProjectDto[];
}

export interface PublicProjectCompareDto extends PublicProjectSummaryDto {
  links: ProjectLink[];
  approach: ProjectApproach | null;
  complexity: ProjectComplexity | null;
  updatedAt: string | null;
}

export interface PublicThemeDto {
  slug: string;
  name: string;
  description: string | null;
  tokens: ThemeTokens;
  version: number;
  publishedAt: string | null;
}

export interface PublicQuestionTemplateDto {
  key: string;
  label: string;
  prompt: string;
  inputType: QuestionInputType;
  options: string[];
  required: boolean;
}

export interface PublicFeedbackDto {
  id: string;
  projectSlug: string;
  category: FeedbackCategory;
  title: string;
  content: string;
  authorName: string;
  status: FeedbackStatus;
  adminResponse: string | null;
  adminResponseAt: string | null;
  voteCount: number;
  viewerVoted: boolean;
  canVote: boolean;
  pinned: boolean;
  viewerIsAuthor: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicFeedbackListDto {
  items: PublicFeedbackDto[];
  total: number;
  page: number;
  totalPages: number;
}

export interface PublicDiscussionDto {
  id: string;
  projectSlug: string;
  category: DiscussionCategory;
  title: string;
  content: string;
  authorName: string;
  pinned: boolean;
  locked: boolean;
  replyCount: number;
  viewerIsAuthor: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicDiscussionListDto {
  items: PublicDiscussionDto[];
  total: number;
  page: number;
  totalPages: number;
}

export interface PublicReplyDto {
  id: string;
  discussionId: string;
  content: string;
  authorName: string;
  isAdminReply: boolean;
  viewerIsAuthor: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicDiscussionDetailDto extends PublicDiscussionDto {
  replies: PublicReplyDto[];
}

export interface PublicAppreciationDto {
  count: number;
  appreciated: boolean;
}

export interface PublicDocsNavPageDto {
  slug: string;
  title: string;
  description: string | null;
  visibility: DocVisibility;
}

export interface PublicDocsNavGroupDto {
  id: string;
  title: string;
  description: string | null;
  pages: PublicDocsNavPageDto[];
}

export interface PublicApiParameterDto {
  id: string;
  name: string;
  location: 'path' | 'query' | 'header';
  description: string | null;
  required: boolean;
  type: ApiParameterType | null;
  example: string | null;
}

export interface PublicApiResponseDto {
  status: number;
  description: string | null;
  body: JsonValue | null;
}

export interface PublicApiEndpointDto {
  id: string;
  group: string;
  name: string;
  description: string | null;
  method: ApiMethod;
  path: string;
  authenticationRequired: boolean;
  deprecated: boolean;
  tags: string[];
  parameters: PublicApiParameterDto[];
  requestBodyDescription: string | null;
  exampleRequest: JsonValue | null;
  exampleResponse: JsonValue | null;
  responses: PublicApiResponseDto[];
  executable: boolean;
}

export interface PublicApiEnvironmentDto {
  id: string;
  name: string;
  baseUrl: string;
  description: string | null;
  isDefault: boolean;
}

export interface PublicApiDocsDto {
  enabled: boolean;
  title: string | null;
  description: string | null;
  baseUrl: string | null;
  authentication: string | null;
  securityNotes: string | null;
  globalHeaders: { name: string; value: string }[];
  environments: PublicApiEnvironmentDto[];
  endpoints: PublicApiEndpointDto[];
}

export interface PublicDocsIndexDto {
  projectSlug: string;
  projectTitle: string;
  title: string;
  description: string | null;
  introduction: string | null;
  version: string | null;
  lastUpdated: string | null;
  estimatedReadingTime: number | null;
  visibility: DocVisibility;
  groups: PublicDocsNavGroupDto[];
  api: PublicApiDocsDto | null;
}

export interface PublicDocsPageDto {
  projectSlug: string;
  projectTitle: string;
  groupId: string;
  groupTitle: string;
  slug: string;
  title: string;
  description: string | null;
  status: DocPageStatus;
  visibility: DocVisibility;
  content: DocBlock[];
  previous: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
  docs: {
    title: string;
    version: string | null;
    visibility: DocVisibility;
  };
  api: PublicApiDocsDto | null;
}

export interface PublicDocsSearchResultDto {
  pageSlug: string;
  pageTitle: string;
  groupTitle: string;
  excerpt: string;
}

export interface PublicDocsSearchDto {
  items: PublicDocsSearchResultDto[];
}

export interface PublicArchitectureOverviewDto {
  title: string | null;
  summary: string | null;
  description: string | null;
  style: ArchitectureStyle | null;
  complexity: ProjectComplexity | null;
  lastUpdated: string | null;
  visibility: DocVisibility;
}

export interface PublicArchitectureDiagramSummaryDto {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  type: ArchitectureDiagramType;
  order: number | null;
  visibility: DocVisibility;
  nodeCount: number;
  edgeCount: number;
  flowCount: number;
}

export interface PublicArchitectureIndexDto {
  projectSlug: string;
  projectTitle: string;
  overview: PublicArchitectureOverviewDto;
  diagrams: PublicArchitectureDiagramSummaryDto[];
}

export interface PublicArchitectureNodeDto {
  id: string;
  label: string;
  description: string | null;
  category: ArchitectureNodeCategory;
  technology: string | null;
  icon: string | null;
  image: {
    url: string;
    alt: string;
    caption: string | null;
    publicId: string | null;
  } | null;
  position: { x: number; y: number };
  metadata: { [key: string]: JsonMetadataValue } | null;
  docPageSlug: string | null;
  apiEndpointId: string | null;
  fields: ArchitectureNodeField[] | null;
  visibility: DocVisibility;
}

export interface PublicArchitectureEdgeDto {
  id: string;
  source: string;
  target: string;
  label: string | null;
  type: ArchitectureRelationshipType;
  direction: ArchitectureEdgeDirection;
  animated: boolean;
  description: string | null;
  cardinality: ArchitectureCardinality | null;
}

export interface PublicArchitectureLegendItemDto {
  id: string;
  label: string;
  color: string | null;
  description: string | null;
}

export interface PublicArchitectureAnnotationDto {
  id: string;
  text: string;
  nodeId: string | null;
}

export interface PublicArchitectureFlowStepDto {
  nodeId: string;
  edgeId: string | null;
  explanation: string;
}

export interface PublicArchitectureFlowDto {
  id: string;
  title: string;
  description: string | null;
  steps: PublicArchitectureFlowStepDto[];
}

export interface PublicArchitectureDiagramDto {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  type: ArchitectureDiagramType;
  order: number | null;
  visibility: DocVisibility;
  nodes: PublicArchitectureNodeDto[];
  edges: PublicArchitectureEdgeDto[];
  legend: PublicArchitectureLegendItemDto[];
  annotations: PublicArchitectureAnnotationDto[];
  flows: PublicArchitectureFlowDto[];
}

export interface PublicArchitectureDiagramPageDto {
  projectSlug: string;
  projectTitle: string;
  overview: PublicArchitectureOverviewDto;
  diagram: PublicArchitectureDiagramDto;
  previous: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}

// ----- Phase 19: public monitoring / status DTOs -----

export type PublicMonitoringHealthStatus =
  | 'operational'
  | 'degraded'
  | 'down'
  | 'unknown'
  | 'maintenance';

export interface PublicMonitoringAvailabilityDto {
  uptimePercent: number | null;
  measuredDays: number;
  totalDays: number;
}

export interface PublicMonitoringResourceDto {
  id: string;
  name: string;
  type: string;
  group: string | null;
  status: PublicMonitoringHealthStatus;
  lastCheckedAt: string | null;
  lastResponseTimeMs: number | null;
  availability: {
    day: PublicMonitoringAvailabilityDto;
    week: PublicMonitoringAvailabilityDto;
    month: PublicMonitoringAvailabilityDto;
  };
  history: PublicMonitoringDayDto[];
}

export interface PublicMonitoringIncidentDto {
  id: string;
  title: string;
  publicDescription: string;
  status: 'investigating' | 'identified' | 'monitoring' | 'resolved';
  severity: 'minor' | 'major' | 'critical';
  startedAt: string;
  resolvedAt: string | null;
}

export interface PublicProjectStatusDto {
  projectSlug: string;
  projectTitle: string;
  overallStatus: PublicMonitoringHealthStatus;
  monitored: boolean;
  generatedAt: string;
  resources: PublicMonitoringResourceDto[];
  incidents: PublicMonitoringIncidentDto[];
}

export interface PublicStatusProjectDto {
  slug: string;
  title: string;
  overallStatus: PublicMonitoringHealthStatus;
  lastCheckedAt: string | null;
}

export interface PublicStatusOverviewDto {
  generatedAt: string;
  projects: PublicStatusProjectDto[];
}

export interface PublicMonitoringDayDto {
  date: string;
  uptimePercent: number | null;
  avgResponseTimeMs: number | null;
  maxResponseTimeMs: number | null;
  checks: number;
}

// ----- Phase 20: guided project tours -----

export interface PublicTourImageDto {
  url: string;
  alt: string;
  caption: string | null;
  publicId: string | null;
}

export interface PublicTourSummaryDto {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicTourImageDto | null;
  estimatedDurationMinutes: number | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  stepCount: number;
  featured: boolean;
}

export type PublicTourStepPreviewDto =
  | { kind: 'project-overview' }
  | { kind: 'story-section'; section: StorySectionKey }
  | {
      kind: 'story-block';
      blockId: string;
      blockType: StoryBlockType;
      title: string | null;
    }
  | {
      kind: 'documentation-page';
      pageSlug: string;
      pageTitle: string;
      description: string | null;
      excerpt: string | null;
    }
  | {
      kind: 'documentation-block';
      pageSlug: string;
      pageTitle: string;
      blockId: string;
      blockTitle: string | null;
      blockType: string;
    }
  | {
      kind: 'architecture-diagram';
      diagramSlug: string;
      title: string;
      description: string | null;
      diagramType: ArchitectureDiagramType;
    }
  | {
      kind: 'architecture-node';
      diagramSlug: string;
      nodeId: string;
      label: string;
      description: string | null;
      technology: string | null;
      category: ArchitectureNodeCategory;
      relatedEdges: { id: string; direction: 'in' | 'out' | 'both'; type: ArchitectureRelationshipType }[];
    }
  | {
      kind: 'architecture-flow';
      diagramSlug: string;
      flowId: string;
      title: string;
      description: string | null;
      stepCount: number;
    }
  | {
      kind: 'api-endpoint';
      endpointId: string;
      method: ApiMethod;
      path: string;
      name: string;
      description: string | null;
      group: string;
    }
  | {
      kind: 'monitoring-status';
      monitored: boolean;
      overallStatus: PublicMonitoringHealthStatus;
      resourceCount: number;
    }
  | { kind: 'external-link'; url: string }
  | { kind: 'custom-content' };

export interface PublicTourStepDto {
  id: string;
  title: string;
  description: string | null;
  estimatedDurationMinutes: number | null;
  order: number;
  content: TourStepContent[];
  target: TourTarget;
  completionMode: TourCompletionMode;
  optional: boolean;
  available: boolean;
  unavailableReason: string | null;
  preview: PublicTourStepPreviewDto | null;
}

export interface PublicTourDetailDto {
  projectSlug: string;
  projectTitle: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicTourImageDto | null;
  estimatedDurationMinutes: number | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  visibility: 'public' | 'unlisted';
  stepCount: number;
  steps: PublicTourStepDto[];
}

// ----- Phase 22: interactive project playgrounds -----

export interface PublicPlaygroundImageDto {
  url: string;
  alt: string;
  caption: string | null;
  publicId: string | null;
}

export interface PublicPlaygroundSummaryDto {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicPlaygroundImageDto | null;
  playgroundType: PlaygroundType;
  estimatedDurationMinutes: number | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  moduleCount: number;
  moduleTypes: PlaygroundModuleType[];
  featured: boolean;
}

export interface PublicPlaygroundModuleDto {
  id: string;
  title: string;
  description: string | null;
  type: PlaygroundModuleType;
  order: number;
  instructions: string | null;
  config: PlaygroundModuleConfig;
}

export interface PublicPlaygroundDetailDto {
  projectSlug: string;
  projectTitle: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicPlaygroundImageDto | null;
  playgroundType: PlaygroundType;
  estimatedDurationMinutes: number | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  visibility: 'public' | 'unlisted';
  demoNotice: string | null;
  moduleCount: number;
  modules: PublicPlaygroundModuleDto[];
}

// ----- Phase 23: curated learning paths -----

export interface PublicLearningPathImageDto {
  url: string;
  alt: string;
  caption: string | null;
  publicId: string | null;
}

export interface PublicLearningPathSummaryDto {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicLearningPathImageDto | null;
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

export interface PublicLearningPathListDto {
  items: PublicLearningPathSummaryDto[];
  categories: string[];
  total: number;
  page: number;
  totalPages: number;
}

export interface PublicKnowledgeQuestionOptionDto {
  id: string;
  label: string;
}

/**
 * Public question payload — answer keys (`correctOptionIds`,
 * `acceptedAnswers`, `explanation`) are intentionally absent. Explanations
 * and correct options are only returned by the assessment submit endpoint.
 */
export interface PublicKnowledgeQuestionDto {
  id: string;
  prompt: string;
  kind: KnowledgeQuestionKind;
  options: PublicKnowledgeQuestionOptionDto[];
  hint: string | null;
  points: number;
}

export interface PublicLearningItemResourceDto {
  kind:
    | 'link'
    | 'custom-content'
    | 'knowledge-check'
    | 'practical-exercise';
  href: string | null;
  external: boolean;
  projectSlug: string | null;
  projectTitle: string | null;
  resourceTitle: string | null;
  content: TourStepContent[] | null;
  questions: PublicKnowledgeQuestionDto[] | null;
  passScorePercent: number | null;
  instructions: string | null;
  criteria: ExerciseCriterion[] | null;
  reflectionPrompt: string | null;
}

export interface PublicLearningPathItemDto {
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
  resource: PublicLearningItemResourceDto;
}

export interface PublicLearningPathSectionDto {
  id: string;
  title: string;
  description: string | null;
  order: number;
  items: PublicLearningPathItemDto[];
}

export interface PublicLearningPathDetailDto {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicLearningPathImageDto | null;
  category: string | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  estimatedDurationMinutes: number | null;
  visibility: 'public' | 'unlisted';
  tags: string[];
  prerequisites: string[];
  objectives: string[];
  outcomes: string[];
  sectionCount: number;
  itemCount: number;
  sections: PublicLearningPathSectionDto[];
  publishedAt: string | null;
}

export interface PublicLearningPathItemResultDto {
  pathSlug: string;
  item: PublicLearningPathItemDto;
}

export interface LearningAssessmentQuestionResultDto {
  questionId: string;
  correct: boolean;
  earnedPoints: number;
  maxPoints: number;
  correctOptionIds: string[] | null;
  explanation: string | null;
}

export interface LearningAssessmentResultDto {
  itemId: string;
  score: number;
  totalPoints: number;
  percent: number;
  passed: boolean;
  passScorePercent: number;
  results: LearningAssessmentQuestionResultDto[];
}

// ----- Phase 24: personalized discovery & recommendations -----

export interface DiscoveryMetadataTechnologyDto {
  name: string;
  category: string;
  count: number;
}

export interface DiscoveryMetadataDto {
  technologies: DiscoveryMetadataTechnologyDto[];
  categories: { category: ProjectCategory; count: number }[];
  developmentApproaches: { approach: ProjectApproach; count: number }[];
  complexities: { complexity: ProjectComplexity; count: number }[];
  difficulties: string[];
  contentTypes: string[];
  learningPathCategories: string[];
  limits: {
    maxTechnologies: number;
    maxCategories: number;
    maxDevelopmentApproaches: number;
    maxDifficultyLevels: number;
    maxTopics: number;
    maxContentTypes: number;
    maxExcludedProjectIds: number;
  };
}

export interface RecommendationReasonDto {
  code: string;
  label: string;
}

export interface RecommendedProjectDto extends PublicProjectSummaryDto {
  reasons: RecommendationReasonDto[];
  href: string;
}

export interface RecommendedLearningPathDto {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicLearningPathImageDto | null;
  category: string | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  estimatedDurationMinutes: number | null;
  tags: string[];
  featured: boolean;
  publishedAt: string | null;
  reasons: RecommendationReasonDto[];
  href: string;
}

export interface RecommendedResourceDto {
  type: 'guided-tour' | 'playground' | 'documentation' | 'architecture';
  projectSlug: string;
  projectTitle: string;
  slug: string | null;
  title: string;
  description: string | null;
  href: string;
  reasons: RecommendationReasonDto[];
}

export interface DiscoveryRecommendationsDto {
  mode: 'personalized' | 'general';
  projects: RecommendedProjectDto[];
  learningPaths: RecommendedLearningPathDto[];
  resources: RecommendedResourceDto[];
}

export interface ProjectDiscoveryResourcesDto {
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
    playgroundType: PlaygroundType;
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

export interface ProjectDiscoveryDto {
  project: PublicProjectSummaryDto;
  relatedProjects: RelatedProjectDto[];
  resources: ProjectDiscoveryResourcesDto;
}

export interface LearningPathRelatedDto {
  path: PublicLearningPathSummaryDto;
  relatedPaths: RecommendedLearningPathDto[];
  projects: RecommendedProjectDto[];
}

// ----- Phase 25: project comparison workspace -----

export const COMPARISON_CATEGORIES = [
  'overview',
  'technologies',
  'architecture',
  'development',
  'features',
  'resources',
  'project-story',
] as const;
export type ComparisonCategory = (typeof COMPARISON_CATEGORIES)[number];

/**
 * Honest missing-data semantics for a single comparison cell:
 * - `available`: public documented data exists.
 * - `not-documented`: the project may support it, but nothing public is documented.
 * - `not-applicable`: the concept does not apply to this project.
 * - `unavailable`: content exists but is not publicly visible.
 */
export const COMPARISON_VALUE_STATUSES = [
  'available',
  'not-documented',
  'not-applicable',
  'unavailable',
] as const;
export type ComparisonValueStatus =
  (typeof COMPARISON_VALUE_STATUSES)[number];

export type ComparisonCellValue =
  | string
  | number
  | boolean
  | string[]
  | null;

export interface ComparisonCell {
  value: ComparisonCellValue;
  status: ComparisonValueStatus;
}

export interface ComparisonField {
  key: string;
  label: string;
  category: ComparisonCategory;
  values: Record<string, ComparisonCell>;
}

export interface ComparisonProjectHeaderDto {
  slug: string;
  title: string;
  tagline: string;
  category: ProjectCategory;
  status: ProjectStatus;
  accentColor: string;
  isFeatured: boolean;
  publishedAt: string | null;
  updatedAt: string | null;
  technologies: ProjectTechnology[];
  links: ProjectLink[];
  href: string;
}

export interface ProjectComparisonResponseDto {
  projects: ComparisonProjectHeaderDto[];
  fields: ComparisonField[];
  /**
   * Technology names (normalized) used by at least two compared projects.
   * `uniqueTechnologies` lists names used by exactly one project.
   */
  sharedTechnologies: string[];
  uniqueTechnologies: Record<string, string[]>;
  /** Requested slugs that did not resolve to a public project. */
  missingSlugs: string[];
  generatedAt: string;
}

// ----- Phase 27: project relationship graph & ecosystem explorer -----

export interface EcosystemNodeDto {
  slug: string;
  title: string;
  tagline: string;
  category: ProjectCategory;
  accentColor: string;
  isFeatured: boolean;
  technologies: ProjectTechnology[];
  approach: ProjectApproach | null;
  complexity: ProjectComplexity | null;
  architectureStyle: string | null;
  href: string;
  degree: number;
}

export interface EcosystemRelationshipDto {
  id: string;
  sourceSlug: string;
  targetSlug: string;
  types: string[];
  type: string;
  strength: number;
  sharedAttributes: {
    technologies?: string[];
    category?: ProjectCategory;
    approach?: ProjectApproach;
    complexity?: ProjectComplexity;
    architectureStyle?: string;
  };
  explanation: string;
}

export interface EcosystemGraphDto {
  nodes: EcosystemNodeDto[];
  relationships: EcosystemRelationshipDto[];
  meta: {
    totalProjects: number;
    nodeCount: number;
    relationshipCount: number;
    truncated: boolean;
    maxNodes: number;
    maxRelationships: number;
  };
}

export interface EcosystemProjectDto {
  node: EcosystemNodeDto;
  relationships: EcosystemRelationshipDto[];
  connectedProjects: EcosystemNodeDto[];
}
