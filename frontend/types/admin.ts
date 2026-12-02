import type {
  ProjectCategory,
  ProjectLink,
  ProjectLinkKind,
  ProjectStatus,
  ProjectTechnology,
  TechnologyCategory,
} from "@/types/project";

export const ADMIN_PROJECT_CATEGORIES: readonly ProjectCategory[] = [
  "personal",
  "client",
  "business",
  "experimental",
  "learning",
  "open-source",
];

export const ADMIN_PROJECT_STATUSES: readonly ProjectStatus[] = [
  "idea",
  "planning",
  "development",
  "completed",
  "live",
  "maintaining",
  "archived",
  "discontinued",
];

export const ADMIN_PROJECT_VISIBILITIES: readonly ProjectVisibility[] = [
  "private",
  "unlisted",
  "public",
];

export const ADMIN_PROJECT_PUBLICATIONS: readonly ProjectPublicationState[] = [
  "draft",
  "published",
  "archived",
];

export const ADMIN_TECHNOLOGY_CATEGORIES: readonly TechnologyCategory[] = [
  "frontend",
  "backend",
  "database",
  "infrastructure",
  "tool",
  "design",
];

export const ADMIN_LINK_KINDS: readonly ProjectLinkKind[] = [
  "live",
  "source",
  "docs",
  "demo",
  "other",
];

export const ADMIN_SECTION_TYPES: readonly AdminProjectSectionType[] = [
  "rich-text",
  "gallery",
  "links",
  "quote",
  "custom",
];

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

export interface AdminProjectWrite {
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
}

export type AdminProjectPatch = Partial<Omit<AdminProjectWrite, "slug">>;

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
