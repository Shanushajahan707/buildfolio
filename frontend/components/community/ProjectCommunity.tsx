"use client";

import { useState } from "react";
import { AppreciationButton } from "@/components/community/AppreciationButton";
import { DiscussionsPanel } from "@/components/community/DiscussionsPanel";
import { FeedbackPanel } from "@/components/community/FeedbackPanel";

type Tab = "feedback" | "discussions";

export function ProjectCommunity({ slug }: { slug: string }) {
  const [tab, setTab] = useState<Tab>("feedback");

  return (
    <section className="mt-20" aria-labelledby="community-heading">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2
            id="community-heading"
            className="font-mono text-xs uppercase tracking-[0.22em] text-primary"
          >
            Community
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            Share feedback, ask technical questions and discuss this project.
            Contributions are reviewed before appearing publicly.
          </p>
        </div>
        <AppreciationButton slug={slug} />
      </div>

      <div
        className="mt-8 flex gap-2 border-b border-border"
        role="tablist"
        aria-label="Community sections"
      >
        {(
          [
            ["feedback", "Feedback & suggestions"],
            ["discussions", "Discussions"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`rounded-t-xl px-4 py-2.5 text-sm transition-colors ${
              tab === value
                ? "border-b-2 border-accent text-accent"
                : "text-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6" role="tabpanel">
        {tab === "feedback" ? (
          <FeedbackPanel slug={slug} />
        ) : (
          <DiscussionsPanel slug={slug} />
        )}
      </div>
    </section>
  );
}
