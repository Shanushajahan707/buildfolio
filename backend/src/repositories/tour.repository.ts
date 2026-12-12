import type {
  ProjectTour,
  ProjectTourPatch,
  ProjectTourWrite,
  TourStatus,
} from '../entities/tour.entity.js';

export interface TourRepository {
  listForProject(projectId: string): Promise<ProjectTour[]>;
  listByProjectSlug(projectSlug: string): Promise<ProjectTour[]>;
  findById(tourId: string): Promise<ProjectTour | null>;
  findBySlug(projectId: string, slug: string): Promise<ProjectTour | null>;
  create(
    projectId: string,
    projectSlug: string,
    write: ProjectTourWrite,
  ): Promise<ProjectTour>;
  update(tourId: string, patch: ProjectTourPatch): Promise<ProjectTour | null>;
  setStatus(
    tourId: string,
    status: TourStatus,
    publishedAt?: Date | null,
  ): Promise<ProjectTour | null>;
  delete(tourId: string): Promise<boolean>;
  deleteByProject(projectId: string): Promise<void>;
  listPublicForProject(
    projectId: string,
    options?: { includeUnlisted?: boolean },
  ): Promise<ProjectTour[]>;
  listAllPublic(limit?: number): Promise<ProjectTour[]>;
}
