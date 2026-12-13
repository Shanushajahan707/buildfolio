import { randomUUID } from 'node:crypto';
import type { Collection, Db, Document } from 'mongodb';
import {
  DEFAULT_DISCOVERY_LIMITS,
  DEFAULT_RECOMMENDATION_WEIGHTS,
  type DiscoveryConfig,
  type DiscoveryOverride,
  type DiscoveryOverrideResourceType,
} from '../entities/recommendation.entity.js';
import type {
  DiscoveryOverridePatch,
  DiscoveryRepository,
} from '../repositories/discovery.repository.js';

const CONFIG_ID = 'default';

function overrides(db: Db): Collection<Document> {
  return db.collection('discovery_overrides');
}

function config(db: Db): Collection<Document> {
  return db.collection('discovery_config');
}

function toOverride(doc: Document): DiscoveryOverride {
  return {
    resourceType: doc.resourceType as DiscoveryOverrideResourceType,
    slug: String(doc.slug),
    excluded: Boolean(doc.excluded),
    pinned: Boolean(doc.pinned),
    priority: typeof doc.priority === 'number' ? doc.priority : 0,
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt : new Date(doc.updatedAt),
  };
}

function mergeWeights(value: unknown): DiscoveryConfig['weights'] {
  const input =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : {};
  const out = { ...DEFAULT_RECOMMENDATION_WEIGHTS };
  for (const key of Object.keys(out) as (keyof typeof out)[]) {
    const raw = input[key];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      out[key] = Math.min(100, Math.max(0, raw));
    }
  }
  return out;
}

function mergeLimits(value: unknown): DiscoveryConfig['limits'] {
  const input =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : {};
  const out = { ...DEFAULT_DISCOVERY_LIMITS };
  const bounds: Record<keyof typeof out, [number, number]> = {
    projectsPerSection: [1, 24],
    learningPathsPerSection: [1, 16],
    resourcesPerSection: [1, 16],
    minScore: [0, 100],
  };
  for (const key of Object.keys(out) as (keyof typeof out)[]) {
    const raw = input[key];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      const [min, max] = bounds[key];
      out[key] = Math.min(max, Math.max(min, Math.round(raw)));
    }
  }
  return out;
}

export function createDiscoveryRepository(db: Db): DiscoveryRepository {
  return {
    async listOverrides() {
      const docs = await overrides(db).find({}).sort({ slug: 1 }).toArray();
      return docs.map(toOverride);
    },

    async upsertOverride(resourceType, slug, patch: DiscoveryOverridePatch) {
      const now = new Date();
      const existing = await overrides(db).findOne({ resourceType, slug });
      const next = {
        resourceType,
        slug,
        excluded: patch.excluded ?? Boolean(existing?.excluded),
        pinned: patch.pinned ?? Boolean(existing?.pinned),
        priority:
          patch.priority ??
          (typeof existing?.priority === 'number' ? existing.priority : 0),
        updatedAt: now,
      };
      await overrides(db).updateOne(
        { resourceType, slug },
        { $set: next, $setOnInsert: { id: randomUUID() } },
        { upsert: true },
      );
      return toOverride({ ...next });
    },

    async deleteOverride(resourceType, slug) {
      const result = await overrides(db).deleteOne({ resourceType, slug });
      return result.deletedCount > 0;
    },

    async getConfig() {
      const doc = await config(db).findOne({ key: CONFIG_ID });
      if (!doc) return null;
      return {
        weights: mergeWeights(doc.weights),
        limits: mergeLimits(doc.limits),
        updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt : new Date(),
      };
    },

    async saveConfig(input) {
      const now = new Date();
      const doc = {
        key: CONFIG_ID,
        weights: mergeWeights(input.weights),
        limits: mergeLimits(input.limits),
        updatedAt: now,
      };
      await config(db).updateOne(
        { key: CONFIG_ID },
        { $set: doc },
        { upsert: true },
      );
      return { ...doc } satisfies DiscoveryConfig;
    },
  };
}
