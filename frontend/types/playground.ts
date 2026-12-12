import type { DocVisibility } from "@/types/documentation";
import type { ProjectGalleryItem } from "@/types/project";
import type { TourAudience, TourDifficulty } from "@/types/tour";

export type PlaygroundType =
  | "interactive-ui"
  | "api-playground"
  | "simulated-app"
  | "data-visualization"
  | "guided-demo"
  | "external-sandbox";

export type PlaygroundModuleType = PlaygroundType;
export type PlaygroundStatus = "draft" | "published" | "archived";
export type PlaygroundSandboxProvider =
  | "codepen"
  | "codesandbox"
  | "stackblitz"
  | "generic";

export interface PlaygroundItem {
  id: string;
  name: string;
  description?: string;
  priceCents?: number;
  category?: string;
  imageUrl?: string;
  tags?: string[];
}

export interface PlaygroundOptionParam {
  name: string;
  type: "string" | "number" | "boolean";
  required?: boolean;
  description?: string;
  defaultValue?: string | number | boolean;
}

export interface PlaygroundMockResponse {
  status: number;
  headers?: Record<string, string>;
  body: unknown;
  latencyMs?: number;
}

export interface PlaygroundApiEndpoint {
  id: string;
  name: string;
  description?: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";
  path: string;
  params: PlaygroundOptionParam[];
  bodyTemplate?: Record<string, unknown>;
  response: PlaygroundMockResponse;
}

export interface PlaygroundInteractiveUiConfig {
  type: "interactive-ui";
  datasetLabel?: string;
  items: PlaygroundItem[];
  options: {
    searchable?: boolean;
    categoryFilter?: boolean;
    sortable?: boolean;
    pageSize?: number;
    cart?: boolean;
  };
}

export interface PlaygroundApiConfig {
  type: "api-playground";
  endpoints: PlaygroundApiEndpoint[];
}

export interface PlaygroundCoupon {
  code: string;
  kind: "percent" | "fixed";
  value: number;
  minSubtotalCents?: number;
}

export interface PlaygroundEcommerceConfig {
  type: "simulated-app";
  appKind: "ecommerce";
  currency: string;
  taxPercent?: number;
  shipping: {
    flatCents: number;
    freeOverCents?: number;
  };
  products: PlaygroundItem[];
  coupons: PlaygroundCoupon[];
}

export interface PlaygroundDatasetColumn {
  key: string;
  label: string;
  type: "string" | "number" | "date";
}

export interface PlaygroundChartConfig {
  id: string;
  title: string;
  description?: string;
  chartType: "bar" | "line" | "area" | "pie";
  x: string;
  y: string;
  groupBy?: string;
  aggregation?: "sum" | "avg" | "count" | "min" | "max";
}

export interface PlaygroundDataVizConfig {
  type: "data-visualization";
  columns: PlaygroundDatasetColumn[];
  rows: Array<Record<string, string | number>>;
  charts: PlaygroundChartConfig[];
}

export interface PlaygroundGuidedStep {
  id: string;
  title: string;
  description?: string;
  content?: string;
  checklist?: string[];
}

export interface PlaygroundGuidedDemoConfig {
  type: "guided-demo";
  steps: PlaygroundGuidedStep[];
}

export interface PlaygroundExternalSandboxConfig {
  type: "external-sandbox";
  provider: PlaygroundSandboxProvider;
  embedUrl: string;
  title: string;
  height?: number;
  allowFullscreen?: boolean;
}

export type PlaygroundModuleConfig =
  | PlaygroundInteractiveUiConfig
  | PlaygroundApiConfig
  | PlaygroundEcommerceConfig
  | PlaygroundDataVizConfig
  | PlaygroundGuidedDemoConfig
  | PlaygroundExternalSandboxConfig;

export interface PlaygroundModule {
  id: string;
  title: string;
  description?: string;
  type: PlaygroundModuleType;
  order: number;
  enabled: boolean;
  instructions?: string;
  config: PlaygroundModuleConfig;
}

export interface ProjectPlayground {
  id: string;
  projectId: string;
  projectSlug: string;
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  coverImage?: ProjectGalleryItem;
  playgroundType: PlaygroundType;
  status: PlaygroundStatus;
  visibility: DocVisibility;
  featured: boolean;
  order: number;
  estimatedDurationMinutes?: number;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string;
  demoNotice?: string;
  modules: PlaygroundModule[];
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface ProjectPlaygroundWrite {
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  coverImage?: ProjectGalleryItem;
  playgroundType: PlaygroundType;
  visibility: DocVisibility;
  featured: boolean;
  order: number;
  estimatedDurationMinutes?: number;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string;
  demoNotice?: string;
  modules: PlaygroundModule[];
}

export type ProjectPlaygroundPatch = Partial<ProjectPlaygroundWrite>;

// ---- Public API DTOs (mirror backend public.dto.ts) ----

export interface PublicPlaygroundImage {
  url: string;
  alt: string;
  caption: string | null;
  publicId: string | null;
}

export interface PublicPlaygroundSummary {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicPlaygroundImage | null;
  playgroundType: PlaygroundType;
  estimatedDurationMinutes: number | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  moduleCount: number;
  moduleTypes: PlaygroundModuleType[];
  featured: boolean;
}

export interface PublicPlaygroundsListResponse {
  projectSlug: string;
  projectTitle: string;
  playgrounds: PublicPlaygroundSummary[];
}

export interface PublicPlaygroundModule {
  id: string;
  title: string;
  description: string | null;
  type: PlaygroundModuleType;
  order: number;
  instructions: string | null;
  config: PlaygroundModuleConfig;
}

export interface PublicPlaygroundDetail {
  projectSlug: string;
  projectTitle: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: PublicPlaygroundImage | null;
  playgroundType: PlaygroundType;
  estimatedDurationMinutes: number | null;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel: string | null;
  visibility: "public" | "unlisted";
  demoNotice: string | null;
  moduleCount: number;
  modules: PublicPlaygroundModule[];
}

export interface PlaygroundExecuteResponse {
  endpointId: string;
  method: string;
  path: string;
  params: Record<string, string | number | boolean>;
  status: number;
  headers: Record<string, string>;
  body: unknown;
  durationMs: number;
  simulated: true;
}
