import {
  COMPARE_MAX_PROJECTS,
  addCompareSlug,
  buildCompareHref,
  normalizeCompareSlugs,
  parseCompareSlugsParam,
  readCompareSelection,
  removeCompareSlug,
  replaceCompareSlug,
  toggleCompareSlug,
  writeCompareSelection,
} from "../lib/compare";

describe("normalizeCompareSlugs", () => {
  it("deduplicates and enforces the maximum", () => {
    expect(normalizeCompareSlugs(["a", "a", "b"])).toEqual(["a", "b"]);
    const many = Array.from({ length: 8 }, (_, i) => `p-${i}`);
    expect(normalizeCompareSlugs(many)).toHaveLength(COMPARE_MAX_PROJECTS);
  });

  it("rejects invalid slug formats", () => {
    expect(normalizeCompareSlugs(["Bad Slug", "ok-slug", "a..b"])).toEqual([
      "ok-slug",
    ]);
  });
});

describe("parseCompareSlugsParam", () => {
  it("parses comma-separated URL state", () => {
    expect(parseCompareSlugsParam("alpha,beta,,gamma")).toEqual([
      "alpha",
      "beta",
      "gamma",
    ]);
    expect(parseCompareSlugsParam(null)).toEqual([]);
    expect(parseCompareSlugsParam("")).toEqual([]);
  });
});

describe("buildCompareHref", () => {
  it("builds shareable URLs", () => {
    expect(buildCompareHref(["a", "b"])).toBe("/compare?projects=a,b");
    expect(buildCompareHref([])).toBe("/compare");
  });
});

describe("selection operations", () => {
  it("adds projects up to the limit", () => {
    let slugs: string[] = [];
    for (let i = 0; i < COMPARE_MAX_PROJECTS + 1; i += 1) {
      const next = addCompareSlug(slugs, `p-${i}`);
      slugs = next.slugs;
    }
    expect(slugs).toHaveLength(COMPARE_MAX_PROJECTS);
    const rejected = addCompareSlug(slugs, "p-extra");
    expect(rejected.changed).toBe(false);
    expect(rejected.rejected).toBe("full");
  });

  it("rejects duplicates and invalid slugs", () => {
    const base = ["alpha"];
    expect(addCompareSlug(base, "alpha").rejected).toBe("duplicate");
    expect(addCompareSlug(base, "NOPE!").rejected).toBe("invalid");
  });

  it("removes projects", () => {
    const next = removeCompareSlug(["a", "b", "c"], "b");
    expect(next.slugs).toEqual(["a", "c"]);
    expect(next.changed).toBe(true);
    expect(removeCompareSlug(["a"], "zzz").changed).toBe(false);
  });

  it("replaces a selected project in place", () => {
    const next = replaceCompareSlug(["a", "b", "c"], "b", "d");
    expect(next.slugs).toEqual(["a", "d", "c"]);
    expect(replaceCompareSlug(["a", "b"], "b", "a").rejected).toBe("duplicate");
    expect(replaceCompareSlug(["a"], "missing", "b").changed).toBe(false);
  });

  it("toggles selection", () => {
    const added = toggleCompareSlug(["a"], "b");
    expect(added.slugs).toEqual(["a", "b"]);
    const removed = toggleCompareSlug(added.slugs, "b");
    expect(removed.slugs).toEqual(["a"]);
  });
});

describe("localStorage selection", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("round-trips a selection", () => {
    writeCompareSelection(["alpha", "beta"]);
    expect(readCompareSelection()).toEqual(["alpha", "beta"]);
  });

  it("returns empty for corrupt data", () => {
    window.localStorage.setItem("pu-compare-selection", "{bad json");
    expect(readCompareSelection()).toEqual([]);
  });
});
