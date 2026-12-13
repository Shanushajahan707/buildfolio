import {
  DEFAULT_ECOSYSTEM_STATE,
  ecosystemStateToApiQuery,
  ecosystemStateToFilters,
  ecosystemStateToQueryString,
  hasActiveEcosystemFilters,
  parseEcosystemState,
  type EcosystemState,
} from "../lib/ecosystem-state";

function params(query: string): URLSearchParams {
  return new URLSearchParams(query);
}

describe("parseEcosystemState", () => {
  it("returns defaults for empty params", () => {
    expect(parseEcosystemState(params(""))).toEqual(DEFAULT_ECOSYSTEM_STATE);
  });

  it("parses a full filter set plus selected project", () => {
    const state = parseEcosystemState(
      params(
        "category=client&technology=TypeScript&approach=coded&complexity=advanced&relationship=shared-technology&project=orbit-saas",
      ),
    );
    expect(state).toEqual({
      category: "client",
      technology: "TypeScript",
      approach: "coded",
      complexity: "advanced",
      relationship: "shared-technology",
      project: "orbit-saas",
    });
  });

  it("drops invalid enum values and malformed slugs", () => {
    const state = parseEcosystemState(
      params(
        "category=bogus&approach=magic&complexity=hard&relationship=knows-about&project=Bad Slug!",
      ),
    );
    expect(state).toEqual(DEFAULT_ECOSYSTEM_STATE);
  });

  it("trims and caps the technology filter", () => {
    const state = parseEcosystemState(
      params(`technology=%20${"x".repeat(200)}`),
    );
    expect(state.technology).toHaveLength(100);
    expect(state.technology.startsWith("x")).toBe(true);
  });
});

describe("ecosystemStateToQueryString / parse round-trip", () => {
  it("serializes only active filters", () => {
    const state: EcosystemState = {
      ...DEFAULT_ECOSYSTEM_STATE,
      category: "personal",
      project: "alpha",
    };
    const query = ecosystemStateToQueryString(state);
    expect(query).toBe("?category=personal&project=alpha");
    expect(parseEcosystemState(params(query.slice(1)))).toEqual(state);
  });

  it("returns an empty string for default state", () => {
    expect(ecosystemStateToQueryString(DEFAULT_ECOSYSTEM_STATE)).toBe("");
  });
});

describe("ecosystemStateToApiQuery", () => {
  it("excludes the selected project and empty values", () => {
    const state: EcosystemState = {
      ...DEFAULT_ECOSYSTEM_STATE,
      technology: "React",
      project: "alpha",
    };
    const api = ecosystemStateToApiQuery(state);
    expect(api).toBe("technology=React");
    expect(api).not.toContain("project");
  });
});

describe("ecosystemStateToFilters", () => {
  it("maps state to API filters", () => {
    const state: EcosystemState = {
      category: "learning",
      technology: "Go",
      approach: "hybrid",
      complexity: "simple",
      relationship: "same-approach",
      project: "ignored",
    };
    expect(ecosystemStateToFilters(state)).toEqual({
      category: "learning",
      technology: "Go",
      approach: "hybrid",
      complexity: "simple",
      relationship: "same-approach",
    });
  });
});

describe("hasActiveEcosystemFilters", () => {
  it("is false for defaults and true when any filter is set", () => {
    expect(hasActiveEcosystemFilters(DEFAULT_ECOSYSTEM_STATE)).toBe(false);
    expect(
      hasActiveEcosystemFilters({
        ...DEFAULT_ECOSYSTEM_STATE,
        project: "alpha",
      }),
    ).toBe(false);
    expect(
      hasActiveEcosystemFilters({
        ...DEFAULT_ECOSYSTEM_STATE,
        relationship: "same-category",
      }),
    ).toBe(true);
  });
});
