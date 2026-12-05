"use client";

import type { ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import type { AnalyticsEventType } from "@/lib/analytics";
import type { ProjectLinkKind } from "@/types/project";

export function externalLinkEventType(
  url: string,
  kind: ProjectLinkKind,
): { eventType: AnalyticsEventType; linkKind?: string } {
  if (kind === "demo") {
    return { eventType: "demo_link_clicked" };
  }
  if (kind === "live") {
    return { eventType: "demo_link_clicked" };
  }
  if (kind === "source") {
    try {
      const host = new URL(url).hostname.toLowerCase();
      if (host === "github.com" || host.endsWith(".github.com") || host === "gitlab.com") {
        return { eventType: "github_link_clicked" };
      }
    } catch {
      // Fall through to generic external link.
    }
    return { eventType: "external_link_clicked", linkKind: "source" };
  }
  return { eventType: "external_link_clicked", linkKind: kind };
}

export function trackProjectExternalLink(
  projectSlug: string,
  url: string,
  kind: ProjectLinkKind,
): void {
  const { eventType, linkKind } = externalLinkEventType(url, kind);
  trackEvent({
    eventType,
    projectSlug,
    pagePath:
      typeof window !== "undefined"
        ? window.location.pathname + window.location.search
        : `/projects/${projectSlug}`,
    ...(linkKind ? { metadata: { linkKind } } : {}),
  });
}

export function TrackedExternalLink({
  href,
  kind,
  projectSlug,
  className,
  children,
}: {
  href: string;
  kind: ProjectLinkKind;
  projectSlug: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={className}
      onClick={() => trackProjectExternalLink(projectSlug, href, kind)}
    >
      {children}
    </a>
  );
}
