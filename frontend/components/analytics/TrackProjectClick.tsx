"use client";

import { usePathname } from "next/navigation";
import { useCallback, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import type { AnalyticsMetadata } from "@/lib/analytics";

const PROJECT_HREF = /^\/projects\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/;

export function TrackProjectClick({
  context,
  sourceSlug,
  searchQuery,
  children,
}: {
  context: string;
  sourceSlug?: string;
  searchQuery?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      const match = PROJECT_HREF.exec(href);
      if (!match?.[1]) return;
      const projectSlug = match[1];
      const metadata: AnalyticsMetadata = { context };
      if (sourceSlug) metadata.sourceSlug = sourceSlug;
      trackEvent({
        eventType: "project_card_clicked",
        projectSlug,
        pagePath: pathname,
        metadata,
      });
      if (context === "related" && sourceSlug) {
        trackEvent({
          eventType: "related_project_clicked",
          projectSlug,
          pagePath: pathname,
          metadata: { sourceSlug },
        });
      }
      if (searchQuery && searchQuery.trim()) {
        trackEvent({
          eventType: "search_result_selected",
          projectSlug,
          pagePath: pathname,
          metadata: { query: searchQuery.trim().slice(0, 120), context },
        });
      }
    },
    [context, sourceSlug, searchQuery, pathname],
  );

  return (
    <div onClickCapture={handleClick} className="contents">
      {children}
    </div>
  );
}
