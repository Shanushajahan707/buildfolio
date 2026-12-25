import type { PublicThemeTokens } from "@/types/project";

export interface WorldPalette {
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  ambient: string;
  key: string;
  lightIntensity: number;
  terrainBase: string;
  terrainAccent: string;
  terrainEmissive: string;
  structurePrimary: string;
  structureEmissive: string;
  linkColor: string;
  particleColor: string;
  particleIntensity: number;
  panelColor: string;
  guideCore: string;
  guideHologram: string;
}

const DEFAULT_TOKENS: PublicThemeTokens = {
  colors: {
    background: "#0b0f0e",
    surface: "#101613",
    raised: "#151d1a",
    primary: "#2dd4bf",
    accent: "#a7f3d0",
    foreground: "#f3efe6",
    muted: "#9fb3ac",
    border: "#2a3a35",
  },
};

export function resolveWorldPalette(
  tokens: PublicThemeTokens | null | undefined,
): WorldPalette {
  const safe = tokens ?? DEFAULT_TOKENS;
  const colors = safe.colors ?? DEFAULT_TOKENS.colors;
  const world = safe.world;

  return {
    skyTop: world?.sky?.top ?? colors.background,
    skyBottom: world?.sky?.bottom ?? colors.surface,
    fogColor: world?.fog?.color ?? colors.background,
    fogDensity: world?.fog?.density ?? 0.4,
    ambient: world?.lighting?.ambient ?? colors.muted,
    key: world?.lighting?.key ?? colors.primary,
    lightIntensity: world?.lighting?.intensity ?? 1.1,
    terrainBase: world?.terrain?.base ?? colors.surface,
    terrainAccent: world?.terrain?.accent ?? colors.primary,
    terrainEmissive: world?.terrain?.emissive ?? colors.accent,
    structurePrimary: world?.structures?.primary ?? colors.raised,
    structureEmissive: world?.structures?.emissive ?? colors.accent,
    linkColor: world?.structures?.accent ?? colors.primary,
    particleColor: world?.effects?.intensity
      ? colors.accent
      : colors.primary,
    particleIntensity: world?.effects?.intensity ?? 1,
    panelColor: world?.interface?.panel ?? colors.surface,
    guideCore: world?.guide?.core ?? colors.primary,
    guideHologram: world?.guide?.hologram ?? colors.accent,
  };
}

export type WorldQuality = "high" | "balanced" | "low";

interface NavigatorWithDeviceMemory extends Navigator {
  deviceMemory?: number;
}

export function detectWorldQuality(): WorldQuality {
  if (typeof window === "undefined") {
    return "balanced";
  }
  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return "low";
  }
  const nav = navigator as NavigatorWithDeviceMemory & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (
    nav.connection?.saveData ||
    nav.connection?.effectiveType === "slow-2g" ||
    nav.connection?.effectiveType === "2g"
  ) {
    return "low";
  }
  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  let quality: WorldQuality;
  if (memory <= 4 || cores <= 4) {
    quality = "low";
  } else if (memory <= 8 || cores <= 6) {
    quality = "balanced";
  } else {
    quality = "high";
  }
  // Touch devices never get the heaviest tier — mobile GPUs vary wildly.
  if (
    quality === "high" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  ) {
    return "balanced";
  }
  return quality;
}

export function qualityDpr(quality: WorldQuality): [number, number] {
  switch (quality) {
    case "high":
      return [1, 2];
    case "balanced":
      return [1, 1.5];
    default:
      return [1, 1];
  }
}

/**
 * Linear fog [near, far] scaled to the actual world footprint. The city
 * spans ~60 units and the camera orbits out to ~110, so `far` must stay
 * well beyond the intro framing distance (~62) — anything shorter renders
 * the whole scene as flat fog color (the "invisible world" bug on mobile,
 * where `low` quality used to cap fog at 46).
 */
export function worldFogRange(quality: WorldQuality): [number, number] {
  switch (quality) {
    case "high":
      return [42, 150];
    case "balanced":
      return [36, 140];
    default:
      return [30, 125];
  }
}

/** Extra ambient/hemisphere fill on `low` devices where point lights are skipped. */
export function worldLightBoost(quality: WorldQuality): number {
  return quality === "low" ? 1.5 : quality === "balanced" ? 1.15 : 1;
}
