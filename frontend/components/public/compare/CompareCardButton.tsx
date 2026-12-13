"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GitCompareArrows } from "lucide-react";
import {
  COMPARE_MAX_PROJECTS,
  addCompareSlug,
  buildCompareHref,
  readCompareSelection,
  removeCompareSlug,
  writeCompareSelection,
} from "@/lib/compare";
import { trackEvent } from "@/lib/analytics";

/**
 * Compact compare toggle for project cards (discovery, recommendations,
 * related projects). Toggles the shared localStorage selection and opens the
 * comparison workspace so the URL stays the source of truth.
 */
export function CompareCardButton({
  slug,
  title,
  sourceComponent,
}: {
  slug: string;
  title?: string;
  sourceComponent?: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      setSelected(readCompareSelection());
      setHydrated(true);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const inCompare = selected.includes(slug);
  const full = selected.length >= COMPARE_MAX_PROJECTS && !inCompare;

  function handleClick(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    const next = inCompare
      ? removeCompareSlug(selected, slug)
      : addCompareSlug(selected, slug);
    if (!next.changed) {
      return;
    }
    setSelected(next.slugs);
    writeCompareSelection(next.slugs);
    trackEvent({
      eventType: inCompare ? "compare_remove" : "compare_add",
      projectSlug: slug,
      metadata: {
        context: "card",
        ...(sourceComponent ? { sourceComponent } : {}),
      },
    });
    router.push(buildCompareHref(next.slugs), { scroll: false });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!hydrated || full}
      aria-pressed={inCompare}
      aria-label={
        inCompare
          ? `Remove ${title ?? slug} from comparison`
          : `Add ${title ?? slug} to comparison`
      }
      title={full ? "Comparison full" : inCompare ? "In comparison" : "Add to compare"}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors disabled:opacity-40 ${
        inCompare
          ? "border-accent bg-accent/10 text-accent"
          : "border-border text-muted hover:border-accent hover:text-accent"
      }`}
    >
      <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
