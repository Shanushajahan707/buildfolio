import type { PublicTheme, PublicThemeTokens } from "@/types/project";

function sanitizeCssValue(value: string): string {
  return value.replace(/[;{}<>]/g, "").trim();
}

function themeCss(theme: PublicTheme): string {
  const tokens: PublicThemeTokens = theme.tokens;
  const colors = tokens.colors;
  const declarations = [
    `--background:${sanitizeCssValue(colors.background)}`,
    `--surface:${sanitizeCssValue(colors.surface)}`,
    `--raised:${sanitizeCssValue(colors.raised)}`,
    `--primary:${sanitizeCssValue(colors.primary)}`,
    `--accent:${sanitizeCssValue(colors.accent)}`,
    `--text:${sanitizeCssValue(colors.foreground)}`,
    `--muted:${sanitizeCssValue(colors.muted)}`,
    `--border:${sanitizeCssValue(colors.border)}`,
  ];

  const primary = sanitizeCssValue(colors.primary);
  if (/^#[0-9a-fA-F]{6}$/.test(primary)) {
    declarations.push(`--glow:${primary}33`);
  }

  const rules = [`:root{${declarations.join(";")}}`];

  const typography = tokens.typography;
  if (typography?.displayFont) {
    rules.push(
      `.font-display{font-family:${sanitizeCssValue(typography.displayFont)}}`,
    );
  }
  if (typography?.bodyFont) {
    rules.push(`body{font-family:${sanitizeCssValue(typography.bodyFont)}}`);
  }
  if (typography?.monoFont) {
    rules.push(`:root{--font-geist-mono:${sanitizeCssValue(typography.monoFont)}}`);
  }

  if (tokens.motion?.smoothScroll) {
    rules.push("html{scroll-behavior:smooth}");
  }

  return rules.join("\n");
}

export function ThemeStyle({ theme }: { theme: PublicTheme | null }) {
  if (!theme) {
    return null;
  }
  return <style data-theme={theme.slug}>{themeCss(theme)}</style>;
}
