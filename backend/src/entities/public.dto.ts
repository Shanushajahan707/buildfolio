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

export interface PublicProjectDetailDto extends PublicProjectSummaryDto {
  fullDescription: string;
  links: ProjectLink[];
  sections: ProjectSection[];
  story: ProjectStory | null;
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
