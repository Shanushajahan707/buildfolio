import Link from "next/link";
import type { PublicProjectSummary, PublicTheme } from "@/types/project";
import { WORLD_DESTINATIONS } from "./destinations";
import { resolveWorldPalette } from "./theme";

export function WorldLiteMap({
  theme,
  projects,
  onToggleMap,
}: {
  theme: PublicTheme | null;
  projects: PublicProjectSummary[];
  onToggleMap?: () => void;
}) {
  const palette = resolveWorldPalette(theme?.tokens);
  const accent = palette.particleColor;

  return (
    <div
      className="min-h-[100svh] w-full px-5 py-10 sm:px-8"
      style={{ backgroundColor: palette.skyTop, color: palette.panelColor }}
    >
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em]" style={{ color: accent }}>
              Project Universe
            </p>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl" style={{ color: palette.structureEmissive }}>
              Universe Hub
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6" style={{ color: palette.particleColor }}>
              {onToggleMap
                ? "The flat map of the universe. Every destination is available below."
                : "Your device opted out of the full 3D world (data saver, slow network, or reduced motion). Every destination is still available below."}
            </p>
          </div>
          {onToggleMap ? (
            <button
              type="button"
              onClick={onToggleMap}
              className="rounded-full px-4 py-2 text-sm font-semibold"
              style={{ backgroundColor: accent, color: palette.skyTop }}
            >
              Return to 3D →
            </button>
          ) : null}
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORLD_DESTINATIONS.map((destination) => (
            <div
              key={destination.id}
              className="rounded-2xl border p-5"
              style={{ borderColor: palette.terrainAccent, backgroundColor: palette.panelColor }}
            >
              <h2 className="font-display text-lg" style={{ color: palette.structureEmissive }}>
                {destination.label}
              </h2>
              <p className="mt-1 text-sm leading-6" style={{ color: palette.particleColor }}>
                {destination.description}
              </p>
              {destination.href ? (
                <Link
                  href={destination.href}
                  className="mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold"
                  style={{ backgroundColor: accent, color: palette.skyTop }}
                >
                  Enter destination <span aria-hidden="true">→</span>
                </Link>
              ) : destination.id === "architecture" ? (
                <Link
                  href="/ecosystem"
                  className="mt-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm"
                  style={{ borderColor: palette.terrainAccent, color: palette.structureEmissive }}
                >
                  Browse ecosystem <span aria-hidden="true">→</span>
                </Link>
              ) : destination.id === "community" ? (
                <span className="mt-4 inline-block text-xs" style={{ color: palette.particleColor }}>
                  Community lives on each project page ↓
                </span>
              ) : (
                <span className="mt-4 inline-block text-xs" style={{ color: palette.particleColor }}>
                  You are here
                </span>
              )}
            </div>
          ))}
        </div>

        <section className="mt-12">
          <h2 className="font-display text-2xl" style={{ color: palette.structureEmissive }}>
            Project Archipelago
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {projects.slice(0, 12).map((project) => (
              <li key={project.slug}>
                <Link
                  href={`/projects/${project.slug}`}
                  className="block rounded-xl border px-4 py-3 transition-colors"
                  style={{ borderColor: palette.terrainAccent, backgroundColor: palette.panelColor }}
                >
                  <span className="block text-sm font-medium" style={{ color: palette.structureEmissive }}>
                    {project.title}
                  </span>
                  <span className="mt-0.5 block truncate text-xs" style={{ color: palette.particleColor }}>
                    {project.tagline}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-10 text-xs" style={{ color: palette.particleColor }}>
          <Link href="/" className="underline">← Back to Project Universe</Link>
        </p>
      </div>
    </div>
  );
}
