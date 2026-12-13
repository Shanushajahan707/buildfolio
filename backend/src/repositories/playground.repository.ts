import type {
  ProjectPlayground,
  ProjectPlaygroundPatch,
  ProjectPlaygroundWrite,
  PlaygroundStatus,
} from '../entities/playground.entity.js';

export interface PlaygroundRepository {
  listForProject(projectId: string): Promise<ProjectPlayground[]>;
  listByProjectSlug(projectSlug: string): Promise<ProjectPlayground[]>;
  findById(playgroundId: string): Promise<ProjectPlayground | null>;
  findBySlug(
    projectId: string,
    slug: string,
  ): Promise<ProjectPlayground | null>;
  create(
    projectId: string,
    projectSlug: string,
    write: ProjectPlaygroundWrite,
  ): Promise<ProjectPlayground>;
  update(
    playgroundId: string,
    patch: ProjectPlaygroundPatch,
  ): Promise<ProjectPlayground | null>;
  setStatus(
    playgroundId: string,
    status: PlaygroundStatus,
    publishedAt?: Date | null,
  ): Promise<ProjectPlayground | null>;
  delete(playgroundId: string): Promise<boolean>;
  deleteByProject(projectId: string): Promise<void>;
  listPublicForProject(
    projectId: string,
    options?: { includeUnlisted?: boolean },
  ): Promise<ProjectPlayground[]>;
  listAllPublic(limit?: number): Promise<ProjectPlayground[]>;
}
