import { Suspense } from "react";
import type { Metadata } from "next";
import { WorldExperience } from "@/components/world/WorldExperience";
import { getActiveTheme } from "@/lib/public-api";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Development Nexus — Project Universe",
  description:
    "Explore Project Universe as a living 3D programming civilization — projects, technologies and architecture as destinations in a navigable world.",
  path: "/world",
});

function WorldFallback() {
  return (
    <div className="flex h-[100svh] w-full items-center justify-center bg-background">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted">
        Initializing world…
      </p>
    </div>
  );
}

async function WorldLoader() {
  const theme = await getActiveTheme();
  return <WorldExperience theme={theme} />;
}

export default function WorldPage() {
  return (
    <Suspense fallback={<WorldFallback />}>
      <WorldLoader />
    </Suspense>
  );
}
