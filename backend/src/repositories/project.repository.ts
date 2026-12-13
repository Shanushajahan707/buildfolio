import type {
  Project,
  ProjectApproach,
  ProjectCategory,
  ProjectComplexity,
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

export const EXPLORE_SORTS = [
  'latest',
  'oldest',
  'updated',
  'title-asc',
  'title-desc',
  'featured',
  'relevance',
] as const;
export type ExploreSort = (typeof EXPLORE_SORTS)[number];

export type TechnologyMatchMode = 'any' | 'all';

export interface ExploreProjectQuery {
  q?: string;
  technologies?: string[];
  technologyMatch?: TechnologyMatchMode;
  categories?: ProjectCategory[];
  statuses?: ProjectStatus[];
  featuredOnly?: boolean;
  approach?: ProjectApproach;
  complexity?: ProjectComplexity;
  year?: number;
  sort: ExploreSort;
  page: number;
  limit: number;
  cursor?: string;
}

export interface ExploreProjectResult {
  items: Project[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  nextCursor: string | null;
}

export interface ProjectSuggestion {
  slug: string;
  title: string;
  tagline: string;
}

export interface StatusCount {
  status: ProjectStatus;
  count: number;
}

export interface ApproachCount {
  approach: ProjectApproach;
  count: number;
}

export interface ComplexityCount {
  complexity: ProjectComplexity;
  count: number;
}

export interface YearCount {
  year: number;
  count: number;
}

export interface DiscoveryFacets {
  technologies: ProjectTechnologyCount[];
  categories: ProjectCategoryCount[];
  statuses: StatusCount[];
  approaches: ApproachCount[];
  complexities: ComplexityCount[];
  years: YearCount[];
}

export interface TechnologyOverview {
  name: string;
  count: number;
  categories: ProjectCategoryCount[];
  relatedTechnologies: ProjectTechnologyCount[];
  projects: Project[];
  totalPages: number;
}

export interface ProjectRepository {
  listPublished(query: ProjectListQuery): Promise<ProjectListResult>;
  findPublishedBySlug(slug: string): Promise<Project | null>;
  findBySlug(slug: string): Promise<Project | null>;
  listFeaturedPublished(limit: number): Promise<Project[]>;
  listLatestPublished(limit: number): Promise<Project[]>;
  listPublishedCategories(): Promise<ProjectCategoryCount[]>;
  listPublishedTechnologies(): Promise<ProjectTechnologyCount[]>;
  explore(query: ExploreProjectQuery): Promise<ExploreProjectResult>;
  suggestPublished(query: string, limit: number): Promise<ProjectSuggestion[]>;
  listDiscoveryFacets(): Promise<DiscoveryFacets>;
  getTechnologyOverview(name: string, limit: number, page: number): Promise<TechnologyOverview | null>;
  listPublishedForScoring(): Promise<Project[]>;
  findPublishedBySlugs(slugs: string[]): Promise<Project[]>;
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
