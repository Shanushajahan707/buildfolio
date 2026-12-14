export const THEME_STATUSES = ['draft', 'published', 'archived'] as const;
export type ThemeStatus = (typeof THEME_STATUSES)[number];

export interface ThemeColorTokens {
  background: string;
  surface: string;
  raised: string;
  primary: string;
  accent: string;
  foreground: string;
  muted: string;
  border: string;
}

export interface ThemeTypographyTokens {
  displayFont?: string | undefined;
  bodyFont?: string | undefined;
  monoFont?: string | undefined;
}

export interface ThemeMotionTokens {
  smoothScroll?: boolean | undefined;
}

export interface ThemeWorldSkyTokens {
  top?: string | undefined;
  bottom?: string | undefined;
}

export interface ThemeWorldFogTokens {
  color?: string | undefined;
  density?: number | undefined;
}

export interface ThemeWorldLightingTokens {
  ambient?: string | undefined;
  key?: string | undefined;
  intensity?: number | undefined;
}

export interface ThemeWorldTerrainTokens {
  base?: string | undefined;
  accent?: string | undefined;
  emissive?: string | undefined;
}

export interface ThemeWorldStructureTokens {
  primary?: string | undefined;
  emissive?: string | undefined;
  accent?: string | undefined;
}

export interface ThemeWorldEffectsTokens {
  particles?: boolean | undefined;
  energyStreams?: boolean | undefined;
  stars?: boolean | undefined;
  intensity?: number | undefined;
}

export interface ThemeWorldInterfaceTokens {
  panel?: string | undefined;
  accent?: string | undefined;
}

export interface ThemeWorldGuideTokens {
  core?: string | undefined;
  hologram?: string | undefined;
  enabled?: boolean | undefined;
}

export interface ThemeWorldTokens {
  environment?: string | undefined;
  sky?: ThemeWorldSkyTokens | undefined;
  fog?: ThemeWorldFogTokens | undefined;
  lighting?: ThemeWorldLightingTokens | undefined;
  terrain?: ThemeWorldTerrainTokens | undefined;
  structures?: ThemeWorldStructureTokens | undefined;
  effects?: ThemeWorldEffectsTokens | undefined;
  interface?: ThemeWorldInterfaceTokens | undefined;
  guide?: ThemeWorldGuideTokens | undefined;
}

export interface ThemeTokens {
  colors: ThemeColorTokens;
  typography?: ThemeTypographyTokens | undefined;
  motion?: ThemeMotionTokens | undefined;
  world?: ThemeWorldTokens | undefined;
}

export interface Theme {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: ThemeStatus;
  isDefault: boolean;
  isActive: boolean;
  tokens: ThemeTokens;
  version: number;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
