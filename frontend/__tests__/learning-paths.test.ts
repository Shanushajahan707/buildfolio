import {
  clearLearningPathProgress,
  createInitialLearningProgress,
  nextLearningItem,
  readLearningPathProgress,
  summarizeLearningProgress,
  writeLearningPathProgress,
} from "@/lib/learning-paths/progress";
import type {
  PublicLearningPathDetail,
  PublicLearningPathItem,
  PublicLearningPathSection,
} from "@/types/learning-path";

function makeItem(
  id: string,
  overrides: Partial<PublicLearningPathItem> = {},
): PublicLearningPathItem {
  return {
    id,
    sectionId: "sec-1",
    title: `Item ${id}`,
    description: null,
    type: "custom-content",
    order: 0,
    required: true,
    estimatedDurationMinutes: null,
    instructions: null,
    completionCriteria: [],
    available: true,
    unavailableReason: null,
    resource: {
      kind: "custom-content",
      href: null,
      external: false,
      projectSlug: null,
      projectTitle: null,
      resourceTitle: null,
      content: [{ id: "b1", type: "text", text: "Hi" }],
      questions: null,
      passScorePercent: null,
      instructions: null,
      criteria: null,
      reflectionPrompt: null,
    },
    ...overrides,
  };
}

function makeSection(
  id: string,
  items: PublicLearningPathItem[],
): PublicLearningPathSection {
  return {
    id,
    title: `Section ${id}`,
    description: null,
    order: 0,
    items,
  };
}

function makePath(
  sections: PublicLearningPathSection[],
): PublicLearningPathDetail {
  return {
    slug: "test-path",
    title: "Test Path",
    subtitle: null,
    description: null,
    coverImage: null,
    category: null,
    difficulty: "beginner",
    audience: "general",
    audienceLabel: null,
    estimatedDurationMinutes: null,
    visibility: "public",
    tags: [],
    prerequisites: [],
    objectives: [],
    outcomes: [],
    sectionCount: sections.length,
    itemCount: sections.reduce((sum, s) => sum + s.items.length, 0),
    sections,
    publishedAt: null,
  };
}

const PATH = makePath([
  makeSection("sec-1", [
    makeItem("a"),
    makeItem("b", { required: false }),
  ]),
  makeSection("sec-2", [makeItem("c")]),
]);

describe("learning path progress", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("returns null when nothing is stored", () => {
    expect(readLearningPathProgress(PATH)).toBeNull();
  });

  it("round-trips progress through localStorage", () => {
    const progress = {
      ...createInitialLearningProgress(),
      currentItemId: "b",
      completedItemIds: ["a"],
      completedAt: { a: "2026-01-01T00:00:00.000Z" },
    };
    writeLearningPathProgress(PATH.slug, progress);
    const read = readLearningPathProgress(PATH);
    expect(read?.currentItemId).toBe("b");
    expect(read?.completedItemIds).toEqual(["a"]);
    expect(read?.completedAt.a).toBe("2026-01-01T00:00:00.000Z");
  });

  it("recovers from corrupt JSON", () => {
    window.localStorage.setItem(
      "pu-learning-path-progress:test-path",
      "{not json",
    );
    expect(readLearningPathProgress(PATH)).toBeNull();
  });

  it("discards progress with an unsupported schema version", () => {
    window.localStorage.setItem(
      "pu-learning-path-progress:test-path",
      JSON.stringify({ version: 99, completedItemIds: ["a"] }),
    );
    expect(readLearningPathProgress(PATH)).toBeNull();
  });

  it("drops item ids that no longer exist (removed items)", () => {
    const progress = {
      ...createInitialLearningProgress(),
      currentItemId: "ghost",
      completedItemIds: ["a", "deleted-item"],
      skippedItemIds: ["also-gone"],
      assessmentScores: { a: 80, ghost: 50 },
      completedAt: { a: "2026-01-01T00:00:00.000Z", ghost: "x" },
    };
    writeLearningPathProgress(PATH.slug, progress);
    const read = readLearningPathProgress(PATH);
    expect(read?.completedItemIds).toEqual(["a"]);
    expect(read?.skippedItemIds).toEqual([]);
    expect(read?.assessmentScores).toEqual({ a: 80 });
    expect(read?.completedAt).toEqual({
      a: "2026-01-01T00:00:00.000Z",
    });
    // currentItemId pointing at a removed item falls back to null
    expect(read?.currentItemId).toBeNull();
  });

  it("preserves completion across item reordering (stable ids)", () => {
    const reordered = makePath([
      makeSection("sec-2", [makeItem("c")]),
      makeSection("sec-1", [
        makeItem("b", { required: false }),
        makeItem("a"),
      ]),
    ]);
    const progress = {
      ...createInitialLearningProgress(),
      completedItemIds: ["a"],
    };
    writeLearningPathProgress(PATH.slug, progress);
    const read = readLearningPathProgress(reordered);
    expect(read?.completedItemIds).toEqual(["a"]);
    const summary = summarizeLearningProgress(reordered, read!);
    expect(summary.completedCount).toBe(1);
  });

  it("keeps progress isolated per path slug", () => {
    const other = { ...PATH, slug: "other-path" };
    writeLearningPathProgress(PATH.slug, {
      ...createInitialLearningProgress(),
      completedItemIds: ["a"],
    });
    expect(readLearningPathProgress(other)).toBeNull();
  });

  it("clears progress for a single path only", () => {
    writeLearningPathProgress(PATH.slug, createInitialLearningProgress());
    writeLearningPathProgress("other-path", createInitialLearningProgress());
    clearLearningPathProgress(PATH.slug);
    expect(readLearningPathProgress(PATH)).toBeNull();
    expect(
      window.localStorage.getItem(
        "pu-learning-path-progress:other-path",
      ),
    ).not.toBeNull();
  });
});

describe("learning progress summary", () => {
  it("computes percent over all items and gates completion on required items", () => {
    const progress = {
      ...createInitialLearningProgress(),
      completedItemIds: ["a", "b"], // a + optional b done; required c remains
    };
    const summary = summarizeLearningProgress(PATH, progress);
    expect(summary.totalItems).toBe(3);
    expect(summary.requiredTotal).toBe(2); // a and c are required
    expect(summary.requiredCompleted).toBe(1);
    expect(summary.percent).toBe(67);
    expect(summary.isComplete).toBe(false);
  });

  it("marks complete when every required item is done or skipped", () => {
    const progress = {
      ...createInitialLearningProgress(),
      completedItemIds: ["a"],
      skippedItemIds: ["c"],
    };
    const summary = summarizeLearningProgress(PATH, progress);
    expect(summary.isComplete).toBe(true);
  });

  it("finds the next required incomplete item in path order", () => {
    const progress = {
      ...createInitialLearningProgress(),
      completedItemIds: ["a"],
      skippedItemIds: ["b"],
    };
    expect(nextLearningItem(PATH, progress)).toEqual({
      sectionId: "sec-2",
      itemId: "c",
    });
    const done = {
      ...progress,
      completedItemIds: ["a", "c"],
    };
    expect(nextLearningItem(PATH, done)).toBeNull();
  });
});
