"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import type { AnalyticsEventType } from "@/lib/analytics";

export function AnalyticsSectionView({
  eventType,
  projectSlug,
  metadata,
  children,
  className,
}: {
  eventType: AnalyticsEventType;
  projectSlug?: string;
  metadata?: Record<string, string | number | boolean>;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || firedRef.current || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !firedRef.current) {
            firedRef.current = true;
            trackEvent({
              eventType,
              pagePath: window.location.pathname + window.location.search,
              ...(projectSlug ? { projectSlug } : {}),
              ...(metadata ? { metadata } : {}),
            });
            observer.disconnect();
          }
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eventType, projectSlug, metadata]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
