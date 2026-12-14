"use client";

import { useEffect } from "react";
import { onCLS, onFCP, onINP, onLCP } from "web-vitals";
import { trackEvent } from "@/lib/analytics";

/**
 * Reports Core Web Vitals through the existing analytics pipeline. Events are
 * consent-gated and batched by `trackEvent`; each metric fires at most once
 * per page load (plus INP's final dispatch on visibility change).
 */
export function WebVitals() {
  useEffect(() => {
    const report = (metric: {
      name: string;
      value: number;
      rating: string;
    }) => {
      trackEvent({
        eventType: "web_vital",
        metadata: {
          metric: metric.name,
          value: Math.round(metric.value * 1000) / 1000,
          rating: metric.rating,
        },
      });
    };
    onLCP(report);
    onINP(report);
    onCLS(report);
    onFCP(report);
  }, []);

  return null;
}
