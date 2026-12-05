"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GitCompareArrows } from "lucide-react";
import {
  COMPARE_MAX_PROJECTS,
  readCompareSelection,
  writeCompareSelection,
} from "@/lib/compare";
import { trackEvent } from "@/lib/analytics";

export function AddToCompareButton({ slug }: { slug: string }) {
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

  function handleClick() {
    const next = inCompare
      ? selected.filter((entry) => entry !== slug)
      : [...selected, slug].slice(0, COMPARE_MAX_PROJECTS);
    const normalized = next.filter((entry, index) => next.indexOf(entry) === index);
    setSelected(normalized);
    writeCompareSelection(normalized);
    trackEvent({
      eventType: inCompare ? "compare_remove" : "compare_add",
      projectSlug: slug,
      metadata: { context: "project-page" },
    });
    router.push(
      normalized.length > 0
        ? `/compare?projects=${normalized.join(",")}`
        : "/compare",
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!hydrated || full}
      aria-pressed={inCompare}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors disabled:opacity-50 ${
        inCompare
          ? "border-accent bg-accent/10 text-accent"
          : "border-border text-foreground hover:border-accent hover:text-accent"
      }`}
    >
      <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
      {inCompare ? "In comparison" : full ? "Comparison full" : "Add to compare"}
      {selected.length > 0 ? (
        <span className="rounded-full bg-raised px-2 py-0.5 font-mono text-xs">
          {selected.length}/{COMPARE_MAX_PROJECTS}
        </span>
      ) : null}
    </button>
  );
}
