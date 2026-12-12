import {
  DEFAULT_DISCOVERY_LIMITS,
  DEFAULT_RECOMMENDATION_WEIGHTS,
  type DiscoveryConfig,
} from '../entities/recommendation.entity.js';
import type { DiscoveryRepository } from '../repositories/discovery.repository.js';
import type {
  DiscoveryConfigInput,
  DiscoveryOverrideInput,
} from '../validators/index.js';
import { AppError } from '../utils/app-error.js';

export interface DiscoveryAdminDeps {
  discovery: DiscoveryRepository;
}

export interface DiscoveryOverrideDto {
  resourceType: string;
  slug: string;
  excluded: boolean;
  pinned: boolean;
  priority: number;
  updatedAt: string;
}

export interface DiscoveryConfigDto {
  weights: DiscoveryConfig['weights'];
  limits: DiscoveryConfig['limits'];
  updatedAt: string | null;
  isDefault: boolean;
}

export async function listDiscoveryOverrides(
  deps: DiscoveryAdminDeps,
): Promise<{ items: DiscoveryOverrideDto[] }> {
  const overrides = await deps.discovery.listOverrides();
  return {
    items: overrides.map((override) => ({
      resourceType: override.resourceType,
      slug: override.slug,
      excluded: override.excluded,
      pinned: override.pinned,
      priority: override.priority,
      updatedAt: override.updatedAt.toISOString(),
    })),
  };
}

export async function upsertDiscoveryOverride(
  deps: DiscoveryAdminDeps,
  resourceType: 'project' | 'learning-path',
  slug: string,
  input: DiscoveryOverrideInput,
): Promise<DiscoveryOverrideDto> {
  const override = await deps.discovery.upsertOverride(resourceType, slug, {
    ...(input.excluded !== undefined ? { excluded: input.excluded } : {}),
    ...(input.pinned !== undefined ? { pinned: input.pinned } : {}),
    ...(input.priority !== undefined ? { priority: input.priority } : {}),
  });
  return {
    resourceType: override.resourceType,
    slug: override.slug,
    excluded: override.excluded,
    pinned: override.pinned,
    priority: override.priority,
    updatedAt: override.updatedAt.toISOString(),
  };
}

export async function deleteDiscoveryOverride(
  deps: DiscoveryAdminDeps,
  resourceType: 'project' | 'learning-path',
  slug: string,
): Promise<void> {
  const deleted = await deps.discovery.deleteOverride(resourceType, slug);
  if (!deleted) {
    throw new AppError(404, 'Discovery override not found', 'OVERRIDE_NOT_FOUND');
  }
}

export async function getDiscoveryConfig(
  deps: DiscoveryAdminDeps,
): Promise<DiscoveryConfigDto> {
  const config = await deps.discovery.getConfig();
  if (!config) {
    return {
      weights: { ...DEFAULT_RECOMMENDATION_WEIGHTS },
      limits: { ...DEFAULT_DISCOVERY_LIMITS },
      updatedAt: null,
      isDefault: true,
    };
  }
  return {
    weights: config.weights,
    limits: config.limits,
    updatedAt: config.updatedAt.toISOString(),
    isDefault: false,
  };
}

export async function saveDiscoveryConfig(
  deps: DiscoveryAdminDeps,
  input: DiscoveryConfigInput,
): Promise<DiscoveryConfigDto> {
  const current = await deps.discovery.getConfig();
  const merged = {
    weights: {
      ...(current?.weights ?? DEFAULT_RECOMMENDATION_WEIGHTS),
      ...(input.weights ?? {}),
    },
    limits: {
      ...(current?.limits ?? DEFAULT_DISCOVERY_LIMITS),
      ...(input.limits ?? {}),
    },
  };
  const saved = await deps.discovery.saveConfig(merged);
  return {
    weights: saved.weights,
    limits: saved.limits,
    updatedAt: saved.updatedAt.toISOString(),
    isDefault: false,
  };
}
