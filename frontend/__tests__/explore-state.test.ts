import {
  DEFAULT_EXPLORE_STATE,
  exploreStateToApiQuery,
  exploreStateToQueryString,
  hasActiveExploreFilters,
  parseExploreState,
  type ExploreState,
} from "../lib/explore-state";

function params(query: string): URLSearchParams {
  return new URLSearchParams(query);
}

describe("parseExploreState", () => {
  it("returns defaults for empty params", () => {
    expect(parseExploreState(params(""))).toEqual(DEFAULT_EXPLORE_STATE);
  });

  it("parses a full filter set", () => {
    const state = parseExploreState(
      params(
        "q=dashboard&technology=Angular,Node.js&techMatch=all&category=business,client&status=live&featured=true&approach=coded&complexity=advanced&year=2025&sort=title-asc&page=3",
      ),
    );
    expect(state).toMatchObject({
      q: "dashboard",
      technologies: ["Angular", "Node.js"],
      technologyMatch: "all",
      categories: ["business", "client"],
      statuses: ["live"],
      featured: true,
      approach: "coded",
      complexity: "advanced",
      year: 2025,
      sort: "title-asc",
      page: 3,
      cursor: null,
    });
  });

  it("drops invalid enum values gracefully", () => {
    const state = parseExploreState(
      params("category=bogus,client&status=nope&sort=random&approach=magic&complexity=hard&year=1700&techMatch=some"),
    );
    expect(state.categories).toEqual(["client"]);
    expect(state.statuses).toEqual([]);
    expect(state.sort).toBe("latest");
    expect(state.approach).toBe("");
    expect(state.complexity).toBe("");
    expect(state.year).toBeNull();
    expect(state.technologyMatch).toBe("any");
  });

  it("dedupes and caps multi-value params", () => {
    const state = parseExploreState(
      params(`technology=${Array.from({ length: 25 }, (_, i) => `t${i}`).join(",")}&technology=t0,t1`),
    );
    expect(state.technologies).toHaveLength(20);
    expect(new Set(state.technologies).size).toBe(state.technologies.length);
  });
});

describe("exploreStateToQueryString", () => {
  it("omits default values", () => {
    expect(exploreStateToQueryString(DEFAULT_EXPLORE_STATE)).toBe("");
    expect(
      exploreStateToQueryString({ ...DEFAULT_EXPLORE_STATE, page: 1, sort: "latest" }),
    ).toBe("");
  });

  it("serializes non-default state", () => {
    const state: ExploreState = {
      ...DEFAULT_EXPLORE_STATE,
      q: "rental",
      technologies: ["Angular", "Node.js"],
      technologyMatch: "all",
      categories: ["client"],
      sort: "featured",
      page: 2,
      cursor: null,
    };
    const query = exploreStateToQueryString(state);
    expect(query).toContain("q=rental");
    expect(query).toContain("technology=Angular%2CNode.js");
    expect(query).toContain("techMatch=all");
    expect(query).toContain("category=client");
    expect(query).toContain("sort=featured");
    expect(query).toContain("page=2");
    expect(query).not.toContain("status=");
    expect(query).not.toContain("featured=");
  });

  it("omits techMatch when mode is any", () => {
    const query = exploreStateToQueryString({
      ...DEFAULT_EXPLORE_STATE,
      technologies: ["React"],
      technologyMatch: "any",
    });
    expect(query).not.toContain("techMatch");
  });
});

describe("round-trip", () => {
  it("parse(serialize(state)) preserves meaningful state", () => {
    const state: ExploreState = {
      q: "billing",
      technologies: ["Node.js"],
      technologyMatch: "all",
      categories: ["business", "open-source"],
      statuses: ["live", "completed"],
      featured: true,
      approach: "ai-assisted",
      complexity: "moderate",
      year: 2024,
      sort: "updated",
      page: 4,
      cursor: null,
    };
    const queryString = exploreStateToQueryString(state);
    const parsed = parseExploreState(new URLSearchParams(queryString));
    expect(parsed).toEqual(state);
  });
});

describe("exploreStateToApiQuery", () => {
  it("maps state to backend parameters", () => {
    const api = exploreStateToApiQuery({
      ...DEFAULT_EXPLORE_STATE,
      q: "dashboard",
      technologies: ["Angular"],
      technologyMatch: "all",
      page: 2,
    });
    expect(api.get("q")).toBe("dashboard");
    expect(api.get("technology")).toBe("Angular");
    expect(api.get("technologyMatch")).toBe("all");
    expect(api.get("page")).toBe("2");
    expect(api.get("limit")).toBe("12");
    expect(api.get("sort")).toBe("latest");
  });

  it("sends cursor instead of page when a cursor is present", () => {
    const api = exploreStateToApiQuery({
      ...DEFAULT_EXPLORE_STATE,
      cursor: "eyJvIjo12fQ",
      page: 3,
    });
    expect(api.get("cursor")).toBe("eyJvIjo12fQ");
    expect(api.get("page")).toBeNull();
  });
});

describe("cursor state", () => {
  it("parses a valid cursor and serializes it back", () => {
    const state = parseExploreState(params("cursor=eyJvIjo12fQ-_"));
    expect(state.cursor).toBe("eyJvIjo12fQ-_");
    expect(state.page).toBe(1);
    expect(exploreStateToQueryString(state)).toBe("?cursor=eyJvIjo12fQ-_");
  });

  it("drops malformed cursor values", () => {
    expect(parseExploreState(params("cursor=not%20valid!!")).cursor).toBeNull();
    expect(parseExploreState(params(`cursor=${"a".repeat(1025)}`)).cursor).toBeNull();
  });

  it("prefers cursor over page in the query string", () => {
    const query = exploreStateToQueryString({
      ...DEFAULT_EXPLORE_STATE,
      cursor: "abc123",
      page: 4,
    });
    expect(query).toContain("cursor=abc123");
    expect(query).not.toContain("page=");
  });
});

describe("hasActiveExploreFilters", () => {
  it("is false for defaults and true when filtered", () => {
    expect(hasActiveExploreFilters(DEFAULT_EXPLORE_STATE)).toBe(false);
    expect(
      hasActiveExploreFilters({ ...DEFAULT_EXPLORE_STATE, page: 5, sort: "oldest" }),
    ).toBe(false);
    expect(
      hasActiveExploreFilters({ ...DEFAULT_EXPLORE_STATE, featured: true }),
    ).toBe(true);
    expect(
      hasActiveExploreFilters({ ...DEFAULT_EXPLORE_STATE, q: "x" }),
    ).toBe(true);
  });
});
