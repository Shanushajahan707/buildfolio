import type {
  Project,
  ProjectCategory,
  ProjectStatus,
  TechnologyCategory,
} from '../entities/project.entity.js';

export interface ProjectListQuery {
  limit: number;
  cursor?: string;
  category?: ProjectCategory;
  status?: ProjectStatus;
  technology?: string;
  q?: string;
  featuredOnly?: boolean;
}

export interface ProjectListResult {
  items: Project[];
  nextCursor: string | null;
}

export interface ProjectCategoryCount {
  category: ProjectCategory;
  count: number;
}

export interface ProjectTechnologyCount {
  name: string;
  category: TechnologyCategory;
  count: number;
}

export interface ProjectRepository {
  listPublished(query: ProjectListQuery): Promise<ProjectListResult>;
  findPublishedBySlug(slug: string): Promise<Project | null>;
  listFeaturedPublished(limit: number): Promise<Project[]>;
  listLatestPublished(limit: number): Promise<Project[]>;
  listPublishedCategories(): Promise<ProjectCategoryCount[]>;
  listPublishedTechnologies(): Promise<ProjectTechnologyCount[]>;
}
