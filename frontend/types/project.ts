export type ProjectStatus =
  | "idea"
  | "planning"
  | "development"
  | "completed"
  | "live"
  | "maintaining"
  | "archived"
  | "discontinued";

export type ProjectCategory =
  | "personal"
  | "client"
  | "business"
  | "experimental"
  | "learning"
  | "open-source";

export type TechnologyCategory =
  | "frontend"
  | "backend"
  | "database"
  | "infrastructure"
  | "tool"
  | "design";

export interface ProjectTechnology {
  name: string;
  category: TechnologyCategory;
}

export type ProjectLinkKind = "live" | "source" | "docs" | "demo" | "other";

export interface ProjectLink {
  label: string;
  url: string;
  kind: ProjectLinkKind;
}

export type ProjectSectionType = "rich-text" | "gallery" | "links" | "quote" | "custom";

export interface ProjectGalleryItem {
  url: string;
  alt: string;
  caption?: string;
  publicId?: string;
}

export interface ProjectSection {
  id: string;
  type: ProjectSectionType;
  title?: string;
  body?: string;
  links?: ProjectLink[];
  images?: ProjectGalleryItem[];
}

export interface PublicProjectAnswer {
  questionKey: string;
  label: string;
  value: string;
}

export type MilestoneCategory =
  | "idea"
  | "research"
  | "design"
  | "backend"
  | "frontend"
  | "testing"
  | "deployment"
  | "update"
  | "other";

export type MilestoneStatus = "completed" | "in-progress" | "planned";

export type StorySectionKey =
  | "journey"
  | "timeline"
  | "architecture"
  | "blocks"
  | "metrics"
  | "versions";

export type CalloutTone = "info" | "success" | "warning" | "danger";

export type StoryBlockType =
  | "text"
  | "heading"
  | "image"
  | "gallery"
  | "video"
  | "code"
  | "quote"
  | "callout"
  | "timeline"
  | "architecture"
  | "feature"
  | "comparison"
  | "link";

export interface ProjectMilestone {
  id: string;
  title: string;
  description?: string;
  date?: string | null;
  category: MilestoneCategory;
  status: MilestoneStatus;
  technologies?: ProjectTechnology[];
  images?: ProjectGalleryItem[];
  links?: ProjectLink[];
}

export interface ProjectArchitecture {
  overview?: string;
  frontend?: string;
  backend?: string;
  database?: string;
  authentication?: string;
  apiCommunication?: string;
  integrations?: string;
  deployment?: string;
  diagrams?: ProjectGalleryItem[];
}

export interface ProjectJourney {
  inspiration?: string;
  problem?: string;
  technologyChoice?: string;
  approach?: string;
  challenges?: string;
  solutions?: string;
  learnings?: string;
  improvements?: string;
}

export interface ProjectMetric {
  id: string;
  label: string;
  value: string;
  description?: string;
}

export interface ProjectVersion {
  id: string;
  version: string;
  title: string;
  description?: string;
  releaseDate?: string | null;
  features?: string[];
  improvements?: string[];
  bugFixes?: string[];
  media?: ProjectGalleryItem[];
}

export interface StoryTimelineItem {
  id?: string;
  title: string;
  description?: string;
  date?: string | null;
}

export interface StoryArchitectureItem {
  id?: string;
  label: string;
  description?: string;
}

export interface StoryComparisonColumn {
  title: string;
  items: string[];
}

interface StoryBlockBase {
  id: string;
  title?: string;
}

export type StoryBlock = StoryBlockBase &
  (
    | { type: "text"; text: string }
    | { type: "heading"; text: string; level?: 2 | 3 | 4 }
    | { type: "image"; image: ProjectGalleryItem }
    | { type: "gallery"; images: ProjectGalleryItem[] }
    | { type: "video"; url: string; caption?: string }
    | { type: "code"; code: string; language?: string; caption?: string }
    | { type: "quote"; text: string; author?: string; source?: string }
    | { type: "callout"; text: string; tone?: CalloutTone }
    | { type: "timeline"; items: StoryTimelineItem[] }
    | {
        type: "architecture";
        overview?: string;
        items?: StoryArchitectureItem[];
        diagrams?: ProjectGalleryItem[];
      }
    | {
        type: "feature";
        heading: string;
        description?: string;
        media?: ProjectGalleryItem;
      }
    | { type: "comparison"; columns: StoryComparisonColumn[] }
    | { type: "link"; label: string; url: string; description?: string }
  );

export interface ProjectStory {
  sectionOrder?: StorySectionKey[];
  hiddenSections?: StorySectionKey[];
  timeline?: ProjectMilestone[];
  architecture?: ProjectArchitecture;
  journey?: ProjectJourney;
  metrics?: ProjectMetric[];
  versions?: ProjectVersion[];
  blocks?: StoryBlock[];
}

export interface PublicThemeColors {
  background: string;
  surface: string;
  raised: string;
  primary: string;
  accent: string;
  foreground: string;
  muted: string;
  border: string;
}

export interface PublicThemeTypography {
  displayFont?: string;
  bodyFont?: string;
  monoFont?: string;
}

export interface PublicThemeMotion {
  smoothScroll?: boolean;
}

export interface PublicThemeWorldSky {
  top?: string;
  bottom?: string;
}

export interface PublicThemeWorldFog {
  color?: string;
  density?: number;
}

export interface PublicThemeWorldLighting {
  ambient?: string;
  key?: string;
  intensity?: number;
}

export interface PublicThemeWorldTerrain {
  base?: string;
  accent?: string;
  emissive?: string;
}

export interface PublicThemeWorldStructures {
  primary?: string;
  emissive?: string;
  accent?: string;
}

export interface PublicThemeWorldEffects {
  particles?: boolean;
  energyStreams?: boolean;
  stars?: boolean;
  intensity?: number;
}

export interface PublicThemeWorldInterface {
  panel?: string;
  accent?: string;
}

export interface PublicThemeWorldGuide {
  core?: string;
  hologram?: string;
  enabled?: boolean;
}

export interface PublicThemeWorld {
  environment?: string;
  sky?: PublicThemeWorldSky;
  fog?: PublicThemeWorldFog;
  lighting?: PublicThemeWorldLighting;
  terrain?: PublicThemeWorldTerrain;
  structures?: PublicThemeWorldStructures;
  effects?: PublicThemeWorldEffects;
  interface?: PublicThemeWorldInterface;
  guide?: PublicThemeWorldGuide;
}

export interface PublicThemeTokens {
  colors: PublicThemeColors;
  typography?: PublicThemeTypography;
  motion?: PublicThemeMotion;
  world?: PublicThemeWorld;
}

export interface PublicTheme {
  slug: string;
  name: string;
  description: string | null;
  tokens: PublicThemeTokens;
  version: number;
  publishedAt: string | null;
}

export interface PublicProjectSummary {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  shortDescription: string;
  category: ProjectCategory;
  status: ProjectStatus;
  technologies: ProjectTechnology[];
  accentColor: string;
  isFeatured: boolean;
  displayOrder: number;
  publishedAt: string;
  updatedAt?: string | null;
}

export interface PublicProjectSeoOpenGraph {
  title: string;
  description: string;
  image: string | null;
  url: string;
  type: "article";
  siteName: string;
}

export interface PublicProjectSeoTwitter {
  card: "summary" | "summary_large_image";
  title: string;
  description: string;
  image: string | null;
}

export interface PublicProjectSeo {
  title: string;
  description: string;
  canonicalUrl: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  openGraph: PublicProjectSeoOpenGraph;
  twitter: PublicProjectSeoTwitter;
  keywords: string[];
  imageAltText: string | null;
  structuredDataEnabled: boolean;
}

export interface PublicProject extends PublicProjectSummary {
  fullDescription: string;
  links: ProjectLink[];
  sections: ProjectSection[];
  story?: ProjectStory | null;
  documentation?: { title: string | null } | null;
  architecture?: { title: string | null } | null;
  seo?: PublicProjectSeo | null;
  answers: PublicProjectAnswer[];
  theme: PublicTheme | null;
}

export type ProjectApproach = "coded" | "ai-assisted" | "vibe-coded" | "hybrid";
export type ProjectComplexity = "simple" | "moderate" | "advanced";

export type ExploreSort =
  | "latest"
  | "oldest"
  | "updated"
  | "title-asc"
  | "title-desc"
  | "featured"
  | "relevance";

export type TechnologyMatchMode = "any" | "all";

export interface ExploreResult {
  items: PublicProjectSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  nextCursor?: string | null;
}

export interface ProjectSuggestion {
  slug: string;
  title: string;
  tagline: string;
}

export interface DiscoveryFacets {
  technologies: PublicProjectTechnologyCount[];
  categories: PublicProjectCategoryCount[];
  statuses: { status: ProjectStatus; count: number }[];
  approaches: { approach: ProjectApproach; count: number }[];
  complexities: { complexity: ProjectComplexity; count: number }[];
  years: { year: number; count: number }[];
}

export interface PublicProjectTechnologyCount {
  name: string;
  category: TechnologyCategory;
  count: number;
}

export interface PublicProjectCategoryCount {
  category: ProjectCategory;
  count: number;
}

export interface TechnologyDetail {
  name: string;
  count: number;
  categories: PublicProjectCategoryCount[];
  relatedTechnologies: PublicProjectTechnologyCount[];
  projects: PublicProjectSummary[];
  page: number;
  totalPages: number;
}

export interface RelatedProject extends PublicProjectSummary {
  sharedTechnologies: string[];
}

export interface RelatedProjectsResult {
  items: RelatedProject[];
}

export interface CompareProject extends PublicProjectSummary {
  links: ProjectLink[];
  approach: ProjectApproach | null;
  complexity: ProjectComplexity | null;
  updatedAt: string | null;
}

export const PROJECT_APPROACHES: readonly ProjectApproach[] = [
  "coded",
  "ai-assisted",
  "vibe-coded",
  "hybrid",
];

export const PROJECT_COMPLEXITIES: readonly ProjectComplexity[] = [
  "simple",
  "moderate",
  "advanced",
];

export const EXPLORE_SORTS: readonly ExploreSort[] = [
  "latest",
  "oldest",
  "updated",
  "title-asc",
  "title-desc",
  "featured",
  "relevance",
];

export const PROJECT_CATEGORY_VALUES: readonly ProjectCategory[] = [
  "personal",
  "client",
  "business",
  "experimental",
  "learning",
  "open-source",
];

export const PROJECT_STATUS_VALUES: readonly ProjectStatus[] = [
  "idea",
  "planning",
  "development",
  "completed",
  "live",
  "maintaining",
  "archived",
  "discontinued",
];
