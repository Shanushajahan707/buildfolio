import type { DocBlock } from "@/types/documentation";

export function headingAnchorId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
}

export interface DocsTocEntry {
  id: string;
  label: string;
  depth: 2 | 3 | 4;
}

/** Extract heading blocks for the table of contents. */
export function extractToc(blocks: DocBlock[]): DocsTocEntry[] {
  const seen = new Map<string, number>();
  const entries: DocsTocEntry[] = [];
  for (const block of blocks) {
    if (block.type !== "heading") continue;
    const base = headingAnchorId(block.text) || "section";
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    const id = count === 0 ? base : `${base}-${count + 1}`;
    entries.push({ id, label: block.text, depth: block.level ?? 2 });
  }
  return entries;
}
