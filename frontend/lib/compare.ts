export const COMPARE_MAX_PROJECTS = 4;
export const COMPARE_MIN_PROJECTS = 2;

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

/** Parse the `projects` query param (`a,b,c`) into a normalized selection. */
export function parseCompareSlugsParam(value: string | null | undefined): string[] {
  if (!value) {
    return [];
  }
  return normalizeCompareSlugs(value.split(","));
}

export function buildCompareHref(slugs: string[], pathname = "/compare"): string {
  return slugs.length > 0 ? `${pathname}?projects=${slugs.join(",")}` : pathname;
}

export interface CompareSelectionResult {
  slugs: string[];
  changed: boolean;
  rejected?: "invalid" | "duplicate" | "full";
}

function result(slugs: string[], changed: boolean, rejected?: CompareSelectionResult["rejected"]): CompareSelectionResult {
  return { slugs, changed, ...(rejected ? { rejected } : {}) };
}

export function addCompareSlug(slugs: string[], slug: string): CompareSelectionResult {
  const clean = slug.trim();
  if (!isValidProjectSlug(clean)) {
    return result(slugs, false, "invalid");
  }
  if (slugs.includes(clean)) {
    return result(slugs, false, "duplicate");
  }
  if (slugs.length >= COMPARE_MAX_PROJECTS) {
    return result(slugs, false, "full");
  }
  return result([...slugs, clean], true);
}

export function removeCompareSlug(slugs: string[], slug: string): CompareSelectionResult {
  if (!slugs.includes(slug)) {
    return result(slugs, false);
  }
  return result(slugs.filter((entry) => entry !== slug), true);
}

export function replaceCompareSlug(slugs: string[], oldSlug: string, newSlug: string): CompareSelectionResult {
  const clean = newSlug.trim();
  if (!isValidProjectSlug(clean)) {
    return result(slugs, false, "invalid");
  }
  const index = slugs.indexOf(oldSlug);
  if (index === -1) {
    return result(slugs, false);
  }
  if (clean !== oldSlug && slugs.includes(clean)) {
    return result(slugs, false, "duplicate");
  }
  const next = [...slugs];
  next[index] = clean;
  return result(next, true);
}

export function toggleCompareSlug(slugs: string[], slug: string): CompareSelectionResult {
  return slugs.includes(slug)
    ? removeCompareSlug(slugs, slug)
    : addCompareSlug(slugs, slug);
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
