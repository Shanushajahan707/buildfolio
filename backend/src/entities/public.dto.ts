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

export interface PublicProjectDetailDto extends PublicProjectSummaryDto {
  fullDescription: string;
  links: ProjectLink[];
  sections: ProjectSection[];
  story: ProjectStory | null;
  documentation: PublicProjectDocsSummaryDto | null;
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
