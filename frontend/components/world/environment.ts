import type { PublicThemeTokens } from "@/types/project";

/**
 * World atmosphere presets. `auto` means "whatever the admin theme
 * declares" — `tokens.world.environment` may name day/sunset/night and
 * is honoured as the default until the visitor overrides it in the UI.
 * Presets modulate the resolved palette (never replace it) so admin
 * themes stay authoritative for hue.
 */
export type WorldEnvironment = "day" | "sunset" | "night";
export type EnvironmentChoice = WorldEnvironment | "auto";

export function themeEnvironment(
  tokens: PublicThemeTokens | null | undefined,
): WorldEnvironment | null {
  const env = tokens?.world?.environment?.toLowerCase();
  return env === "day" || env === "sunset" || env === "night" ? env : null;
}

export interface EnvironmentParams {
  /** Multiplier on ambient + hemisphere intensity. */
  ambientMul: number;
  /** Multiplier on the directional sun intensity. */
  keyMul: number;
  /** Optional tint lerped into the sun colour. */
  keyTint: string | null;
  /** Optional tint lerped into the ambient colour. */
  ambientTint: string | null;
  /** Multiplier on fog far distance (lower = moodier/hazier). */
  fogFarMul: number;
  /** Colour the sky/background lerps toward. */
  skyTint: string | null;
  /** 0..1 strength of the skyTint lerp. */
  skyMix: number;
}

export const NEUTRAL_ENVIRONMENT: EnvironmentParams = {
  ambientMul: 1,
  keyMul: 1,
  keyTint: null,
  ambientTint: null,
  fogFarMul: 1,
  skyTint: null,
  skyMix: 0,
};

export const ENVIRONMENTS: Record<WorldEnvironment, EnvironmentParams> = {
  day: {
    ambientMul: 1.25,
    keyMul: 1.35,
    keyTint: "#fff3d6",
    ambientTint: null,
    fogFarMul: 1.15,
    skyTint: "#d7e9f8",
    skyMix: 0.22,
  },
  sunset: {
    ambientMul: 0.95,
    keyMul: 1.05,
    keyTint: "#ffab5e",
    ambientTint: "#4a3f5e",
    fogFarMul: 1.0,
    skyTint: "#f0a35c",
    skyMix: 0.24,
  },
  night: {
    ambientMul: 0.5,
    keyMul: 0.45,
    keyTint: "#8fb0ff",
    ambientTint: "#2e3a5c",
    fogFarMul: 0.85,
    skyTint: "#0a1122",
    skyMix: 0.4,
  },
};

export function environmentParams(
  choice: EnvironmentChoice,
): EnvironmentParams {
  return choice === "auto" ? NEUTRAL_ENVIRONMENT : ENVIRONMENTS[choice];
}

export const ENVIRONMENT_CYCLE: EnvironmentChoice[] = [
  "auto",
  "day",
  "sunset",
  "night",
];

export function environmentLabel(choice: EnvironmentChoice): string {
  switch (choice) {
    case "day":
      return "Day";
    case "sunset":
      return "Sunset";
    case "night":
      return "Night";
    default:
      return "Auto";
  }
}
