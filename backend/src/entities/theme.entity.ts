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

export interface ThemeTokens {
  colors: ThemeColorTokens;
  typography?: ThemeTypographyTokens | undefined;
  motion?: ThemeMotionTokens | undefined;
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
