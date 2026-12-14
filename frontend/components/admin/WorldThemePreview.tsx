"use client";

import dynamic from "next/dynamic";
import type { AdminThemeTokens, AdminThemeWorld } from "@/types/admin";

const WorldPreviewScene = dynamic(() => import("./world-preview-scene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-xs text-muted">
      Loading 3D preview…
    </div>
  ),
});

export function WorldThemePreview({
  tokens,
  world,
}: {
  tokens: AdminThemeTokens;
  world: AdminThemeWorld;
}) {
  return (
    <div className="h-56 overflow-hidden rounded-xl border border-border bg-background">
      <WorldPreviewScene tokens={tokens} world={world} />
    </div>
  );
}
