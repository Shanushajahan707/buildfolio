const SESSION_STORAGE_KEY = "pu-analytics-session";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

interface StoredSession {
  id: string;
  lastSeen: number;
}

function createSessionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function getAnalyticsSessionId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    const now = Date.now();
    if (raw) {
      const parsed = JSON.parse(raw) as StoredSession;
      if (
        typeof parsed.id === "string" &&
        typeof parsed.lastSeen === "number" &&
        now - parsed.lastSeen < SESSION_TIMEOUT_MS
      ) {
        const next: StoredSession = { id: parsed.id, lastSeen: now };
        window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
        return parsed.id;
      }
    }
    const session: StoredSession = { id: createSessionId(), lastSeen: now };
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return session.id;
  } catch {
    return null;
  }
}
