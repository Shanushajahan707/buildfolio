"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { trackDiscoverySectionViewed } from "@/lib/analytics/recommendations";
import { fetchRecommendations } from "@/lib/discovery-api-client";
import {
  clearDiscoveryPreferences,
  loadDiscoveryPreferences,
  saveDiscoveryPreferences,
} from "@/lib/discovery/preferences";
import { getRecentProjectSlugs, subscribeRecentProjects } from "@/lib/discovery/recent";
import {
  hasDiscoveryPreferences,
  type DiscoveryMetadata,
  type DiscoveryRecommendations,
  type VisitorDiscoveryPreferences,
} from "@/types/discovery";
import { EMPTY_DISCOVERY_PREFERENCES } from "@/types/discovery";
import { PreferenceEditor } from "./PreferenceEditor";
import { RecommendedPathCard } from "./RecommendedPathCard";
import { RecommendedProjectCard } from "./RecommendedProjectCard";
import { RecommendedResourceCard } from "./RecommendedResourceCard";

function preferenceCount(prefs: VisitorDiscoveryPreferences): number {
  const i = prefs.interests;
  return (
    i.technologies.length +
    i.categories.length +
    i.developmentApproaches.length +
    i.difficultyLevels.length +
    i.topics.length +
    prefs.preferredContentTypes.length
  );
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-border bg-surface/60 p-5">
      <div className="h-3 w-24 rounded bg-border" />
      <div className="mt-4 h-5 w-2/3 rounded bg-border" />
      <div className="mt-3 h-4 w-full rounded bg-border/70" />
      <div className="mt-2 h-4 w-4/5 rounded bg-border/70" />
    </div>
  );
}

function SectionHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-5">
      <h2 className="font-display text-2xl tracking-tight text-foreground">
        {title}
      </h2>
      {description ? (
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
          {description}
        </p>
      ) : null}
    </div>
  );
}

function useSectionView(section: string, active: boolean) {
  const fired = useRef(false);
  useEffect(() => {
    if (!active || fired.current) return;
    fired.current = true;
    trackDiscoverySectionViewed(section);
  }, [section, active]);
}

export function DiscoveryExperience({
  metadata,
}: {
  metadata: DiscoveryMetadata | null;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [preferences, setPreferences] = useState<VisitorDiscoveryPreferences>(
    EMPTY_DISCOVERY_PREFERENCES,
  );
  const [recommendations, setRecommendations] =
    useState<DiscoveryRecommendations | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
  const requestSeq = useRef(0);

  // Hydrate preferences + recent context from browser storage. Deferred to a
  // timeout so SSR output and the first client render stay identical.
  useEffect(() => {
    const id = window.setTimeout(() => {
      setPreferences(loadDiscoveryPreferences());
      setRecentSlugs(getRecentProjectSlugs());
      setHydrated(true);
    }, 0);
    const unsubscribe = subscribeRecentProjects(setRecentSlugs);
    return () => {
      window.clearTimeout(id);
      unsubscribe();
    };
  }, []);

  const personalized = useMemo(
    () => hydrated && hasDiscoveryPreferences(preferences),
    [hydrated, preferences],
  );

  const load = useCallback(
    async (prefs: VisitorDiscoveryPreferences, recent: string[]) => {
      const seq = ++requestSeq.current;
      setLoading(true);
      setLoadFailed(false);
      const result = await fetchRecommendations({
        preferences: prefs,
        context: recent.length > 0 ? { recentProjectSlugs: recent } : {},
      });
      if (seq !== requestSeq.current) return;
      if (!result) {
        setLoadFailed(true);
        setRecommendations(null);
      } else {
        setRecommendations(result);
      }
      setLoading(false);
    },
    [],
  );

  // Initial load + reload whenever saved preferences or recent context change.
  useEffect(() => {
    if (!hydrated) return;
    const id = window.setTimeout(() => void load(preferences, recentSlugs), 0);
    return () => window.clearTimeout(id);
  }, [hydrated, preferences, recentSlugs, load]);

  const handleSave = () => {
    saveDiscoveryPreferences(preferences);
    setEditorOpen(false);
    void load(preferences, recentSlugs);
  };

  const handleClear = () => {
    clearDiscoveryPreferences();
    setPreferences({ ...EMPTY_DISCOVERY_PREFERENCES });
    setEditorOpen(false);
    void load(EMPTY_DISCOVERY_PREFERENCES, recentSlugs);
  };

  const handleSkip = () => {
    setEditorOpen(false);
    void load(EMPTY_DISCOVERY_PREFERENCES, recentSlugs);
  };

  const mode = recommendations?.mode ?? (personalized ? "personalized" : "general");
  const projects = recommendations?.projects ?? [];
  const paths = recommendations?.learningPaths ?? [];
  const resources = recommendations?.resources ?? [];

  useSectionView("recommended", !loading && projects.length > 0);
  useSectionView("learning-paths", !loading && paths.length > 0);
  useSectionView("resources", !loading && resources.length > 0);

  const hasAnyResult = projects.length + paths.length + resources.length > 0;

  return (
    <div className="space-y-14">
      <section className="rounded-3xl border border-border bg-surface/70 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-display text-2xl tracking-tight text-foreground">
              {personalized ? "Your discovery preferences" : "Personalize discovery"}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              {personalized
                ? `${preferenceCount(preferences)} interests selected. Edit them anytime — nothing is required.`
                : "Pick a few interests and we will surface the most relevant projects, learning paths and resources. Skip anytime for general discovery."}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setEditorOpen((open) => !open)}
              className="rounded-xl border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
            >
              {editorOpen ? "Close editor" : personalized ? "Edit preferences" : "Choose interests"}
            </button>
            {personalized ? (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-xl border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-accent"
              >
                Reset
              </button>
            ) : null}
          </div>
        </div>

        {editorOpen ? (
          <div className="mt-6 border-t border-border pt-6">
            <PreferenceEditor
              metadata={metadata}
              value={preferences}
              onChange={setPreferences}
            />
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSave}
                className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
              >
                Save preferences
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="rounded-xl border border-border px-5 py-2.5 text-sm text-muted transition-colors hover:border-accent hover:text-foreground"
              >
                Clear all
              </button>
              {!personalized ? (
                <button
                  type="button"
                  onClick={handleSkip}
                  className="rounded-xl border border-border px-5 py-2.5 text-sm text-muted transition-colors hover:border-accent hover:text-foreground"
                >
                  Skip personalization
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>

      {loading ? (
        <section aria-label="Loading recommendations" aria-busy="true">
          <SectionHeader
            title={personalized ? "Recommended for you" : "Projects worth exploring"}
          />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        </section>
      ) : loadFailed ? (
        <section className="rounded-3xl border border-border bg-surface/70 p-8 text-center">
          <h2 className="font-display text-xl text-foreground">
            Recommendations are unavailable right now
          </h2>
          <p className="mt-2 text-sm text-muted">
            We could not load suggestions. Browse the projects directly or try again shortly.
          </p>
          <button
            type="button"
            onClick={() => void load(preferences, recentSlugs)}
            className="mt-5 rounded-xl border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Try again
          </button>
        </section>
      ) : !hasAnyResult ? (
        <section className="rounded-3xl border border-border bg-surface/70 p-8 text-center">
          <h2 className="font-display text-xl text-foreground">
            Nothing matches those interests yet
          </h2>
          <p className="mt-2 text-sm text-muted">
            Try broadening your selections or clearing a few preferences.
          </p>
          <button
            type="button"
            onClick={handleClear}
            className="mt-5 rounded-xl border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Reset preferences
          </button>
        </section>
      ) : (
        <>
          {projects.length > 0 ? (
            <section aria-label="Recommended projects">
              <SectionHeader
                title={
                  mode === "personalized"
                    ? "Recommended for you"
                    : "Projects worth exploring"
                }
                description={
                  mode === "personalized"
                    ? "Ranked from your selected interests and recent exploration."
                    : "Featured and recently published projects to get you started."
                }
              />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {projects.map((project, index) => (
                  <RecommendedProjectCard
                    key={project.id}
                    project={project}
                    position={index + 1}
                    recommendationType={mode}
                    section="recommended"
                  />
                ))}
              </div>
            </section>
          ) : null}

          {paths.length > 0 ? (
            <section aria-label="Recommended learning paths">
              <SectionHeader
                title="Related learning paths"
                description="Curated paths connected to your interests."
              />
              <div className="grid gap-4 sm:grid-cols-2">
                {paths.map((path, index) => (
                  <RecommendedPathCard
                    key={path.slug}
                    path={path}
                    position={index + 1}
                    recommendationType={mode}
                    section="learning-paths"
                  />
                ))}
              </div>
            </section>
          ) : null}

          {resources.length > 0 ? (
            <section aria-label="Related resources">
              <SectionHeader
                title="Explore further"
                description="Tours, playgrounds and docs connected to recommended projects."
              />
              <ul className="grid gap-3 sm:grid-cols-2">
                {resources.map((resource, index) => (
                  <RecommendedResourceCard
                    key={`${resource.type}-${resource.slug ?? resource.href}`}
                    resource={resource}
                    position={index + 1}
                    recommendationType={mode}
                    section="resources"
                  />
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
