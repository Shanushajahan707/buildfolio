import type {
  DiscoveryConfig,
  DiscoveryLimits,
  DiscoveryOverride,
  DiscoveryOverrideResourceType,
  RecommendationWeights,
} from '../entities/recommendation.entity.js';

export type DiscoveryOverridePatch = {
  excluded?: boolean;
  pinned?: boolean;
  priority?: number;
};

export interface DiscoveryRepository {
  listOverrides(): Promise<DiscoveryOverride[]>;
  upsertOverride(
    resourceType: DiscoveryOverrideResourceType,
    slug: string,
    patch: DiscoveryOverridePatch,
  ): Promise<DiscoveryOverride>;
  deleteOverride(
    resourceType: DiscoveryOverrideResourceType,
    slug: string,
  ): Promise<boolean>;
  getConfig(): Promise<DiscoveryConfig | null>;
  saveConfig(config: {
    weights?: { [K in keyof RecommendationWeights]?: number | undefined };
    limits?: { [K in keyof DiscoveryLimits]?: number | undefined };
  }): Promise<DiscoveryConfig>;
}
