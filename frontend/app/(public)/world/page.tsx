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

export default async function WorldPage() {
  const theme = await getActiveTheme();
  return <WorldExperience theme={theme} />;
}
