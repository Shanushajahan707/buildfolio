import type { ProjectLink, ProjectSection, ProjectTechnology } from './project.entity.js';
import type { ProjectStory } from './story.entity.js';
import type { ProjectStatus, ProjectCategory } from './project.entity.js';
import type { ThemeTokens } from './theme.entity.js';
import type { QuestionInputType } from './question.entity.js';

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
