import type { PublicTourStep } from "@/types/tour";

export interface TourProgress {
  currentStepId: string | null;
  completedStepIds: string[];
  skippedStepIds: string[];
  completed: boolean;
  startedAt: string;
  lastVisitedAt: string;
}

const STORAGE_PREFIX = "pu-tour-progress";
const SCHEMA_VERSION = 1;

interface StoredProgress extends TourProgress {
  version: number;
}

function storageKey(projectSlug: string, tourSlug: string): string {
  return `${STORAGE_PREFIX}:${projectSlug}:${tourSlug}`;
}

function isValidProgress(value: unknown): value is StoredProgress {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    record.version === SCHEMA_VERSION &&
    (record.currentStepId === null || typeof record.currentStepId === "string") &&
    Array.isArray(record.completedStepIds) &&
    record.completedStepIds.every((id) => typeof id === "string") &&
    Array.isArray(record.skippedStepIds) &&
    record.skippedStepIds.every((id) => typeof id === "string") &&
    typeof record.completed === "boolean" &&
    typeof record.startedAt === "string" &&
    typeof record.lastVisitedAt === "string"
  );
}

/**
 * Reads stored progress for a tour, discarding step ids that no longer exist
 * in the current tour definition. Reordered steps keep their completed ids
 * because completion is tracked by id, not index.
 */
export function readTourProgress(
  projectSlug: string,
  tourSlug: string,
  steps: Pick<PublicTourStep, "id">[],
): TourProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(projectSlug, tourSlug));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidProgress(parsed)) return null;
    const validIds = new Set(steps.map((step) => step.id));
    const completedStepIds = parsed.completedStepIds.filter((id) =>
      validIds.has(id),
    );
    const skippedStepIds = parsed.skippedStepIds.filter((id) =>
      validIds.has(id),
    );
    const currentStepId =
      parsed.currentStepId && validIds.has(parsed.currentStepId)
        ? parsed.currentStepId
        : null;
    return {
      currentStepId,
      completedStepIds,
      skippedStepIds,
      completed: parsed.completed,
      startedAt: parsed.startedAt,
      lastVisitedAt: parsed.lastVisitedAt,
    };
  } catch {
    return null;
  }
}

export function writeTourProgress(
  projectSlug: string,
  tourSlug: string,
  progress: TourProgress,
): void {
  if (typeof window === "undefined") return;
  try {
    const stored: StoredProgress = { version: SCHEMA_VERSION, ...progress };
    window.localStorage.setItem(
      storageKey(projectSlug, tourSlug),
      JSON.stringify(stored),
    );
  } catch {
    // Storage unavailable or full — progress is best-effort.
  }
}

export function clearTourProgress(
  projectSlug: string,
  tourSlug: string,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(projectSlug, tourSlug));
  } catch {
    // Ignore storage errors.
  }
}

export function createInitialProgress(): TourProgress {
  const now = new Date().toISOString();
  return {
    currentStepId: null,
    completedStepIds: [],
    skippedStepIds: [],
    completed: false,
    startedAt: now,
    lastVisitedAt: now,
  };
}
