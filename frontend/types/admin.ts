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
import type { ProjectDocumentation } from "@/types/documentation";
import type { ArchitectureProfile } from "@/types/architecture";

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

export interface ProjectSeo {
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  focusKeywords?: string[];
  secondaryKeywords?: string[];
  imageAltText?: string;
  structuredDataEnabled?: boolean;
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
  approach?: ProjectApproach | null;
  complexity?: ProjectComplexity | null;
  publishedAt: string | null;
  themeSlug: string | null;
  links: ProjectLink[];
  sections: AdminProjectSection[];
  story: ProjectStory | null;
  documentation?: ProjectDocumentation | null;
  architecture?: ArchitectureProfile | null;
  seo?: ProjectSeo | null;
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
  documentation?: ProjectDocumentation | null;
  architecture?: ArchitectureProfile | null;
  seo?: ProjectSeo | null;
  internalNotes: string | null;
}

export type AdminProjectPatch = Partial<Omit<AdminProjectWrite, "slug">>;

export type SeoIssueSeverity = "critical" | "warning" | "suggestion";
export type SeoIssueCategory =
  | "metadata"
  | "content"
  | "technical"
  | "structured-data"
  | "social"
  | "internal-linking";

export interface SeoIssue {
  id: string;
  severity: SeoIssueSeverity;
  category: SeoIssueCategory;
  message: string;
  recommendation: string;
  autofix: boolean;
  suggestion?: string;
}

export interface SeoCategoryScore {
  category: SeoIssueCategory;
  label: string;
  score: number;
  weight: number;
}

export interface SeoAuditResult {
  slug: string;
  title: string;
  eligible: boolean;
  score: number;
  categories: SeoCategoryScore[];
  issues: SeoIssue[];
}

export interface SeoProjectRow {
  slug: string;
  title: string;
  publication: string;
  visibility: string;
  eligible: boolean;
  score: number;
  critical: number;
  warning: number;
  suggestion: number;
  hasCustomMeta: boolean;
  canonicalStatus: "default" | "custom" | "invalid";
  structuredDataEnabled: boolean;
  metaTitle: string;
  metaDescription: string | null;
}

export interface SeoOverview {
  totalProjects: number;
  eligibleProjects: number;
  projectsWithCompleteMetadata: number;
  projectsWithMissingMetadata: number;
  criticalIssues: number;
  warningIssues: number;
  suggestionIssues: number;
  averageScore: number;
  categoryAverages: SeoCategoryScore[];
}

export interface SeoResolvedMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  openGraph: {
    title: string;
    description: string;
    image: string | null;
    url: string;
    type: "article";
    siteName: string;
  };
  twitter: {
    card: "summary" | "summary_large_image";
    title: string;
    description: string;
    image: string | null;
  };
  keywords: string[];
  imageAltText: string | null;
  structuredDataEnabled: boolean;
}

export interface InternalLinkSuggestion {
  targetSlug: string;
  targetTitle: string;
  score: number;
  reasons: string[];
}

export interface InternalLinkReport {
  projectSlug: string;
  outgoing: InternalLinkSuggestion[];
  incomingCount: number;
  incomingFrom: string[];
}

export interface SeoProjectDetail {
  project: {
    slug: string;
    title: string;
    publication: string;
    visibility: string;
    eligible: boolean;
  };
  seo: ProjectSeo | null;
  resolved: SeoResolvedMeta;
  audit: SeoAuditResult;
  internalLinks: InternalLinkReport;
}

export interface SeoInsights {
  available: boolean;
  range: { from: string; to: string };
  topProjects: Array<{
    slug: string;
    title: string | null;
    views: number;
    uniqueSessions: number;
    externalClicks: number;
  }>;
  topTechnologyPages: Array<{ name: string; visits: number }>;
  note: string;
}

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

export interface AdminThemeWorldSky {
  top?: string;
  bottom?: string;
}

export interface AdminThemeWorldFog {
  color?: string;
  density?: number;
}

export interface AdminThemeWorldLighting {
  ambient?: string;
  key?: string;
  intensity?: number;
}

export interface AdminThemeWorldTerrain {
  base?: string;
  accent?: string;
  emissive?: string;
}

export interface AdminThemeWorldStructures {
  primary?: string;
  emissive?: string;
  accent?: string;
}

export interface AdminThemeWorldEffects {
  particles?: boolean;
  energyStreams?: boolean;
  stars?: boolean;
  intensity?: number;
}

export interface AdminThemeWorldInterface {
  panel?: string;
  accent?: string;
}

export interface AdminThemeWorldGuide {
  core?: string;
  hologram?: string;
  enabled?: boolean;
}

export interface AdminThemeWorld {
  environment?: string;
  sky?: AdminThemeWorldSky;
  fog?: AdminThemeWorldFog;
  lighting?: AdminThemeWorldLighting;
  terrain?: AdminThemeWorldTerrain;
  structures?: AdminThemeWorldStructures;
  effects?: AdminThemeWorldEffects;
  interface?: AdminThemeWorldInterface;
  guide?: AdminThemeWorldGuide;
}

export interface AdminThemeTokens {
  colors: AdminThemeColors;
  typography?: AdminThemeTypography;
  motion?: AdminThemeMotion;
  world?: AdminThemeWorld;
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
