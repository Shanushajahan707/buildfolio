/**
 * Cached prefers-reduced-motion check. Components call this inside
 * useFrame loops — evaluating matchMedia per frame per instance was a
 * measurable hot spot (every tech node, monolith, grove and guide ran
 * it 60x/second). The preference effectively never changes mid-session,
 * so cache it lazily on first use.
 */
let cached: boolean | null = null;

export function prefersReducedMotion(): boolean {
  if (cached === null) {
    cached =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return cached;
}
