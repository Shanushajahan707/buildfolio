"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type {
  AdminTheme,
  AdminThemeColors,
  AdminThemePatch,
  AdminThemeTokens,
  AdminThemeWorld,
  AdminThemeWrite,
} from "@/types/admin";
import { ApiError, createTheme, updateTheme } from "@/lib/admin/client";
import { CheckboxField, Field, TextArea, TextInput } from "./editor/fields";
import { useToast } from "./toast";
import { WorldThemePreview } from "./WorldThemePreview";

const DEFAULT_COLORS: AdminThemeColors = {
  background: "#0b0f0e",
  surface: "#101613",
  raised: "#151d1a",
  primary: "#2dd4bf",
  accent: "#a7f3d0",
  foreground: "#f3efe6",
  muted: "#9fb3ac",
  border: "#2a3a35",
};

const COLOR_FIELDS: { key: keyof AdminThemeColors; label: string }[] = [
  { key: "background", label: "Background" },
  { key: "surface", label: "Surface" },
  { key: "raised", label: "Raised" },
  { key: "primary", label: "Primary" },
  { key: "accent", label: "Accent" },
  { key: "foreground", label: "Text" },
  { key: "muted", label: "Muted" },
  { key: "border", label: "Border" },
];

const FONT_FIELDS = [
  { key: "displayFont", label: "Display font", hint: "e.g. Georgia, serif" },
  { key: "bodyFont", label: "Body font", hint: "e.g. Inter, sans-serif" },
  { key: "monoFont", label: "Mono font", hint: "e.g. JetBrains Mono, monospace" },
] as const;

const WORLD_ENVIRONMENTS = [
  { value: "", label: "Auto (theme default)" },
  { value: "dev-nexus", label: "Dev Nexus" },
  { value: "circuit-garden", label: "Circuit Garden" },
  { value: "aurora-grid", label: "Aurora Grid" },
  { value: "void-deep", label: "Void Deep" },
] as const;

interface FormState {
  slug: string;
  name: string;
  description: string;
  colors: AdminThemeColors;
  displayFont: string;
  bodyFont: string;
  monoFont: string;
  smoothScroll: boolean;
  worldEnvironment: string;
  worldSkyTop: string;
  worldSkyBottom: string;
  worldFogColor: string;
  worldFogDensity: string;
  worldTerrainBase: string;
  worldStructureEmissive: string;
  worldParticles: boolean;
  worldStars: boolean;
  worldIntensity: string;
  worldGuideCore: string;
  worldGuideHologram: string;
  worldGuideEnabled: boolean;
  worldTouched: boolean;
}

function initialState(theme?: AdminTheme): FormState {
  const world = theme?.tokens.world;
  return {
    slug: theme?.slug ?? "",
    name: theme?.name ?? "",
    description: theme?.description ?? "",
    colors: { ...DEFAULT_COLORS, ...(theme?.tokens.colors ?? {}) },
    displayFont: theme?.tokens.typography?.displayFont ?? "",
    bodyFont: theme?.tokens.typography?.bodyFont ?? "",
    monoFont: theme?.tokens.typography?.monoFont ?? "",
    smoothScroll: theme?.tokens.motion?.smoothScroll ?? false,
    worldEnvironment: world?.environment ?? "",
    worldSkyTop: world?.sky?.top ?? "",
    worldSkyBottom: world?.sky?.bottom ?? "",
    worldFogColor: world?.fog?.color ?? "",
    worldFogDensity: world?.fog?.density?.toString() ?? "",
    worldTerrainBase: world?.terrain?.base ?? "",
    worldStructureEmissive: world?.structures?.emissive ?? "",
    worldParticles: world?.effects?.particles ?? true,
    worldStars: world?.effects?.stars ?? true,
    worldIntensity: world?.effects?.intensity?.toString() ?? "",
    worldGuideCore: world?.guide?.core ?? "",
    worldGuideHologram: world?.guide?.hologram ?? "",
    worldGuideEnabled: world?.guide?.enabled ?? true,
    worldTouched: Boolean(world),
  };
}

function worldColor(value: string): string | undefined {
  return value.trim() === "" ? undefined : value.trim();
}

function worldNumber(value: string): number | undefined {
  if (value.trim() === "") {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function formWorld(form: FormState): AdminThemeWorld {
  const skyTop = worldColor(form.worldSkyTop);
  const skyBottom = worldColor(form.worldSkyBottom);
  const fogColor = worldColor(form.worldFogColor);
  const fogDensity = worldNumber(form.worldFogDensity);
  const terrainBase = worldColor(form.worldTerrainBase);
  const structureEmissive = worldColor(form.worldStructureEmissive);
  const intensity = worldNumber(form.worldIntensity);
  const guideCore = worldColor(form.worldGuideCore);
  const guideHologram = worldColor(form.worldGuideHologram);
  return {
    ...(form.worldEnvironment ? { environment: form.worldEnvironment } : {}),
    ...(skyTop || skyBottom
      ? { sky: { ...(skyTop ? { top: skyTop } : {}), ...(skyBottom ? { bottom: skyBottom } : {}) } }
      : {}),
    ...(fogColor || fogDensity !== undefined
      ? { fog: { ...(fogColor ? { color: fogColor } : {}), ...(fogDensity !== undefined ? { density: fogDensity } : {}) } }
      : {}),
    ...(terrainBase ? { terrain: { base: terrainBase } } : {}),
    ...(structureEmissive ? { structures: { emissive: structureEmissive } } : {}),
    effects: {
      particles: form.worldParticles,
      stars: form.worldStars,
      ...(intensity !== undefined ? { intensity } : {}),
    },
    ...(guideCore || guideHologram || !form.worldGuideEnabled
      ? {
          guide: {
            ...(guideCore ? { core: guideCore } : {}),
            ...(guideHologram ? { hologram: guideHologram } : {}),
            enabled: form.worldGuideEnabled,
          },
        }
      : {}),
  };
}

function toTokens(form: FormState): AdminThemeTokens {
  const typography = {
    ...(form.displayFont.trim() ? { displayFont: form.displayFont.trim() } : {}),
    ...(form.bodyFont.trim() ? { bodyFont: form.bodyFont.trim() } : {}),
    ...(form.monoFont.trim() ? { monoFont: form.monoFont.trim() } : {}),
  };
  return {
    colors: form.colors,
    ...(Object.keys(typography).length > 0 ? { typography } : {}),
    motion: { smoothScroll: form.smoothScroll },
    ...(form.worldTouched ? { world: formWorld(form) } : {}),
  };
}

function toPayload(form: FormState): AdminThemeWrite | AdminThemePatch {
  const base = {
    name: form.name.trim(),
    description: form.description.trim() || null,
    tokens: toTokens(form),
  };
  return { ...base, slug: form.slug.trim() };
}

function toColorInputValue(value: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000";
}

function ThemePreview({ form }: { form: FormState }) {
  const { colors } = form;
  const previewStyle = {
    backgroundColor: colors.background,
    color: colors.foreground,
    fontFamily: form.bodyFont.trim() || undefined,
  } as const;

  return (
    <div
      className="overflow-hidden rounded-2xl border"
      style={{ borderColor: colors.border, backgroundColor: colors.background }}
      aria-label="Theme preview"
    >
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: colors.border, backgroundColor: colors.surface }}
      >
        <span
          className="text-sm font-semibold"
          style={{ color: colors.foreground, fontFamily: form.displayFont.trim() || undefined }}
        >
          Project Universe
        </span>
        <span className="text-xs" style={{ color: colors.muted, fontFamily: form.monoFont.trim() || undefined }}>
          NAV
        </span>
      </div>
      <div className="space-y-3 p-4">
        <div
          className="rounded-xl border p-4"
          style={{ borderColor: colors.border, backgroundColor: colors.surface }}
        >
          <div className="h-1 w-16 rounded-full" style={{ backgroundColor: colors.primary }} />
          <p
            className="mt-3 text-lg font-semibold"
            style={{ color: colors.foreground, fontFamily: form.displayFont.trim() || undefined }}
          >
            Every project has a story.
          </p>
          <p className="mt-1 text-sm" style={{ color: colors.muted }}>
            A short line of supporting copy in the muted tone.
          </p>
          <div className="mt-3 flex gap-2">
            <span
              className="rounded-full px-3 py-1 text-xs font-semibold"
              style={{ backgroundColor: colors.accent, color: colors.background }}
            >
              Primary action
            </span>
            <span
              className="rounded-full border px-3 py-1 text-xs"
              style={{ borderColor: colors.border, color: colors.foreground }}
            >
              Secondary
            </span>
          </div>
        </div>
        <div
          className="rounded-xl border p-3"
          style={{ borderColor: colors.border, backgroundColor: colors.raised }}
        >
          <p className="text-xs" style={{ color: colors.primary }}>
            Status chip
          </p>
          <p className="mt-1 text-sm" style={{ color: colors.muted }}>
            Raised surface sample
          </p>
        </div>
      </div>
      <p className="sr-only" style={previewStyle} />
    </div>
  );
}

export function ThemeEditorForm({
  mode,
  theme,
}: {
  mode: "create" | "edit";
  theme?: AdminTheme;
}) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<FormState>(() => initialState(theme));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setDirty(true);
    setSavedAt(null);
  };

  const setColor = (key: keyof AdminThemeColors, value: string) => {
    setForm((current) => ({
      ...current,
      colors: { ...current.colors, [key]: value },
    }));
    setDirty(true);
    setSavedAt(null);
  };

  const setWorld = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value, worldTouched: true }));
    setDirty(true);
    setSavedAt(null);
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      if (mode === "create") {
        const created = await createTheme(toPayload(form) as AdminThemeWrite);
        toast.success("Theme created");
        router.push(`/console/themes/${created.slug}`);
        return;
      }
      if (!theme) return;
      const { slug: _slug, ...patch } = toPayload(form) as AdminThemeWrite;
      void _slug;
      await updateTheme(theme.slug, patch as AdminThemePatch);
      toast.success("Theme saved");
      setDirty(false);
      setSavedAt(new Date().toLocaleTimeString());
    } catch (err) {
      const message =
        err instanceof ApiError
          ? (() => {
              const details = err.details as
                | { issues?: { path: string | (string | number)[]; message: string }[] }
                | undefined;
              const issueText = details?.issues
                ?.map(
                  (issue) =>
                    `${Array.isArray(issue.path) ? issue.path.join(".") : issue.path}: ${issue.message}`,
                )
                .join("; ");
              return issueText ? `${err.message} — ${issueText}` : err.message;
            })()
          : "Something went wrong. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8">
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-6">
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-xl text-foreground">Basics</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {mode === "create" ? (
                <Field label="Slug" hint="Lowercase letters, numbers, and hyphens.">
                  <TextInput
                    value={form.slug}
                    onChange={(event) => set("slug", event.target.value)}
                    placeholder="midnight"
                    required
                  />
                </Field>
              ) : null}
              <Field label="Name">
                <TextInput
                  value={form.name}
                  onChange={(event) => set("name", event.target.value)}
                  placeholder="Midnight"
                  required
                />
              </Field>
              <div className={mode === "create" ? "sm:col-span-2" : "sm:col-span-2"}>
                <Field label="Description">
                  <TextArea
                    value={form.description}
                    onChange={(event) => set("description", event.target.value)}
                    rows={2}
                    placeholder="What is this theme for?"
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-xl text-foreground">Palette</h2>
            <p className="mt-1 text-sm text-muted">
              Applied as CSS variables on public pages — no redeploy needed.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {COLOR_FIELDS.map(({ key, label }) => (
                <div key={key} className="flex items-end gap-2">
                  <label className="flex flex-col gap-1.5 text-sm text-muted">
                    <span>{label}</span>
                    <span className="flex items-center gap-2">
                      <input
                        type="color"
                        value={toColorInputValue(form.colors[key])}
                        onChange={(event) => setColor(key, event.target.value)}
                        className="h-9 w-12 cursor-pointer rounded-lg border border-border bg-background p-1"
                        aria-label={`${label} color picker`}
                      />
                      <TextInput
                        value={form.colors[key]}
                        onChange={(event) => setColor(key, event.target.value)}
                        placeholder="#0b0f0e"
                        className="font-mono text-xs"
                        pattern="^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$"
                      />
                    </span>
                  </label>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-xl text-foreground">Typography &amp; motion</h2>
            <p className="mt-1 text-sm text-muted">
              Optional. Font names must be available to the visitor&apos;s browser.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {FONT_FIELDS.map(({ key, label, hint }) => (
                <Field key={key} label={label} hint={hint}>
                  <TextInput
                    value={form[key]}
                    onChange={(event) => set(key, event.target.value)}
                    placeholder="Default"
                  />
                </Field>
              ))}
            </div>
            <div className="mt-5">
              <CheckboxField
                label="Smooth scrolling"
                checked={form.smoothScroll}
                onChange={(event) => set("smoothScroll", event.target.checked)}
              />
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-xl text-foreground">3D world</h2>
            <p className="mt-1 text-sm text-muted">
              Optional. Controls the public 3D world environment. Empty fields fall
              back to the palette above.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Environment preset">
                <select
                  value={form.worldEnvironment}
                  onChange={(event) => setWorld("worldEnvironment", event.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                >
                  {WORLD_ENVIRONMENTS.map((env) => (
                    <option key={env.value} value={env.value}>
                      {env.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Terrain base">
                <TextInput
                  value={form.worldTerrainBase}
                  onChange={(event) => setWorld("worldTerrainBase", event.target.value)}
                  placeholder="#101613"
                  className="font-mono text-xs"
                  pattern="^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})?$"
                />
              </Field>
              <Field label="Sky top">
                <TextInput
                  value={form.worldSkyTop}
                  onChange={(event) => setWorld("worldSkyTop", event.target.value)}
                  placeholder="#0b0f0e"
                  className="font-mono text-xs"
                  pattern="^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})?$"
                />
              </Field>
              <Field label="Sky bottom">
                <TextInput
                  value={form.worldSkyBottom}
                  onChange={(event) => setWorld("worldSkyBottom", event.target.value)}
                  placeholder="#101613"
                  className="font-mono text-xs"
                  pattern="^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})?$"
                />
              </Field>
              <Field label="Fog color">
                <TextInput
                  value={form.worldFogColor}
                  onChange={(event) => setWorld("worldFogColor", event.target.value)}
                  placeholder="#0b0f0e"
                  className="font-mono text-xs"
                  pattern="^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})?$"
                />
              </Field>
              <Field label="Fog density (0–1)">
                <TextInput
                  value={form.worldFogDensity}
                  onChange={(event) => setWorld("worldFogDensity", event.target.value)}
                  placeholder="0.35"
                  inputMode="decimal"
                  className="font-mono text-xs"
                />
              </Field>
              <Field label="Structure emissive">
                <TextInput
                  value={form.worldStructureEmissive}
                  onChange={(event) => setWorld("worldStructureEmissive", event.target.value)}
                  placeholder="#a7f3d0"
                  className="font-mono text-xs"
                  pattern="^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})?$"
                />
              </Field>
              <Field label="Effects intensity (0–2)">
                <TextInput
                  value={form.worldIntensity}
                  onChange={(event) => setWorld("worldIntensity", event.target.value)}
                  placeholder="1"
                  inputMode="decimal"
                  className="font-mono text-xs"
                />
              </Field>
              <Field label="AI guide core">
                <TextInput
                  value={form.worldGuideCore}
                  onChange={(event) => setWorld("worldGuideCore", event.target.value)}
                  placeholder="#2dd4bf"
                  className="font-mono text-xs"
                  pattern="^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})?$"
                />
              </Field>
              <Field label="AI guide hologram">
                <TextInput
                  value={form.worldGuideHologram}
                  onChange={(event) => setWorld("worldGuideHologram", event.target.value)}
                  placeholder="#a7f3d0"
                  className="font-mono text-xs"
                  pattern="^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})?$"
                />
              </Field>
            </div>
            <div className="mt-5 flex flex-col gap-3">
              <CheckboxField
                label="Ambient particles"
                checked={form.worldParticles}
                onChange={(event) => setWorld("worldParticles", event.target.checked)}
              />
              <CheckboxField
                label="Starfield"
                checked={form.worldStars}
                onChange={(event) => setWorld("worldStars", event.target.checked)}
              />
              <CheckboxField
                label="AI guide (ULTRON)"
                checked={form.worldGuideEnabled}
                onChange={(event) => setWorld("worldGuideEnabled", event.target.checked)}
              />
            </div>
          </section>
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-xl text-foreground">Live preview</h2>
            <p className="mt-1 text-sm text-muted">
              Updates as you edit — reflects token values, not saved state.
            </p>
            <div className="mt-5">
              <ThemePreview form={form} />
            </div>
          </section>

          <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-xl text-foreground">World preview</h2>
            <p className="mt-1 text-sm text-muted">
              Live 3D preview of the environment tokens — unsaved changes included.
            </p>
            <div className="mt-5">
              <WorldThemePreview tokens={{ colors: form.colors }} world={formWorld(form)} />
            </div>
          </section>
        </aside>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5 disabled:opacity-50"
        >
          {pending ? "Saving…" : mode === "create" ? "Create theme" : "Save changes"}
        </button>
        {savedAt ? (
          <span className="text-sm text-muted">Saved at {savedAt}</span>
        ) : null}
        <Link
          href="/console/themes"
          className="text-sm text-muted transition-colors hover:text-accent"
        >
          ← Back to themes
        </Link>
      </div>
    </form>
  );
}
