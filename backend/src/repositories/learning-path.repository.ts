import type {
  LearningPath,
  LearningPathPatch,
  LearningPathStatus,
  LearningPathWrite,
} from '../entities/learning-path.entity.js';

export interface PublicLearningPathListQuery {
  q?: string;
  category?: string;
  difficulty?: LearningPath['difficulty'];
  sort: 'featured' | 'latest' | 'title';
  page: number;
  limit: number;
}

export interface PublicLearningPathListResult {
  items: LearningPath[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface LearningPathRepository {
  listAll(): Promise<LearningPath[]>;
  listPublic(
    query: PublicLearningPathListQuery,
  ): Promise<PublicLearningPathListResult>;
  listPublicCategories(): Promise<string[]>;
  listAllPublic(limit?: number): Promise<LearningPath[]>;
  findById(id: string): Promise<LearningPath | null>;
  findBySlug(slug: string): Promise<LearningPath | null>;
  findPublicBySlug(slug: string): Promise<LearningPath | null>;
  create(write: LearningPathWrite): Promise<LearningPath>;
  update(
    id: string,
    patch: LearningPathPatch,
  ): Promise<LearningPath | null>;
  setStatus(
    id: string,
    status: LearningPathStatus,
    publishedAt?: Date | null,
  ): Promise<LearningPath | null>;
  delete(id: string): Promise<boolean>;
}
