import {
  DISCOVERY_CONTENT_TYPES,
  DISCOVERY_DIFFICULTY_LEVELS,
  DISCOVERY_LIMITS,
  DISCOVERY_PREFERENCE_VERSION,
  EMPTY_DISCOVERY_PREFERENCES,
  type DiscoveryContentType,
  type DiscoveryDifficultyLevel,
  type VisitorDiscoveryPreferences,
} from "@/types/discovery";
import type { ProjectCategory } from "@/types/project";
import { PROJECT_APPROACHES } from "@/types/project";

export const DISCOVERY_PREFERENCES_KEY = "pu-discovery-preferences";

const PROJECT_CATEGORIES: readonly ProjectCategory[] = [
  "personal",
  "client",
  "business",
  "experimental",
  "learning",
  "open-source",
];

const APPROACH_VALUES = new Set<string>(PROJECT_APPROACHES);
const CATEGORY_VALUES = new Set<string>(PROJECT_CATEGORIES);
const CONTENT_VALUES = new Set<string>(DISCOVERY_CONTENT_TYPES);
const DIFFICULTY_VALUES = new Set<string>(DISCOVERY_DIFFICULTY_LEVELS);
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function asStringArray(value: unknown, maxLength: number, maxItems: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    const trimmed = entry.trim().slice(0, maxLength);
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

function asEnumArray<T extends string>(
  value: unknown,
  allowed: ReadonlySet<string>,
  maxItems: number,
): T[] {
  if (!Array.isArray(value)) return [];
  const out: T[] = [];
  for (const entry of value) {
    if (typeof entry !== "string" || !allowed.has(entry)) continue;
    if (out.includes(entry as T)) continue;
    out.push(entry as T);
    if (out.length >= maxItems) break;
  }
  return out;
}

/**
 * Runtime-validates an unknown payload (e.g. from localStorage) into a
 * VisitorDiscoveryPreferences object. Invalid or stale shapes recover to safe
 * defaults rather than throwing.
 */
export function parseDiscoveryPreferences(
  value: unknown,
): VisitorDiscoveryPreferences {
  if (typeof value !== "object" || value === null) {
    return { ...EMPTY_DISCOVERY_PREFERENCES };
  }
  const record = value as Record<string, unknown>;
  const version =
    typeof record.version === "number" ? record.version : DISCOVERY_PREFERENCE_VERSION;
  if (version !== DISCOVERY_PREFERENCE_VERSION) {
    return { ...EMPTY_DISCOVERY_PREFERENCES };
  }
  const interests =
    typeof record.interests === "object" && record.interests !== null
      ? (record.interests as Record<string, unknown>)
      : {};

  const excludedRaw = Array.isArray(record.excludedProjectIds)
    ? record.excludedProjectIds
    : [];
  const excludedProjectIds = excludedRaw
    .filter(
      (entry): entry is string =>
        typeof entry === "string" && SLUG_PATTERN.test(entry) && entry.length <= 120,
    )
    .slice(0, DISCOVERY_LIMITS.maxExcludedProjectIds);

  return {
    version: DISCOVERY_PREFERENCE_VERSION,
    interests: {
      technologies: asStringArray(
        interests.technologies,
        DISCOVERY_LIMITS.maxTechnologies * 8,
        DISCOVERY_LIMITS.maxTechnologies,
      ),
      categories: asEnumArray<ProjectCategory>(
        interests.categories,
        CATEGORY_VALUES,
        DISCOVERY_LIMITS.maxCategories,
      ),
      developmentApproaches: asEnumArray<string>(
        interests.developmentApproaches,
        APPROACH_VALUES,
        DISCOVERY_LIMITS.maxDevelopmentApproaches,
      ),
      difficultyLevels: asEnumArray<DiscoveryDifficultyLevel>(
        interests.difficultyLevels,
        DIFFICULTY_VALUES,
        DISCOVERY_LIMITS.maxDifficultyLevels,
      ),
      topics: asStringArray(
        interests.topics,
        DISCOVERY_LIMITS.maxTopics * 8,
        DISCOVERY_LIMITS.maxTopics,
      ),
    },
    preferredContentTypes: asEnumArray<DiscoveryContentType>(
      record.preferredContentTypes,
      CONTENT_VALUES,
      DISCOVERY_LIMITS.maxContentTypes,
    ),
    excludedProjectIds: [...new Set(excludedProjectIds)],
    updatedAt:
      typeof record.updatedAt === "string" ? record.updatedAt : new Date(0).toISOString(),
  };
}

export function loadDiscoveryPreferences(): VisitorDiscoveryPreferences {
  if (typeof window === "undefined") {
    return { ...EMPTY_DISCOVERY_PREFERENCES };
  }
  try {
    const raw = window.localStorage.getItem(DISCOVERY_PREFERENCES_KEY);
    if (!raw) {
      return { ...EMPTY_DISCOVERY_PREFERENCES };
    }
    return parseDiscoveryPreferences(JSON.parse(raw));
  } catch {
    return { ...EMPTY_DISCOVERY_PREFERENCES };
  }
}

export function saveDiscoveryPreferences(
  preferences: VisitorDiscoveryPreferences,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      DISCOVERY_PREFERENCES_KEY,
      JSON.stringify({ ...preferences, updatedAt: new Date().toISOString() }),
    );
  } catch {
    // Storage may be unavailable (private mode, quota) — fail silently.
  }
}

export function clearDiscoveryPreferences(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DISCOVERY_PREFERENCES_KEY);
  } catch {
    // ignore
  }
}
