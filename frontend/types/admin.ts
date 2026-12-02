import type { ProjectCategory, ProjectLink, ProjectStatus, ProjectTechnology } from "@/types/project";

export type AdminRole = "admin";

export interface AdminProfile {
  id: string;
  email: string;
  role: AdminRole;
}

export type ProjectVisibility = "private" | "unlisted" | "public";
export type ProjectPublicationState = "draft" | "published" | "archived";

export type AdminProjectSectionType = "rich-text" | "gallery" | "links" | "quote" | "custom";

export interface AdminProjectSection {
  id: string;
  type: AdminProjectSectionType;
  title?: string;
  body?: string;
  links?: ProjectLink[];
  images?: { url: string; alt: string; caption?: string }[];
}

export interface AdminProject {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  category: ProjectCategory;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  publication: ProjectPublicationState;
  technologies: ProjectTechnology[];
  accentColor: string;
  isFeatured: boolean;
  displayOrder: number;
  publishedAt: string | null;
  themeSlug: string | null;
  links: ProjectLink[];
  sections: AdminProjectSection[];
  internalNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProjectListResponse {
  items: AdminProject[];
}

export interface AdminDiagnostics {
  status: "ok" | "degraded";
  service: string;
  environment: string;
  uptimeSeconds: number;
  timestamp: string;
  database: "connected" | "unavailable";
  metrics: {
    projectsTotal: number;
    projectsPublished: number;
    themesPublished: number;
    questionTemplatesPublished: number;
    adminUsers: number;
  };
}
