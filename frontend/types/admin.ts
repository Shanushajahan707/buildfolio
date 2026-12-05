import type {
  ProjectApproach,
  ProjectCategory,
  ProjectComplexity,
  ProjectLink,
  ProjectLinkKind,
  ProjectSection,
  ProjectSectionType,
  ProjectStatus,
  ProjectStory,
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

export const ADMIN_PROJECT_APPROACHES: readonly ProjectApproach[] = [
  "coded",
  "ai-assisted",
  "vibe-coded",
  "hybrid",
];

export const ADMIN_PROJECT_COMPLEXITIES: readonly ProjectComplexity[] = [
  "simple",
  "moderate",
  "advanced",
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

export type AdminProjectSectionType = ProjectSectionType;
export type AdminProjectSection = ProjectSection;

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
  approach?: ProjectApproach | null;
  complexity?: ProjectComplexity | null;
  publishedAt: string | null;
  themeSlug: string | null;
  links: ProjectLink[];
  sections: AdminProjectSection[];
  story: ProjectStory | null;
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
  approach?: ProjectApproach | null;
  complexity?: ProjectComplexity | null;
  publishedAt: string | null;
  themeSlug: string | null;
  links: ProjectLink[];
  sections: AdminProjectSection[];
  story?: ProjectStory | null;
  internalNotes: string | null;
}

export type AdminProjectPatch = Partial<Omit<AdminProjectWrite, "slug">>;

export type QuestionInputType = "short-text" | "long-text" | "url" | "select";
export type QuestionTemplateStatus = "draft" | "published" | "archived";

export const ADMIN_QUESTION_INPUT_TYPES: readonly QuestionInputType[] = [
  "short-text",
  "long-text",
  "url",
  "select",
];

export const ADMIN_QUESTION_STATUSES: readonly QuestionTemplateStatus[] = [
  "draft",
  "published",
  "archived",
];

export interface AdminQuestionTemplate {
  id: string;
  key: string;
  label: string;
  prompt: string;
  inputType: QuestionInputType;
  options: string[];
  required: boolean;
  status: QuestionTemplateStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminQuestionTemplateWrite {
  key: string;
  label: string;
  prompt: string;
  inputType: QuestionInputType;
  options: string[];
  required: boolean;
  status: QuestionTemplateStatus;
}

export type AdminQuestionTemplatePatch = Partial<
  Omit<AdminQuestionTemplateWrite, "key">
>;

export interface AdminQuestionTemplatesResponse {
  items: AdminQuestionTemplate[];
}

export interface AdminProjectAnswer {
  id: string;
  projectSlug: string;
  templateKey: string;
  value: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProjectAnswersResponse {
  items: AdminProjectAnswer[];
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

export type AdminThemeStatus = "draft" | "published" | "archived";

export const ADMIN_THEME_STATUSES: readonly AdminThemeStatus[] = [
  "draft",
  "published",
  "archived",
];

export interface AdminThemeColors {
  background: string;
  surface: string;
  raised: string;
  primary: string;
  accent: string;
  foreground: string;
  muted: string;
  border: string;
}

export interface AdminThemeTypography {
  displayFont?: string;
  bodyFont?: string;
  monoFont?: string;
}

export interface AdminThemeMotion {
  smoothScroll?: boolean;
}

export interface AdminThemeTokens {
  colors: AdminThemeColors;
  typography?: AdminThemeTypography;
  motion?: AdminThemeMotion;
}

export interface AdminTheme {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: AdminThemeStatus;
  isDefault: boolean;
  isActive: boolean;
  tokens: AdminThemeTokens;
  version: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminThemeWrite {
  slug: string;
  name: string;
  description?: string | null;
  tokens: AdminThemeTokens;
}

export type AdminThemePatch = Partial<Omit<AdminThemeWrite, "slug">>;

export interface AdminThemesResponse {
  items: AdminTheme[];
}
