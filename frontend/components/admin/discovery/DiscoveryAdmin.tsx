"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  deleteDiscoveryOverride,
  getDiscoveryConfig,
  listDiscoveryOverrides,
  saveDiscoveryConfig,
  upsertDiscoveryOverride,
  type DiscoveryConfig,
  type DiscoveryOverride,
  type DiscoveryOverrideResourceType,
} from "@/lib/admin/discovery";
import { listAdminProjects } from "@/lib/admin/client";
import { listLearningPaths } from "@/lib/admin/learningPaths";
import { useToast } from "@/components/admin/toast";
import { DataTable, EmptyState, SectionCard, StatCard, formatNumber } from "@/components/admin/analytics/widgets";

const selectClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent";
const inputClass =
  "w-24 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent";

const WEIGHT_FIELDS: Array<{ key: keyof DiscoveryConfig["weights"]; label: string }> = [
  { key: "technology", label: "Technology match" },
  { key: "category", label: "Category match" },
  { key: "topic", label: "Topic match" },
  { key: "approach", label: "Approach match" },
  { key: "difficulty", label: "Difficulty match" },
  { key: "contentType", label: "Content type" },
  { key: "featured", label: "Featured boost" },
  { key: "editorSelected", label: "Editor selected" },
  { key: "relatedBoost", label: "Related boost" },
];

const LIMIT_FIELDS: Array<{ key: keyof DiscoveryConfig["limits"]; label: string }> = [
  { key: "projectsPerSection", label: "Projects per section" },
  { key: "learningPathsPerSection", label: "Learning paths per section" },
  { key: "resourcesPerSection", label: "Resources per section" },
  { key: "minScore", label: "Minimum score" },
];

export function DiscoveryAdmin() {
  const toast = useToast();
  const [overrides, setOverrides] = useState<DiscoveryOverride[]>([]);
  const [config, setConfig] = useState<DiscoveryConfig | null>(null);
  const [projects, setProjects] = useState<Array<{ slug: string; title: string }>>([]);
  const [paths, setPaths] = useState<Array<{ slug: string; title: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [resourceType, setResourceType] = useState<DiscoveryOverrideResourceType>("project");
  const [slug, setSlug] = useState("");
  const [excluded, setExcluded] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [priority, setPriority] = useState(0);
  const [editKey, setEditKey] = useState<string | null>(null);

  const [weightDraft, setWeightDraft] = useState<Record<string, string>>({});
  const [limitDraft, setLimitDraft] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [overrideResult, configResult, projectList, pathList] = await Promise.all([
        listDiscoveryOverrides(),
        getDiscoveryConfig(),
        listAdminProjects({ limit: 200 }),
        listLearningPaths().catch(() => ({ learningPaths: [] })),
      ]);
      setOverrides(overrideResult.items);
      setConfig(configResult);
      setProjects(projectList.map((p) => ({ slug: p.slug, title: p.title })));
      setPaths(
        (pathList.learningPaths ?? []).map((p) => ({
          slug: p.slug,
          title: p.title,
        })),
      );
      setWeightDraft(
        Object.fromEntries(
          WEIGHT_FIELDS.map((f) => [f.key, String(configResult.weights[f.key])]),
        ),
      );
      setLimitDraft(
        Object.fromEntries(
          LIMIT_FIELDS.map((f) => [f.key, String(configResult.limits[f.key])]),
        ),
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load discovery settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const slugOptions = useMemo(
    () => (resourceType === "project" ? projects : paths),
    [resourceType, projects, paths],
  );

  const overrideKey = (item: DiscoveryOverride) => `${item.resourceType}:${item.slug}`;

  function startEdit(item: DiscoveryOverride) {
    setEditKey(overrideKey(item));
    setResourceType(item.resourceType);
    setSlug(item.slug);
    setExcluded(item.excluded);
    setPinned(item.pinned);
    setPriority(item.priority);
  }

  async function handleSaveOverride() {
    if (!slug) {
      toast.error("Choose a resource first.");
      return;
    }
    setBusy(true);
    try {
      const saved = await upsertDiscoveryOverride(resourceType, slug, {
        excluded,
        pinned,
        priority,
      });
      setOverrides((prev) => {
        const rest = prev.filter(
          (item) => overrideKey(item) !== overrideKey(saved),
        );
        return [...rest, saved].sort((a, b) =>
          `${a.resourceType}:${a.slug}`.localeCompare(`${b.resourceType}:${b.slug}`),
        );
      });
      setEditKey(null);
      toast.success("Discovery override saved.");
    } catch {
      toast.error("Could not save the override.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteOverride(item: DiscoveryOverride) {
    setBusy(true);
    try {
      await deleteDiscoveryOverride(item.resourceType, item.slug);
      setOverrides((prev) => prev.filter((o) => overrideKey(o) !== overrideKey(item)));
      toast.success("Override removed.");
    } catch {
      toast.error("Could not remove the override.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveConfig() {
    const weights: Record<string, number> = {};
    const limits: Record<string, number> = {};
    for (const field of WEIGHT_FIELDS) {
      const value = Number(weightDraft[field.key]);
      if (!Number.isFinite(value) || value < 0 || value > 100) {
        toast.error(`Weight "${field.label}" must be between 0 and 100.`);
        return;
      }
      weights[field.key] = value;
    }
    for (const field of LIMIT_FIELDS) {
      const value = Number(limitDraft[field.key]);
      if (!Number.isFinite(value)) {
        toast.error(`Limit "${field.label}" must be a number.`);
        return;
      }
      limits[field.key] = value;
    }
    setBusy(true);
    try {
      const saved = await saveDiscoveryConfig({
        weights: weights as never,
        limits: limits as never,
      });
      setConfig(saved);
      toast.success("Recommendation configuration saved.");
    } catch {
      toast.error("Could not save configuration.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground">Discovery</h1>
          <p className="mt-1 text-sm text-muted">
            Pin, exclude and prioritize projects and learning paths in recommendations,
            and tune the scoring weights.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      ) : null}

      {config ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Overrides" value={formatNumber(overrides.length)} />
          <StatCard
            label="Pinned"
            value={formatNumber(overrides.filter((o) => o.pinned).length)}
          />
          <StatCard
            label="Excluded"
            value={formatNumber(overrides.filter((o) => o.excluded).length)}
          />
          <StatCard
            label="Config"
            value={config.isDefault ? "Defaults" : "Custom"}
          />
        </div>
      ) : null}

      <SectionCard
        title="Resource overrides"
        description="Excluded resources never appear in recommendations. Pinned resources surface first; priority breaks ties."
      >
        {loading && overrides.length === 0 ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : overrides.length === 0 ? (
          <EmptyState message="No overrides yet. Add one below to influence recommendations." />
        ) : (
          <DataTable
            head={["Resource", "Type", "Excluded", "Pinned", "Priority", ""]}
            rows={overrides.map((item) => [
              <span key="r" className="font-medium">
                {item.slug}
                <span className="block font-mono text-xs text-muted">
                  {item.resourceType}
                </span>
              </span>,
              item.resourceType === "project" ? "Project" : "Learning path",
              item.excluded ? "Yes" : "No",
              item.pinned ? "Yes" : "No",
              item.priority,
              <span key="a" className="flex gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="text-sm text-accent hover:underline"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteOverride(item)}
                  disabled={busy}
                  className="text-sm text-rose-300 hover:underline disabled:opacity-50"
                >
                  Remove
                </button>
              </span>,
            ])}
          />
        )}
      </SectionCard>

      <SectionCard title="Add or update an override" description="Choose a published resource, then set its discovery behavior.">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted">
            Resource type
            <select
              className={selectClass}
              value={resourceType}
              onChange={(event) => {
                setResourceType(event.target.value as DiscoveryOverrideResourceType);
                setSlug("");
              }}
            >
              <option value="project">Project</option>
              <option value="learning-path">Learning path</option>
            </select>
          </label>
          <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs text-muted">
            Resource
            <select
              className={selectClass}
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
            >
              <option value="">Select…</option>
              {slugOptions.map((option) => (
                <option key={option.slug} value={option.slug}>
                  {option.title} ({option.slug})
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={excluded}
              onChange={(event) => setExcluded(event.target.checked)}
              className="h-4 w-4 accent-accent"
            />
            Exclude
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(event) => setPinned(event.target.checked)}
              className="h-4 w-4 accent-accent"
            />
            Pin
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted">
            Priority (-100…100)
            <input
              type="number"
              min={-100}
              max={100}
              className={inputClass}
              value={priority}
              onChange={(event) => setPriority(Number(event.target.value))}
            />
          </label>
          <button
            type="button"
            onClick={() => void handleSaveOverride()}
            disabled={busy || !slug}
            className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {editKey ? "Update override" : "Save override"}
          </button>
          {editKey ? (
            <button
              type="button"
              onClick={() => setEditKey(null)}
              className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-accent"
            >
              Cancel
            </button>
          ) : null}
        </div>
      </SectionCard>

      {config ? (
        <SectionCard
          title="Recommendation configuration"
          description={
            config.isDefault
              ? "Using default weights and limits. Adjust and save to customize."
              : `Last updated ${config.updatedAt ? config.updatedAt.slice(0, 10) : "—"}.`
          }
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium text-foreground">Scoring weights (0–100)</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {WEIGHT_FIELDS.map((field) => (
                  <label key={field.key} className="flex items-center justify-between gap-3 text-sm text-muted">
                    {field.label}
                    <input
                      type="number"
                      min={0}
                      max={100}
                      className={inputClass}
                      value={weightDraft[field.key] ?? ""}
                      onChange={(event) =>
                        setWeightDraft((prev) => ({ ...prev, [field.key]: event.target.value }))
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-foreground">Section limits</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {LIMIT_FIELDS.map((field) => (
                  <label key={field.key} className="flex items-center justify-between gap-3 text-sm text-muted">
                    {field.label}
                    <input
                      type="number"
                      min={field.key === "minScore" ? 0 : 1}
                      max={field.key === "minScore" ? 100 : 24}
                      className={inputClass}
                      value={limitDraft[field.key] ?? ""}
                      onChange={(event) =>
                        setLimitDraft((prev) => ({ ...prev, [field.key]: event.target.value }))
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => void handleSaveConfig()}
              disabled={busy}
              className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Save configuration
            </button>
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}
