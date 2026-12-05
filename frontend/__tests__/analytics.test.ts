import {
  flushAnalytics,
  trackEvent,
  trackPageView,
} from "../lib/analytics/client";
import {
  isAnalyticsEnabled,
  isAnalyticsOptedOut,
  setAnalyticsOptedOut,
  subscribeAnalyticsPreference,
} from "../lib/analytics/consent";
import { getAnalyticsSessionId } from "../lib/analytics/session";
import {
  trackExploreStateChange,
  trackSearchSubmission,
} from "../lib/analytics/discovery";
import {
  DEFAULT_EXPLORE_STATE,
  type ExploreState,
} from "../lib/explore-state";

function state(overrides: Partial<ExploreState> = {}): ExploreState {
  return { ...DEFAULT_EXPLORE_STATE, ...overrides };
}

describe("analytics consent", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("is enabled by default and can be opted out", () => {
    expect(isAnalyticsOptedOut()).toBe(false);
    expect(isAnalyticsEnabled()).toBe(true);
    setAnalyticsOptedOut(true);
    expect(isAnalyticsOptedOut()).toBe(true);
    expect(isAnalyticsEnabled()).toBe(false);
    setAnalyticsOptedOut(false);
    expect(isAnalyticsOptedOut()).toBe(false);
  });

  it("notifies subscribers when the preference changes", () => {
    const listener = jest.fn();
    const unsubscribe = subscribeAnalyticsPreference(listener);
    setAnalyticsOptedOut(true);
    expect(listener).toHaveBeenCalled();
    unsubscribe();
    setAnalyticsOptedOut(false);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("analytics session", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    window.localStorage.clear();
  });

  it("returns a stable session id within the timeout window", () => {
    const first = getAnalyticsSessionId();
    const second = getAnalyticsSessionId();
    expect(first).toBeTruthy();
    expect(second).toBe(first);
  });

  it("rotates the session id after the inactivity timeout", () => {
    const nowSpy = jest.spyOn(Date, "now");
    nowSpy.mockReturnValue(1_000_000);
    const first = getAnalyticsSessionId();
    nowSpy.mockReturnValue(1_000_000 + 31 * 60 * 1000);
    const second = getAnalyticsSessionId();
    expect(second).not.toBe(first);
  });
});

describe("analytics client", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    window.localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ ok: true });
    (globalThis as { fetch: typeof fetch }).fetch = fetchMock as unknown as typeof fetch;
    delete (navigator as { sendBeacon?: unknown }).sendBeacon;
  });

  afterEach(() => {
    window.localStorage.clear();
    flushAnalytics();
    fetchMock.mockClear();
  });

  it("does not send events when the visitor opted out", () => {
    setAnalyticsOptedOut(true);
    trackEvent({ eventType: "page_view" });
    flushAnalytics();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("batches events and fills pagePath automatically", () => {
    trackEvent({ eventType: "page_view" });
    trackEvent({ eventType: "project_view", projectSlug: "demo-app" });
    flushAnalytics();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api-proxy/public/analytics/events");
    const body = JSON.parse(String(init.body)) as {
      sessionId?: string;
      events: Array<{ eventType: string; pagePath?: string; projectSlug?: string }>;
    };
    expect(body.events).toHaveLength(2);
    expect(body.events[0]?.pagePath).toBe("/");
    expect(body.events[1]?.projectSlug).toBe("demo-app");
    expect(body.sessionId).toBeTruthy();
  });

  it("uses sendBeacon when available", () => {
    const beacon = jest.fn().mockReturnValue(true);
    (navigator as { sendBeacon?: unknown }).sendBeacon = beacon;
    trackPageView("explore_visit", { pagePath: "/explore" });
    flushAnalytics();
    expect(beacon).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
    delete (navigator as { sendBeacon?: unknown }).sendBeacon;
  });
});

describe("discovery tracking", () => {
  const fetchMock = jest.fn();

  function sentEventTypes(): string[] {
    return fetchMock.mock.calls.flatMap((call) => {
      const body = JSON.parse(String((call[1] as RequestInit).body)) as {
        events: Array<{ eventType: string }>;
      };
      return body.events.map((event) => event.eventType);
    });
  }

  beforeEach(() => {
    window.localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ ok: true });
    (globalThis as { fetch: typeof fetch }).fetch = fetchMock as unknown as typeof fetch;
    delete (navigator as { sendBeacon?: unknown }).sendBeacon;
  });

  afterEach(() => {
    window.localStorage.clear();
    flushAnalytics();
    fetchMock.mockClear();
  });

  it("emits filter events only for changed values", () => {
    trackExploreStateChange(
      state(),
      state({ technologies: ["React"], categories: ["client"] }),
    );
    trackExploreStateChange(
      state({ technologies: ["React"], categories: ["client"] }),
      state({ technologies: ["React"], categories: [] }),
    );
    trackExploreStateChange(
      state({ technologies: ["React"], categories: [] }),
      state({ technologies: ["React"], categories: [], page: 2 }),
    );
    flushAnalytics();

    const types = sentEventTypes();
    expect(types.filter((type) => type === "technology_filter")).toHaveLength(1);
    expect(types.filter((type) => type === "category_filter")).toHaveLength(2);
    expect(types).toContain("pagination");
  });

  it("suppresses pagination when filters changed in the same transition", () => {
    trackExploreStateChange(
      state(),
      state({ technologies: ["React"], page: 3 }),
    );
    flushAnalytics();
    expect(sentEventTypes()).not.toContain("pagination");
  });

  it("emits search events with result metadata", () => {
    trackSearchSubmission({ query: "  React hooks  ", resultCount: 4, context: "explore" });
    flushAnalytics();
    const call = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(call[1].body)) as {
      events: Array<{ eventType: string; metadata?: Record<string, unknown> }>;
    };
    const event = body.events[0];
    expect(event?.eventType).toBe("search_submitted");
    expect(event?.metadata?.query).toBe("React hooks");
    expect(event?.metadata?.resultCount).toBe(4);
    expect(event?.metadata?.hasResults).toBe(true);
  });

  it("does not emit a search event for blank queries", () => {
    trackSearchSubmission({ query: "   ", resultCount: 0 });
    flushAnalytics();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
