export const COMPARE_MAX_PROJECTS = 3;

const STORAGE_KEY = "pu-compare-selection";
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidProjectSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug) && slug.length <= 120;
}

export function normalizeCompareSlugs(input: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of input) {
    const slug = raw.trim();
    if (!isValidProjectSlug(slug) || seen.has(slug)) {
      continue;
    }
    seen.add(slug);
    result.push(slug);
    if (result.length >= COMPARE_MAX_PROJECTS) {
      break;
    }
  }
  return result;
}

export function readCompareSelection(): string[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? normalizeCompareSlugs(parsed.filter((v): v is string => typeof v === "string"))
      : [];
  } catch {
    return [];
  }
}

export function writeCompareSelection(slugs: string[]): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs));
  } catch {
    // Storage unavailable — comparison still works via URL state.
  }
}
