const OPT_OUT_KEY = "pu-analytics-opt-out";
const OPT_OUT_EVENT = "pu-analytics-preference-change";

export function isAnalyticsOptedOut(): boolean {
  if (typeof window === "undefined") {
    return true;
  }
  try {
    return window.localStorage.getItem(OPT_OUT_KEY) === "1";
  } catch {
    return true;
  }
}

export function isAnalyticsEnabled(): boolean {
  return !isAnalyticsOptedOut();
}

export function setAnalyticsOptedOut(optedOut: boolean): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (optedOut) {
      window.localStorage.setItem(OPT_OUT_KEY, "1");
    } else {
      window.localStorage.removeItem(OPT_OUT_KEY);
    }
    window.dispatchEvent(new Event(OPT_OUT_EVENT));
  } catch {
    // Storage unavailable — nothing we can do.
  }
}

export function subscribeAnalyticsPreference(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener(OPT_OUT_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(OPT_OUT_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
