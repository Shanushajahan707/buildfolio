import type { Document, ObjectId } from 'mongodb';
import type {
  Theme,
  ThemeColorTokens,
  ThemeStatus,
  ThemeTokens,
  ThemeTypographyTokens,
  ThemeMotionTokens,
} from '../entities/theme.entity.js';

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

const DEFAULT_COLORS: ThemeColorTokens = {
  background: '#0b0f0e',
  surface: '#101613',
  raised: '#151d1a',
  primary: '#2dd4bf',
  accent: '#a7f3d0',
  foreground: '#f3efe6',
  muted: '#9fb3ac',
  border: '#2a3a35',
};

function toTokens(value: unknown): ThemeTokens {
  const record =
    typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  const colorsRecord =
    typeof record.colors === 'object' && record.colors !== null
      ? (record.colors as Record<string, unknown>)
      : {};

  const colors: ThemeColorTokens = { ...DEFAULT_COLORS };
  for (const key of Object.keys(colors) as Array<keyof ThemeColorTokens>) {
    const token = colorsRecord[key];
    if (typeof token === 'string' && token) {
      colors[key] = token;
    }
  }

  const typography: ThemeTypographyTokens = {};
  const typographyRecord =
    typeof record.typography === 'object' && record.typography !== null
      ? (record.typography as Record<string, unknown>)
      : {};
  for (const key of ['displayFont', 'bodyFont', 'monoFont'] as const) {
    const token = typographyRecord[key];
    if (typeof token === 'string' && token) {
      typography[key] = token;
    }
  }

  const motion: ThemeMotionTokens = {};
  const motionRecord =
    typeof record.motion === 'object' && record.motion !== null
      ? (record.motion as Record<string, unknown>)
      : {};
  if (typeof motionRecord.smoothScroll === 'boolean') {
    motion.smoothScroll = motionRecord.smoothScroll;
  }

  return {
    colors,
    ...(Object.keys(typography).length > 0 ? { typography } : {}),
    ...(Object.keys(motion).length > 0 ? { motion } : {}),
  };
}

export function toTheme(doc: Document): Theme {
  const id = doc._id as ObjectId;
  const description = typeof doc.description === 'string' ? doc.description : null;
  return {
    id: typeof id?.toHexString === 'function' ? id.toHexString() : String(id),
    slug: asString(doc.slug),
    name: asString(doc.name),
    description,
    status: asString(doc.status, 'draft') as ThemeStatus,
    isDefault: doc.isDefault === true,
    isActive: doc.isActive === true,
    tokens: toTokens(doc.tokens),
    version: typeof doc.version === 'number' ? doc.version : 1,
    publishedAt: asDate(doc.publishedAt),
    createdAt: asDate(doc.createdAt) ?? new Date(0),
    updatedAt: asDate(doc.updatedAt) ?? new Date(0),
  };
}
