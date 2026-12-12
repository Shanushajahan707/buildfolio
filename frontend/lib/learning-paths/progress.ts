import type { PublicLearningPathDetail } from "@/types/learning-path";

export interface LearningPathProgress {
  currentItemId: string | null;
  completedItemIds: string[];
  skippedItemIds: string[];
  /** itemId -> best assessment percent (0-100) for knowledge-check items. */
  assessmentScores: Record<string, number>;
  /** itemId -> ISO timestamp of last completion, for ordering-safe resume. */
  completedAt: Record<string, string>;
  startedAt: string;
  lastVisitedAt: string;
  completed: boolean;
}

const STORAGE_PREFIX = "pu-learning-path-progress";
const SCHEMA_VERSION = 1;

interface StoredProgress extends LearningPathProgress {
  version: number;
}

function storageKey(pathSlug: string): string {
  return `${STORAGE_PREFIX}:${pathSlug}`;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string");
}

function isStringNumberRecord(value: unknown): value is Record<string, number> {
  if (typeof value !== "object" || value === null) return false;
  return Object.values(value).every((v) => typeof v === "number");
}

function isStringStringRecord(value: unknown): value is Record<string, string> {
  if (typeof value !== "object" || value === null) return false;
  return Object.values(value).every((v) => typeof v === "string");
}

function isValidProgress(value: unknown): value is StoredProgress {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    record.version === SCHEMA_VERSION &&
    (record.currentItemId === null || typeof record.currentItemId === "string") &&
    isStringArray(record.completedItemIds) &&
    isStringArray(record.skippedItemIds) &&
    isStringNumberRecord(record.assessmentScores) &&
    isStringStringRecord(record.completedAt) &&
    typeof record.startedAt === "string" &&
    typeof record.lastVisitedAt === "string" &&
    typeof record.completed === "boolean"
  );
}

function allItemIds(path: PublicLearningPathDetail): Set<string> {
  const ids = new Set<string>();
  for (const section of path.sections) {
    for (const item of section.items) {
      ids.add(item.id);
    }
  }
  return ids;
}

function flatItems(path: PublicLearningPathDetail) {
  return path.sections.flatMap((section) =>
    section.items.map((item) => ({ ...item, sectionId: section.id })),
  );
}

/**
 * Reads stored progress for a learning path, discarding item ids that no
 * longer exist and preserving completion across section/item reordering
 * (completion is tracked by stable item id, not position).
 */
export function readLearningPathProgress(
  path: PublicLearningPathDetail,
): LearningPathProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(path.slug));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidProgress(parsed)) return null;
    const validIds = allItemIds(path);
    const completedItemIds = parsed.completedItemIds.filter((id) =>
      validIds.has(id),
    );
    const skippedItemIds = parsed.skippedItemIds.filter((id) =>
      validIds.has(id),
    );
    const assessmentScores: Record<string, number> = {};
    for (const [id, score] of Object.entries(parsed.assessmentScores)) {
      if (validIds.has(id)) assessmentScores[id] = score;
    }
    const completedAt: Record<string, string> = {};
    for (const [id, at] of Object.entries(parsed.completedAt)) {
      if (validIds.has(id)) completedAt[id] = at;
    }
    const currentItemId =
      parsed.currentItemId && validIds.has(parsed.currentItemId)
        ? parsed.currentItemId
        : null;
    return {
      currentItemId,
      completedItemIds,
      skippedItemIds,
      assessmentScores,
      completedAt,
      startedAt: parsed.startedAt,
      lastVisitedAt: parsed.lastVisitedAt,
      completed: parsed.completed,
    };
  } catch {
    return null;
  }
}

export function writeLearningPathProgress(
  pathSlug: string,
  progress: LearningPathProgress,
): void {
  if (typeof window === "undefined") return;
  try {
    const stored: StoredProgress = {
      version: SCHEMA_VERSION,
      ...progress,
    };
    window.localStorage.setItem(
      storageKey(pathSlug),
      JSON.stringify(stored),
    );
  } catch {
    // Storage unavailable or full — progress is best-effort.
  }
}

export function clearLearningPathProgress(pathSlug: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(pathSlug));
  } catch {
    // Ignore storage errors.
  }
}

export function createInitialLearningProgress(): LearningPathProgress {
  const now = new Date().toISOString();
  return {
    currentItemId: null,
    completedItemIds: [],
    skippedItemIds: [],
    assessmentScores: {},
    completedAt: {},
    startedAt: now,
    lastVisitedAt: now,
    completed: false,
  };
}

export interface LearningProgressSummary {
  totalItems: number;
  requiredItems: number;
  completedCount: number;
  skippedCount: number;
  requiredCompleted: number;
  requiredTotal: number;
  percent: number;
  isComplete: boolean;
}

/** Overall completion percentage — required items gate `isComplete`. */
export function summarizeLearningProgress(
  path: PublicLearningPathDetail,
  progress: LearningPathProgress,
): LearningProgressSummary {
  const items = flatItems(path);
  const completed = new Set(progress.completedItemIds);
  const skipped = new Set(progress.skippedItemIds);
  const required = items.filter((item) => item.required);
  const requiredDone = required.filter(
    (item) => completed.has(item.id) || skipped.has(item.id),
  ).length;
  const doneCount = items.filter(
    (item) => completed.has(item.id) || skipped.has(item.id),
  ).length;
  const percent =
    items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;
  return {
    totalItems: items.length,
    requiredItems: required.length,
    completedCount: completed.size,
    skippedCount: skipped.size,
    requiredCompleted: requiredDone,
    requiredTotal: required.length,
    percent,
    isComplete: required.length > 0 && requiredDone === required.length,
  };
}

/** First incomplete required item in path order — the resume target. */
export function nextLearningItem(
  path: PublicLearningPathDetail,
  progress: LearningPathProgress,
): { sectionId: string; itemId: string } | null {
  const done = new Set([
    ...progress.completedItemIds,
    ...progress.skippedItemIds,
  ]);
  for (const section of path.sections) {
    for (const item of section.items) {
      if (item.required && !done.has(item.id)) {
        return { sectionId: section.id, itemId: item.id };
      }
    }
  }
  return null;
}
