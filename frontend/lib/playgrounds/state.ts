import type { PublicPlaygroundModule } from "@/types/playground";

export interface PlaygroundProgress {
  currentModuleId: string | null;
  completedModuleIds: string[];
  startedAt: string;
  lastVisitedAt: string;
}

const PROGRESS_PREFIX = "pu-playground-progress";
const STATE_PREFIX = "pu-playground-state";
const SCHEMA_VERSION = 1;
/** Hard cap so corrupt/abusive payloads can never exhaust storage. */
const MAX_STATE_BYTES = 64 * 1024;

interface StoredProgress extends PlaygroundProgress {
  version: number;
}

interface StoredModuleState {
  version: number;
  state: unknown;
}

function progressKey(projectSlug: string, playgroundSlug: string): string {
  return `${PROGRESS_PREFIX}:${projectSlug}:${playgroundSlug}`;
}

function stateKey(
  projectSlug: string,
  playgroundSlug: string,
  moduleId: string,
): string {
  return `${STATE_PREFIX}:${projectSlug}:${playgroundSlug}:${moduleId}`;
}

function isValidProgress(value: unknown): value is StoredProgress {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    record.version === SCHEMA_VERSION &&
    (record.currentModuleId === null ||
      typeof record.currentModuleId === "string") &&
    Array.isArray(record.completedModuleIds) &&
    record.completedModuleIds.every((id) => typeof id === "string") &&
    typeof record.startedAt === "string" &&
    typeof record.lastVisitedAt === "string"
  );
}

/**
 * Reads stored progress for a playground, discarding module ids that no
 * longer exist. Completion is tracked by module id so reordering modules
 * keeps state.
 */
export function readPlaygroundProgress(
  projectSlug: string,
  playgroundSlug: string,
  modules: Pick<PublicPlaygroundModule, "id">[],
): PlaygroundProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(
      progressKey(projectSlug, playgroundSlug),
    );
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidProgress(parsed)) return null;
    const validIds = new Set(modules.map((module) => module.id));
    const completedModuleIds = parsed.completedModuleIds.filter((id) =>
      validIds.has(id),
    );
    const currentModuleId =
      parsed.currentModuleId && validIds.has(parsed.currentModuleId)
        ? parsed.currentModuleId
        : null;
    return {
      currentModuleId,
      completedModuleIds,
      startedAt: parsed.startedAt,
      lastVisitedAt: parsed.lastVisitedAt,
    };
  } catch {
    return null;
  }
}

export function writePlaygroundProgress(
  projectSlug: string,
  playgroundSlug: string,
  progress: PlaygroundProgress,
): void {
  if (typeof window === "undefined") return;
  try {
    const stored: StoredProgress = { version: SCHEMA_VERSION, ...progress };
    window.localStorage.setItem(
      progressKey(projectSlug, playgroundSlug),
      JSON.stringify(stored),
    );
  } catch {
    // Storage unavailable or full — progress is best-effort.
  }
}

/**
 * Reads persisted state for a single module. Returns null for missing,
 * corrupt, oversized, or schema-mismatched payloads so modules always
 * start from a clean, safe initial state.
 */
export function readModuleState<T>(
  projectSlug: string,
  playgroundSlug: string,
  moduleId: string,
  isValid: (value: unknown) => value is T,
): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(
      stateKey(projectSlug, playgroundSlug, moduleId),
    );
    if (!raw || raw.length > MAX_STATE_BYTES) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    if (record.version !== SCHEMA_VERSION) return null;
    if (!isValid(record.state)) return null;
    return record.state;
  } catch {
    return null;
  }
}

export function writeModuleState(
  projectSlug: string,
  playgroundSlug: string,
  moduleId: string,
  state: unknown,
): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(state);
    if (serialized.length > MAX_STATE_BYTES) return;
    const stored: StoredModuleState = {
      version: SCHEMA_VERSION,
      state: JSON.parse(serialized) as unknown,
    };
    window.localStorage.setItem(
      stateKey(projectSlug, playgroundSlug, moduleId),
      JSON.stringify(stored),
    );
  } catch {
    // Storage unavailable, full, or state not serializable — best-effort.
  }
}

export function clearModuleState(
  projectSlug: string,
  playgroundSlug: string,
  moduleId: string,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(
      stateKey(projectSlug, playgroundSlug, moduleId),
    );
  } catch {
    // Ignore storage errors.
  }
}

export function clearPlaygroundState(
  projectSlug: string,
  playgroundSlug: string,
  moduleIds: string[],
): void {
  if (typeof window === "undefined") return;
  for (const moduleId of moduleIds) {
    clearModuleState(projectSlug, playgroundSlug, moduleId);
  }
  try {
    window.localStorage.removeItem(progressKey(projectSlug, playgroundSlug));
  } catch {
    // Ignore storage errors.
  }
}

export function createInitialProgress(): PlaygroundProgress {
  const now = new Date().toISOString();
  return {
    currentModuleId: null,
    completedModuleIds: [],
    startedAt: now,
    lastVisitedAt: now,
  };
}
