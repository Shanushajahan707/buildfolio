import type { Document } from 'mongodb';
import type { DocVisibility } from '../entities/documentation.entity.js';
import type { ProjectGalleryItem } from '../entities/project.entity.js';
import type { TourAudience, TourDifficulty } from '../entities/tour.entity.js';
import {
  PLAYGROUND_MODULE_TYPES,
  PLAYGROUND_SANDBOX_PROVIDERS,
  PLAYGROUND_STATUSES,
  PLAYGROUND_TYPES,
  type PlaygroundApiEndpoint,
  type PlaygroundChartConfig,
  type PlaygroundCoupon,
  type PlaygroundDatasetColumn,
  type PlaygroundGuidedStep,
  type PlaygroundItem,
  type PlaygroundModule,
  type PlaygroundModuleConfig,
  type PlaygroundModuleType,
  type PlaygroundOptionParam,
  type PlaygroundSandboxProvider,
  type PlaygroundStatus,
  type PlaygroundType,
  type ProjectPlayground,
} from '../entities/playground.entity.js';

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asStringOrUndefined(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

function asDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function asRequiredDate(value: unknown, fallback: Date): Date {
  return asDate(value) ?? fallback;
}

function asNumberOrUndefined(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function asIntOrUndefined(value: unknown): number | undefined {
  const num = asNumberOrUndefined(value);
  return num !== undefined && Number.isInteger(num) ? num : undefined;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function toGalleryItem(value: unknown): ProjectGalleryItem | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const url = asString(record.url);
  if (!url) return undefined;
  const item: ProjectGalleryItem = { url, alt: asString(record.alt) };
  const caption = asStringOrUndefined(record.caption);
  if (caption) item.caption = caption;
  const publicId = asStringOrUndefined(record.publicId);
  if (publicId) item.publicId = publicId;
  return item;
}

function toPlaygroundItem(value: unknown): PlaygroundItem | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id);
  const name = asString(record.name);
  if (!id || !name) return null;
  const item: PlaygroundItem = { id, name };
  const description = asStringOrUndefined(record.description);
  if (description) item.description = description;
  const priceCents = asIntOrUndefined(record.priceCents);
  if (priceCents !== undefined && priceCents >= 0) item.priceCents = priceCents;
  const category = asStringOrUndefined(record.category);
  if (category) item.category = category;
  const imageUrl = asStringOrUndefined(record.imageUrl);
  if (imageUrl && /^https?:\/\//i.test(imageUrl)) item.imageUrl = imageUrl;
  const tags = asArray(record.tags).filter(
    (tag): tag is string => typeof tag === 'string' && tag.length > 0,
  );
  if (tags.length > 0) item.tags = tags.slice(0, 10);
  return item;
}

const API_METHODS = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS',
] as const;

function toOptionParam(value: unknown): PlaygroundOptionParam | null {
  const record = asRecord(value);
  if (!record) return null;
  const name = asString(record.name);
  if (!name) return null;
  const param: PlaygroundOptionParam = {
    name,
    type: asOneOf(record.type, ['string', 'number', 'boolean'] as const, 'string'),
  };
  if (typeof record.required === 'boolean') param.required = record.required;
  const description = asStringOrUndefined(record.description);
  if (description) param.description = description;
  const def = record.defaultValue;
  if (
    typeof def === 'string' ||
    typeof def === 'number' ||
    typeof def === 'boolean'
  ) {
    param.defaultValue = def;
  }
  return param;
}

function toApiEndpoint(value: unknown): PlaygroundApiEndpoint | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id);
  const name = asString(record.name);
  const path = asString(record.path);
  const responseRecord = asRecord(record.response);
  if (!id || !name || !path || !responseRecord) return null;
  const status = asIntOrUndefined(responseRecord.status);
  if (status === undefined || status < 100 || status > 599) return null;
  const endpoint: PlaygroundApiEndpoint = {
    id,
    name,
    method: asOneOf(record.method, API_METHODS, 'GET'),
    path,
    params: asArray(record.params)
      .map(toOptionParam)
      .filter((param): param is PlaygroundOptionParam => param !== null)
      .slice(0, 12),
    response: {
      status,
      body: responseRecord.body ?? null,
    },
  };
  const description = asStringOrUndefined(record.description);
  if (description) endpoint.description = description;
  const bodyTemplate = asRecord(record.bodyTemplate);
  if (bodyTemplate) endpoint.bodyTemplate = bodyTemplate;
  const headers = asRecord(responseRecord.headers);
  if (headers) {
    const clean: Record<string, string> = {};
    for (const [key, headerValue] of Object.entries(headers).slice(0, 12)) {
      if (typeof headerValue === 'string' && key.length <= 80) {
        clean[key] = headerValue.slice(0, 500);
      }
    }
    if (Object.keys(clean).length > 0) endpoint.response.headers = clean;
  }
  const latencyMs = asIntOrUndefined(responseRecord.latencyMs);
  if (latencyMs !== undefined && latencyMs >= 0 && latencyMs <= 2000) {
    endpoint.response.latencyMs = latencyMs;
  }
  return endpoint;
}

function toCoupon(value: unknown): PlaygroundCoupon | null {
  const record = asRecord(value);
  if (!record) return null;
  const code = asString(record.code);
  const couponValue = asIntOrUndefined(record.value);
  if (!code || couponValue === undefined) return null;
  const coupon: PlaygroundCoupon = {
    code,
    kind: asOneOf(record.kind, ['percent', 'fixed'] as const, 'percent'),
    value: couponValue,
  };
  const minSubtotalCents = asIntOrUndefined(record.minSubtotalCents);
  if (minSubtotalCents !== undefined && minSubtotalCents >= 0) {
    coupon.minSubtotalCents = minSubtotalCents;
  }
  return coupon;
}

function toColumn(value: unknown): PlaygroundDatasetColumn | null {
  const record = asRecord(value);
  if (!record) return null;
  const key = asString(record.key);
  const label = asString(record.label);
  if (!key || !label) return null;
  return {
    key,
    label,
    type: asOneOf(record.type, ['string', 'number', 'date'] as const, 'string'),
  };
}

function toChart(value: unknown): PlaygroundChartConfig | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id);
  const title = asString(record.title);
  const x = asString(record.x);
  const y = asString(record.y);
  if (!id || !title || !x || !y) return null;
  const chart: PlaygroundChartConfig = {
    id,
    title,
    chartType: asOneOf(record.chartType, ['bar', 'line', 'area', 'pie'] as const, 'bar'),
    x,
    y,
    aggregation: asOneOf(
      record.aggregation,
      ['sum', 'avg', 'count', 'min', 'max'] as const,
      'sum',
    ),
  };
  const description = asStringOrUndefined(record.description);
  if (description) chart.description = description;
  const groupBy = asStringOrUndefined(record.groupBy);
  if (groupBy) chart.groupBy = groupBy;
  return chart;
}

function toGuidedStep(value: unknown): PlaygroundGuidedStep | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id);
  const title = asString(record.title);
  if (!id || !title) return null;
  const step: PlaygroundGuidedStep = { id, title };
  const description = asStringOrUndefined(record.description);
  if (description) step.description = description;
  const content = asStringOrUndefined(record.content);
  if (content) step.content = content;
  const checklist = asArray(record.checklist).filter(
    (item): item is string => typeof item === 'string' && item.length > 0,
  );
  if (checklist.length > 0) step.checklist = checklist.slice(0, 20);
  return step;
}

function toDatasetRow(value: unknown): Record<string, string | number> | null {
  const record = asRecord(value);
  if (!record) return null;
  const row: Record<string, string | number> = {};
  for (const [key, cell] of Object.entries(record).slice(0, 12)) {
    if (typeof cell === 'string') row[key] = cell.slice(0, 200);
    else if (typeof cell === 'number' && Number.isFinite(cell)) row[key] = cell;
  }
  return row;
}

function toModuleConfig(
  type: PlaygroundModuleType,
  value: unknown,
): PlaygroundModuleConfig | null {
  const record = asRecord(value);
  if (!record || record.type !== type) return null;
  switch (type) {
    case 'interactive-ui': {
      const items = asArray(record.items)
        .map(toPlaygroundItem)
        .filter((item): item is PlaygroundItem => item !== null);
      if (items.length === 0) return null;
      const optionsRecord = asRecord(record.options) ?? {};
      const config = {
        type: 'interactive-ui' as const,
        items,
        options: {
          ...(typeof optionsRecord.searchable === 'boolean'
            ? { searchable: optionsRecord.searchable }
            : {}),
          ...(typeof optionsRecord.categoryFilter === 'boolean'
            ? { categoryFilter: optionsRecord.categoryFilter }
            : {}),
          ...(typeof optionsRecord.sortable === 'boolean'
            ? { sortable: optionsRecord.sortable }
            : {}),
          ...(asIntOrUndefined(optionsRecord.pageSize) !== undefined
            ? { pageSize: asIntOrUndefined(optionsRecord.pageSize) }
            : {}),
          ...(typeof optionsRecord.cart === 'boolean'
            ? { cart: optionsRecord.cart }
            : {}),
        },
      };
      const datasetLabel = asStringOrUndefined(record.datasetLabel);
      return datasetLabel ? { ...config, datasetLabel } : config;
    }
    case 'api-playground': {
      const endpoints = asArray(record.endpoints)
        .map(toApiEndpoint)
        .filter((endpoint): endpoint is PlaygroundApiEndpoint => endpoint !== null);
      if (endpoints.length === 0) return null;
      return { type: 'api-playground', endpoints };
    }
    case 'simulated-app': {
      const products = asArray(record.products)
        .map(toPlaygroundItem)
        .filter((item): item is PlaygroundItem => item !== null && item.priceCents !== undefined);
      if (products.length === 0 || record.appKind !== 'ecommerce') return null;
      const shippingRecord = asRecord(record.shipping);
      const flatCents = asIntOrUndefined(shippingRecord?.flatCents);
      if (flatCents === undefined) return null;
      const config = {
        type: 'simulated-app' as const,
        appKind: 'ecommerce' as const,
        currency: asString(record.currency, 'USD') || 'USD',
        shipping: {
          flatCents,
          ...(asIntOrUndefined(shippingRecord?.freeOverCents) !== undefined
            ? { freeOverCents: asIntOrUndefined(shippingRecord?.freeOverCents) }
            : {}),
        },
        products,
        coupons: asArray(record.coupons)
          .map(toCoupon)
          .filter((coupon): coupon is PlaygroundCoupon => coupon !== null),
      };
      const taxPercent = asNumberOrUndefined(record.taxPercent);
      return taxPercent !== undefined && taxPercent >= 0 && taxPercent <= 50
        ? { ...config, taxPercent }
        : config;
    }
    case 'data-visualization': {
      const columns = asArray(record.columns)
        .map(toColumn)
        .filter((column): column is PlaygroundDatasetColumn => column !== null);
      const rows = asArray(record.rows)
        .map(toDatasetRow)
        .filter((row): row is Record<string, string | number> => row !== null);
      const charts = asArray(record.charts)
        .map(toChart)
        .filter((chart): chart is PlaygroundChartConfig => chart !== null);
      if (columns.length === 0 || rows.length === 0 || charts.length === 0) {
        return null;
      }
      return { type: 'data-visualization', columns, rows, charts };
    }
    case 'guided-demo': {
      const steps = asArray(record.steps)
        .map(toGuidedStep)
        .filter((step): step is PlaygroundGuidedStep => step !== null);
      if (steps.length === 0) return null;
      return { type: 'guided-demo', steps };
    }
    case 'external-sandbox': {
      const embedUrl = asString(record.embedUrl);
      const title = asString(record.title);
      if (!embedUrl || !title || !/^https:\/\//i.test(embedUrl)) return null;
      const provider = asOneOf<PlaygroundSandboxProvider>(
        record.provider,
        PLAYGROUND_SANDBOX_PROVIDERS,
        'generic',
      );
      const config = {
        type: 'external-sandbox' as const,
        provider,
        embedUrl,
        title,
      };
      const height = asIntOrUndefined(record.height);
      const withHeight =
        height !== undefined && height >= 200 && height <= 1200
          ? { ...config, height }
          : config;
      return typeof record.allowFullscreen === 'boolean'
        ? { ...withHeight, allowFullscreen: record.allowFullscreen }
        : withHeight;
    }
    default:
      return null;
  }
}

function toPlaygroundModule(value: unknown): PlaygroundModule | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id);
  const title = asString(record.title);
  const type = asOneOf<PlaygroundModuleType>(
    record.type,
    PLAYGROUND_MODULE_TYPES,
    'guided-demo',
  );
  const config = toModuleConfig(type, record.config);
  if (!id || !title || !config) return null;
  const module: PlaygroundModule = {
    id,
    title,
    type,
    order: asNumberOrUndefined(record.order) ?? 0,
    enabled: asBoolean(record.enabled, true),
    config,
  };
  const description = asStringOrUndefined(record.description);
  if (description) module.description = description;
  const instructions = asStringOrUndefined(record.instructions);
  if (instructions) module.instructions = instructions;
  return module;
}

export function toProjectPlayground(doc: Document): ProjectPlayground {
  const now = new Date();
  const modules = asArray(doc.modules)
    .map(toPlaygroundModule)
    .filter((module): module is PlaygroundModule => module !== null)
    .sort((a, b) => a.order - b.order);
  const coverImage = toGalleryItem(doc.coverImage);
  const playground: ProjectPlayground = {
    id: asString(doc.id),
    projectId: asString(doc.projectId),
    projectSlug: asString(doc.projectSlug),
    slug: asString(doc.slug),
    title: asString(doc.title),
    playgroundType: asOneOf<PlaygroundType>(
      doc.playgroundType,
      PLAYGROUND_TYPES,
      'interactive-ui',
    ),
    difficulty: asOneOf<TourDifficulty>(
      doc.difficulty,
      ['beginner', 'intermediate', 'advanced'] as const,
      'beginner',
    ),
    audience: asOneOf<TourAudience>(
      doc.audience,
      ['general', 'developer', 'technical', 'recruiter', 'custom'] as const,
      'general',
    ),
    visibility: asOneOf<DocVisibility>(
      doc.visibility,
      ['public', 'unlisted', 'private'] as const,
      'private',
    ),
    status: asOneOf<PlaygroundStatus>(
      doc.status,
      PLAYGROUND_STATUSES,
      'draft',
    ),
    featured: asBoolean(doc.featured, false),
    order: asNumberOrUndefined(doc.order) ?? 0,
    modules,
    createdAt: asRequiredDate(doc.createdAt, now),
    updatedAt: asRequiredDate(doc.updatedAt, now),
    publishedAt: asDate(doc.publishedAt),
  };
  const subtitle = asStringOrUndefined(doc.subtitle);
  if (subtitle) playground.subtitle = subtitle;
  const description = asStringOrUndefined(doc.description);
  if (description) playground.description = description;
  if (coverImage) playground.coverImage = coverImage;
  const duration = asNumberOrUndefined(doc.estimatedDurationMinutes);
  if (duration !== undefined) playground.estimatedDurationMinutes = duration;
  const audienceLabel = asStringOrUndefined(doc.audienceLabel);
  if (audienceLabel) playground.audienceLabel = audienceLabel;
  const demoNotice = asStringOrUndefined(doc.demoNotice);
  if (demoNotice) playground.demoNotice = demoNotice;
  return playground;
}
