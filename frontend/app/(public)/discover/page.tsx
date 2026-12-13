import type { Metadata } from "next";
import { DiscoveryExperience } from "@/components/discovery/DiscoveryExperience";
import { SectionHeading } from "@/components/public/SectionHeading";
import { getDiscoveryMetadata } from "@/lib/discovery-api";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Discover",
  description:
    "Personalized project discovery — pick your interests and explore recommended projects, learning paths, guided tours, playgrounds and resources.",
  path: "/discover",
});

export default async function DiscoverPage() {
  const metadata = await getDiscoveryMetadata();
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <SectionHeading
        eyebrow="Discovery"
        title="Find your next project"
        description="Tell us what you are into and we will connect you with projects, learning paths, tours, playgrounds and resources that match — or skip ahead to general discovery."
      />
      <div className="mt-12">
        <DiscoveryExperience metadata={metadata} />
      </div>
    </section>
  );
}
