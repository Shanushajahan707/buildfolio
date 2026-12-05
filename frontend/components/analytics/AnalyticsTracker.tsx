"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { trackPageView } from "@/lib/analytics";

const PROJECT_PATH = /^\/projects\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/;
const TECHNOLOGY_PATH = /^\/explore\/technology\/([^/]+)\/?$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function classifyPath(pathname: string) {
  const projectMatch = PROJECT_PATH.exec(pathname);
  if (projectMatch?.[1] && SLUG_PATTERN.test(projectMatch[1])) {
    return {
      eventType: "project_view" as const,
      projectSlug: projectMatch[1],
      metadata: undefined,
    };
  }
  const technologyMatch = TECHNOLOGY_PATH.exec(pathname);
  if (technologyMatch?.[1]) {
    let name = technologyMatch[1];
    try {
      name = decodeURIComponent(name);
    } catch {
      // Keep raw segment.
    }
    return {
      eventType: "technology_visit" as const,
      projectSlug: undefined,
      metadata: { technology: name.slice(0, 80) },
    };
  }
  if (pathname === "/explore" || pathname.startsWith("/explore?")) {
    return { eventType: "explore_visit" as const, projectSlug: undefined, metadata: undefined };
  }
  if (pathname === "/compare") {
    return { eventType: "compare_visit" as const, projectSlug: undefined, metadata: undefined };
  }
  return { eventType: "page_view" as const, projectSlug: undefined, metadata: undefined };
}

export function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const search = searchParams.toString();
    const pagePath = search ? `${pathname}?${search}` : pathname;
    const key = pagePath;
    if (lastKeyRef.current === key) {
      return;
    }
    lastKeyRef.current = key;

    const classification = classifyPath(pathname);
    trackPageView("page_view", { pagePath });
    if (classification.eventType !== "page_view") {
      trackPageView(classification.eventType, {
        pagePath,
        ...(classification.projectSlug
          ? { projectSlug: classification.projectSlug }
          : {}),
        ...(classification.metadata ? { metadata: classification.metadata } : {}),
      });
    }
  }, [pathname, searchParams]);

  return null;
}
