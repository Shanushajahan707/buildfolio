import { isAnalyticsEnabled } from "./consent";
import { getAnalyticsSessionId } from "./session";
import type {
  AnalyticsBatchPayload,
  AnalyticsEventPayload,
} from "./types";

const ENDPOINT = "/api-proxy/public/analytics/events";
const FLUSH_INTERVAL_MS = 5000;
const MAX_QUEUE_SIZE = 50;
const MAX_BATCH_SIZE = 20;

const queue: AnalyticsEventPayload[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let listenersBound = false;

function currentPagePath(): string {
  if (typeof window === "undefined") {
    return "/";
  }
  return `${window.location.pathname}${window.location.search}`;
}

function referrerDomain(): string | undefined {
  if (typeof document === "undefined" || !document.referrer) {
    return undefined;
  }
  try {
    return new URL(document.referrer).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}

function buildPayload(): AnalyticsBatchPayload | null {
  if (queue.length === 0) {
    return null;
  }
  const events = queue.splice(0, MAX_BATCH_SIZE);
  const payload: AnalyticsBatchPayload = { events };
  const sessionId = getAnalyticsSessionId();
  if (sessionId) {
    payload.sessionId = sessionId;
  }
  const domain = referrerDomain();
  if (domain) {
    payload.referrerDomain = domain;
  }
  return payload;
}

function sendPayload(payload: AnalyticsBatchPayload): void {
  const body = JSON.stringify(payload);
  try {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon(ENDPOINT, blob)) {
        return;
      }
    }
  } catch {
    // Fall through to fetch.
  }
  void fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
    credentials: "omit",
  }).catch(() => {
    // Analytics must never break the site.
  });
}

export function flushAnalytics(): void {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  let payload = buildPayload();
  while (payload) {
    sendPayload(payload);
    payload = buildPayload();
  }
}

function scheduleFlush(): void {
  if (flushTimer) {
    return;
  }
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushAnalytics();
  }, FLUSH_INTERVAL_MS);
}

function bindLifecycleListeners(): void {
  if (listenersBound || typeof window === "undefined") {
    return;
  }
  listenersBound = true;
  window.addEventListener("pagehide", () => flushAnalytics());
  window.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      flushAnalytics();
    }
  });
}

export function trackEvent(event: AnalyticsEventPayload): void {
  if (!isAnalyticsEnabled() || typeof window === "undefined") {
    return;
  }
  bindLifecycleListeners();
  queue.push({
    ...event,
    pagePath: event.pagePath || currentPagePath(),
  });
  if (queue.length >= MAX_QUEUE_SIZE) {
    flushAnalytics();
    return;
  }
  scheduleFlush();
}

export function trackPageView(
  eventType: AnalyticsEventPayload["eventType"],
  options: {
    projectSlug?: string;
    metadata?: AnalyticsEventPayload["metadata"];
    pagePath?: string;
  } = {},
): void {
  trackEvent({
    eventType,
    pagePath: options.pagePath ?? currentPagePath(),
    ...(options.projectSlug ? { projectSlug: options.projectSlug } : {}),
    ...(options.metadata ? { metadata: options.metadata } : {}),
  });
}
