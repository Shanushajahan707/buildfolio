const RECENT_PROJECTS_KEY = "pu-recent-projects";
const MAX_RECENT = 5;
const MAX_AGE_MS = 60 * 60 * 1000;

interface StoredEntry {
  slug: string;
  visitedAt: number;
}

type Listener = (slugs: string[]) => void;
const listeners = new Set<Listener>();

function readEntries(): StoredEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(RECENT_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed
      .filter(
        (entry): entry is StoredEntry =>
          typeof entry === "object" &&
          entry !== null &&
          typeof (entry as StoredEntry).slug === "string" &&
          typeof (entry as StoredEntry).visitedAt === "number" &&
          now - (entry as StoredEntry).visitedAt < MAX_AGE_MS,
      )
      .slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function writeEntries(entries: StoredEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(entries));
  } catch {
    // Storage may be unavailable — fail silently.
  }
  const slugs = entries.map((entry) => entry.slug);
  listeners.forEach((listener) => listener(slugs));
}

export function getRecentProjectSlugs(): string[] {
  return readEntries().map((entry) => entry.slug);
}

export function recordRecentProject(slug: string): void {
  if (!slug) return;
  const entries = readEntries().filter((entry) => entry.slug !== slug);
  entries.unshift({ slug, visitedAt: Date.now() });
  writeEntries(entries.slice(0, MAX_RECENT));
}

export function subscribeRecentProjects(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
