import {
  clearDiscoveryPreferences,
  loadDiscoveryPreferences,
  parseDiscoveryPreferences,
  saveDiscoveryPreferences,
  DISCOVERY_PREFERENCES_KEY,
} from "../lib/discovery/preferences";
import {
  EMPTY_DISCOVERY_PREFERENCES,
  hasDiscoveryPreferences,
  type VisitorDiscoveryPreferences,
} from "../types/discovery";

function prefsWith(
  interests: Partial<VisitorDiscoveryPreferences["interests"]>,
): VisitorDiscoveryPreferences {
  return {
    ...EMPTY_DISCOVERY_PREFERENCES,
    interests: { ...EMPTY_DISCOVERY_PREFERENCES.interests, ...interests },
    updatedAt: new Date().toISOString(),
  };
}

describe("parseDiscoveryPreferences", () => {
  it("returns safe defaults for invalid payloads", () => {
    expect(parseDiscoveryPreferences(null)).toEqual(EMPTY_DISCOVERY_PREFERENCES);
    expect(parseDiscoveryPreferences("nope")).toEqual(EMPTY_DISCOVERY_PREFERENCES);
    expect(parseDiscoveryPreferences({ version: 99 })).toEqual(
      EMPTY_DISCOVERY_PREFERENCES,
    );
  });

  it("recovers partially corrupt payloads", () => {
    const parsed = parseDiscoveryPreferences({
      version: 1,
      interests: {
        technologies: ["React", "react", 42, ""],
        categories: ["personal", "bogus"],
        developmentApproaches: ["coded", "magic"],
        difficultyLevels: ["simple", "hard"],
        topics: ["auth", "auth"],
      },
      preferredContentTypes: ["project", "bogus"],
      excludedProjectIds: ["ok-slug", "BAD SLUG!!", "ok-slug"],
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(parsed.interests.technologies).toEqual(["React"]);
    expect(parsed.interests.categories).toEqual(["personal"]);
    expect(parsed.interests.developmentApproaches).toEqual(["coded"]);
    expect(parsed.interests.difficultyLevels).toEqual(["simple"]);
    expect(parsed.interests.topics).toEqual(["auth"]);
    expect(parsed.preferredContentTypes).toEqual(["project"]);
    expect(parsed.excludedProjectIds).toEqual(["ok-slug"]);
  });

  it("enforces selection limits", () => {
    const parsed = parseDiscoveryPreferences({
      version: 1,
      interests: {
        technologies: Array.from({ length: 30 }, (_, i) => `tech-${i}`),
        categories: [],
        developmentApproaches: [],
        difficultyLevels: [],
        topics: Array.from({ length: 30 }, (_, i) => `topic-${i}`),
      },
      preferredContentTypes: [],
      excludedProjectIds: [],
    });
    expect(parsed.interests.technologies).toHaveLength(12);
    expect(parsed.interests.topics).toHaveLength(12);
  });
});

describe("localStorage persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("round-trips saved preferences", () => {
    const prefs = prefsWith({ technologies: ["React", "Node.js"] });
    saveDiscoveryPreferences(prefs);
    const loaded = loadDiscoveryPreferences();
    expect(loaded.interests.technologies).toEqual(["React", "Node.js"]);
    expect(loaded.version).toBe(1);
  });

  it("recovers from corrupt JSON", () => {
    window.localStorage.setItem(DISCOVERY_PREFERENCES_KEY, "{not json");
    expect(loadDiscoveryPreferences()).toEqual(EMPTY_DISCOVERY_PREFERENCES);
  });

  it("clears stored preferences", () => {
    saveDiscoveryPreferences(prefsWith({ topics: ["auth"] }));
    clearDiscoveryPreferences();
    expect(loadDiscoveryPreferences()).toEqual(EMPTY_DISCOVERY_PREFERENCES);
    expect(hasDiscoveryPreferences(loadDiscoveryPreferences())).toBe(false);
  });
});

describe("hasDiscoveryPreferences", () => {
  it("detects empty vs populated preferences", () => {
    expect(hasDiscoveryPreferences(EMPTY_DISCOVERY_PREFERENCES)).toBe(false);
    expect(
      hasDiscoveryPreferences(prefsWith({ technologies: ["React"] })),
    ).toBe(true);
    expect(
      hasDiscoveryPreferences({
        ...EMPTY_DISCOVERY_PREFERENCES,
        preferredContentTypes: ["guided-tour"],
      }),
    ).toBe(true);
  });
});
