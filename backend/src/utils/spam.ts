const URL_PATTERN = /https?:\/\/|www\./gi;
const BLOCKED_TERMS =
  /\b(viagra|cialis|casino|bet365|crypto\s+giveaway|work\s+from\s+home|crypto\s+investment\s+opportunity)\b/i;
const LONG_CHAR_RUN = /(.)\1{9,}/;

/**
 * Deterministic spam heuristics. Conservative by design — borderline content
 * still goes to human moderation rather than being auto-rejected.
 */
export function looksLikeSpam(text: string): boolean {
  const links = text.match(URL_PATTERN)?.length ?? 0;
  if (links > 3) {
    return true;
  }
  if (BLOCKED_TERMS.test(text)) {
    return true;
  }
  const compact = text.replace(/\s/g, '');
  if (compact.length > 30 && LONG_CHAR_RUN.test(compact)) {
    return true;
  }
  const letters = text.replace(/[^a-zA-Z]/g, '');
  if (letters.length > 200 && letters === letters.toUpperCase()) {
    return true;
  }
  return false;
}
