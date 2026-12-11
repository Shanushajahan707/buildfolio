import type { DocVisibility } from './documentation.entity.js';
import type { ProjectGalleryItem } from './project.entity.js';
import type { TourAudience, TourDifficulty } from './tour.entity.js';

export const PLAYGROUND_TYPES = [
  'interactive-ui',
  'api-playground',
  'simulated-app',
  'data-visualization',
  'guided-demo',
  'external-sandbox',
] as const;
export type PlaygroundType = (typeof PLAYGROUND_TYPES)[number];

export const PLAYGROUND_MODULE_TYPES = PLAYGROUND_TYPES;
export type PlaygroundModuleType = PlaygroundType;

export const PLAYGROUND_STATUSES = ['draft', 'published', 'archived'] as const;
export type PlaygroundStatus = (typeof PLAYGROUND_STATUSES)[number];

export const PLAYGROUND_LIMITS = {
  maxPlaygroundsPerProject: 10,
  maxModulesPerPlayground: 8,
  maxItemsPerModule: 100,
  maxEndpointsPerModule: 10,
  maxParamsPerEndpoint: 12,
  maxChartsPerModule: 4,
  maxRowsPerDataset: 200,
  maxDatasetColumns: 12,
  maxGuidedSteps: 20,
  maxChecklistItems: 20,
  titleMaxLength: 160,
  subtitleMaxLength: 240,
  descriptionMaxLength: 2000,
  moduleTitleMaxLength: 160,
  moduleDescriptionMaxLength: 2000,
  instructionsMaxLength: 8000,
  itemNameMaxLength: 160,
  itemDescriptionMaxLength: 1000,
  endpointNameMaxLength: 160,
  endpointDescriptionMaxLength: 1000,
  endpointPathMaxLength: 300,
  paramNameMaxLength: 80,
  paramDescriptionMaxLength: 300,
  responseBodyMaxBytes: 16 * 1024,
  requestBodyMaxBytes: 8 * 1024,
  mockLatencyMaxMs: 2000,
  maxEstimatedDurationMinutes: 24 * 60,
} as const;

/**
 * A demo product/item used by interactive-ui and simulated-app modules.
 * All fields are display/sample data — never real inventory or payments.
 */
export interface PlaygroundItem {
  id: string;
  name: string;
  description?: string | undefined;
  priceCents?: number | undefined;
  category?: string | undefined;
  imageUrl?: string | undefined;
  tags?: string[] | undefined;
}

export interface PlaygroundOptionParam {
  name: string;
  type: 'string' | 'number' | 'boolean';
  required?: boolean | undefined;
  description?: string | undefined;
  defaultValue?: string | number | boolean | undefined;
}

export interface PlaygroundMockResponse {
  status: number;
  headers?: Record<string, string> | undefined;
  body: unknown;
  latencyMs?: number | undefined;
}

export interface PlaygroundApiEndpoint {
  id: string;
  name: string;
  description?: string | undefined;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';
  /** Display-only path shown to visitors, e.g. `/v1/products`. */
  path: string;
  params: PlaygroundOptionParam[];
  bodyTemplate?: Record<string, unknown> | undefined;
  response: PlaygroundMockResponse;
}

export interface PlaygroundInteractiveUiConfig {
  datasetLabel?: string | undefined;
  items: PlaygroundItem[];
  options: {
    searchable?: boolean | undefined;
    categoryFilter?: boolean | undefined;
    sortable?: boolean | undefined;
    pageSize?: number | undefined;
    cart?: boolean | undefined;
  };
}

export interface PlaygroundApiConfig {
  endpoints: PlaygroundApiEndpoint[];
}

export interface PlaygroundCoupon {
  code: string;
  kind: 'percent' | 'fixed';
  /** Percent (1-100) for `percent`, cents for `fixed`. */
  value: number;
  minSubtotalCents?: number | undefined;
}

export interface PlaygroundEcommerceConfig {
  appKind: 'ecommerce';
  currency: string;
  taxPercent?: number | undefined;
  shipping: {
    flatCents: number;
    freeOverCents?: number | undefined;
  };
  products: PlaygroundItem[];
  coupons: PlaygroundCoupon[];
}

export interface PlaygroundDatasetColumn {
  key: string;
  label: string;
  type: 'string' | 'number' | 'date';
}

export interface PlaygroundChartConfig {
  id: string;
  title: string;
  description?: string | undefined;
  chartType: 'bar' | 'line' | 'area' | 'pie';
  x: string;
  y: string;
  groupBy?: string | undefined;
  aggregation?: 'sum' | 'avg' | 'count' | 'min' | 'max' | undefined;
}

export interface PlaygroundDataVizConfig {
  columns: PlaygroundDatasetColumn[];
  rows: Array<Record<string, string | number>>;
  charts: PlaygroundChartConfig[];
}

export interface PlaygroundGuidedStep {
  id: string;
  title: string;
  description?: string | undefined;
  content?: string | undefined;
  checklist?: string[] | undefined;
}

export interface PlaygroundGuidedDemoConfig {
  steps: PlaygroundGuidedStep[];
}

export const PLAYGROUND_SANDBOX_PROVIDERS = [
  'codepen',
  'codesandbox',
  'stackblitz',
  'generic',
] as const;
export type PlaygroundSandboxProvider =
  (typeof PLAYGROUND_SANDBOX_PROVIDERS)[number];

export interface PlaygroundExternalSandboxConfig {
  provider: PlaygroundSandboxProvider;
  embedUrl: string;
  title: string;
  height?: number | undefined;
  allowFullscreen?: boolean | undefined;
}

export type PlaygroundModuleConfig =
  | ({ type: 'interactive-ui' } & PlaygroundInteractiveUiConfig)
  | ({ type: 'api-playground' } & PlaygroundApiConfig)
  | ({ type: 'simulated-app' } & PlaygroundEcommerceConfig)
  | ({ type: 'data-visualization' } & PlaygroundDataVizConfig)
  | ({ type: 'guided-demo' } & PlaygroundGuidedDemoConfig)
  | ({ type: 'external-sandbox' } & PlaygroundExternalSandboxConfig);

export interface PlaygroundModule {
  id: string;
  title: string;
  description?: string | undefined;
  type: PlaygroundModuleType;
  order: number;
  enabled: boolean;
  instructions?: string | undefined;
  config: PlaygroundModuleConfig;
}

export interface ProjectPlayground {
  id: string;
  projectId: string;
  projectSlug: string;
  slug: string;
  title: string;
  subtitle?: string | undefined;
  description?: string | undefined;
  coverImage?: ProjectGalleryItem | undefined;
  playgroundType: PlaygroundType;
  status: PlaygroundStatus;
  visibility: DocVisibility;
  featured: boolean;
  order: number;
  estimatedDurationMinutes?: number | undefined;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string | undefined;
  demoNotice?: string | undefined;
  modules: PlaygroundModule[];
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
}

export interface ProjectPlaygroundWrite {
  slug: string;
  title: string;
  subtitle?: string | undefined;
  description?: string | undefined;
  coverImage?: ProjectGalleryItem | undefined;
  playgroundType: PlaygroundType;
  visibility: DocVisibility;
  featured: boolean;
  order: number;
  estimatedDurationMinutes?: number | undefined;
  difficulty: TourDifficulty;
  audience: TourAudience;
  audienceLabel?: string | undefined;
  demoNotice?: string | undefined;
  modules: PlaygroundModule[];
}

export type ProjectPlaygroundPatch = {
  [K in keyof ProjectPlaygroundWrite]?: ProjectPlaygroundWrite[K] | undefined;
};
