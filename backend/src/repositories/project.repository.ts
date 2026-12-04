import type {
  Project,
  ProjectCategory,
  ProjectPublicationState,
  ProjectStatus,
  ProjectVisibility,
  TechnologyCategory,
} from '../entities/project.entity.js';

export type ProjectWrite = Omit<Project, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export type ProjectPatch = {
  [K in keyof ProjectWrite]?: ProjectWrite[K] | undefined;
};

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

export interface AdminProjectListOptions {
  limit?: number;
  q?: string;
  publication?: ProjectPublicationState;
  visibility?: ProjectVisibility;
}

export interface ProjectRepository {
  listPublished(query: ProjectListQuery): Promise<ProjectListResult>;
  findPublishedBySlug(slug: string): Promise<Project | null>;
  findBySlug(slug: string): Promise<Project | null>;
  listFeaturedPublished(limit: number): Promise<Project[]>;
  listLatestPublished(limit: number): Promise<Project[]>;
  listPublishedCategories(): Promise<ProjectCategoryCount[]>;
  listPublishedTechnologies(): Promise<ProjectTechnologyCount[]>;
  listAll(options?: AdminProjectListOptions): Promise<Project[]>;
  listMediaReferences(publicId: string): Promise<Project[]>;
  countAll(): Promise<number>;
  save(project: ProjectWrite): Promise<Project>;
  setPublication(
    slug: string,
    publication: ProjectPublicationState,
  ): Promise<Project | null>;
  setVisibility(slug: string, visibility: ProjectVisibility): Promise<Project | null>;
  deleteBySlug(slug: string): Promise<boolean>;
}
