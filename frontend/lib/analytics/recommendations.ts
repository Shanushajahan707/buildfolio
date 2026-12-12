"use client";

import { useEffect, useRef } from "react";
import { trackEvent } from "./client";

export type RecommendationResourceType =
  | "project"
  | "learning-path"
  | "guided-tour"
  | "playground"
  | "documentation"
  | "architecture";

export interface RecommendationContext {
  recommendationType?: "personalized" | "general" | "related" | "continue";
  section?: string;
  position?: number;
  reasonCode?: string;
  sourceResourceType?: string;
  sourceResourceSlug?: string;
}

function baseMetadata(context: RecommendationContext) {
  return {
    ...(context.recommendationType
      ? { recommendationType: context.recommendationType }
      : {}),
    ...(context.section ? { discoverySection: context.section } : {}),
    ...(context.position !== undefined
      ? { recommendationPosition: context.position }
      : {}),
    ...(context.reasonCode ? { recommendationReason: context.reasonCode } : {}),
    ...(context.sourceResourceType
      ? { sourceResourceType: context.sourceResourceType }
      : {}),
    ...(context.sourceResourceSlug
      ? { sourceResourceSlug: context.sourceResourceSlug }
      : {}),
  };
}

export function trackDiscoverySectionViewed(section: string): void {
  trackEvent({
    eventType: "discovery_section_viewed",
    pagePath: "/discover",
    metadata: { discoverySection: section },
  });
}

export function trackPreferencesSaved(preferenceCount: number): void {
  trackEvent({
    eventType: "discovery_preferences_saved",
    pagePath: "/discover",
    metadata: { preferenceCount },
  });
}

export function trackPreferencesCleared(): void {
  trackEvent({
    eventType: "discovery_preferences_cleared",
    pagePath: "/discover",
  });
}

export function trackRecommendationImpression(
  resourceType: RecommendationResourceType,
  resourceSlug: string,
  context: RecommendationContext = {},
): void {
  trackEvent({
    eventType: "recommendation_impression",
    metadata: {
      recommendedResourceType: resourceType,
      recommendedResourceSlug: resourceSlug,
      ...baseMetadata(context),
    },
  });
}

export function trackRecommendationClick(
  resourceType: RecommendationResourceType,
  resourceSlug: string,
  context: RecommendationContext = {},
): void {
  trackEvent({
    eventType: "recommendation_clicked",
    metadata: {
      recommendedResourceType: resourceType,
      recommendedResourceSlug: resourceSlug,
      ...baseMetadata(context),
    },
  });
}

export function trackRecommendationDismissed(
  resourceType: RecommendationResourceType,
  resourceSlug: string,
  context: RecommendationContext = {},
): void {
  trackEvent({
    eventType: "recommendation_dismissed",
    metadata: {
      recommendedResourceType: resourceType,
      recommendedResourceSlug: resourceSlug,
      ...baseMetadata(context),
    },
  });
}

export function trackRelatedResourceClick(input: {
  sourceResourceType: string;
  sourceResourceSlug: string;
  targetType: string;
  targetSlug: string;
  section?: string;
}): void {
  trackEvent({
    eventType: "related_resource_clicked",
    metadata: {
      sourceResourceType: input.sourceResourceType,
      sourceResourceSlug: input.sourceResourceSlug,
      resourceType: input.targetType,
      targetSlug: input.targetSlug,
      ...(input.section ? { discoverySection: input.section } : {}),
    },
  });
}

const impressedKeys = new Set<string>();

function impressionKey(
  resourceType: RecommendationResourceType,
  resourceSlug: string,
): string {
  const path = typeof window !== "undefined" ? window.location.pathname : "";
  return `${path}:${resourceType}:${resourceSlug}`;
}

function fireImpressionOnce(
  resourceType: RecommendationResourceType,
  resourceSlug: string,
  context: RecommendationContext,
): void {
  const key = impressionKey(resourceType, resourceSlug);
  if (impressedKeys.has(key)) return;
  impressedKeys.add(key);
  trackRecommendationImpression(resourceType, resourceSlug, context);
}

/**
 * Returns a ref to attach to a recommendation element. Fires a single
 * recommendation_impression event per resource per page view when the element
 * becomes meaningfully visible (IntersectionObserver, 40% threshold).
 */
export function useRecommendationImpression<T extends HTMLElement = HTMLElement>(
  resourceType: RecommendationResourceType,
  resourceSlug: string,
  context: RecommendationContext = {},
): { current: T | null } {
  const elementRef = useRef<T | null>(null);
  const contextRef = useRef(context);
  const slugRef = useRef(resourceSlug);
  const typeRef = useRef(resourceType);

  useEffect(() => {
    contextRef.current = context;
    slugRef.current = resourceSlug;
    typeRef.current = resourceType;
  });

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    if (typeof IntersectionObserver === "undefined") {
      fireImpressionOnce(typeRef.current, slugRef.current, contextRef.current);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.disconnect();
          fireImpressionOnce(typeRef.current, slugRef.current, contextRef.current);
          return;
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [resourceType, resourceSlug]);

  return elementRef;
}
