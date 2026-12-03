import { Suspense } from "react";
import type { Metadata } from "next";
import { ProjectExplorer } from "@/components/public/ProjectExplorer";
import { SectionHeading } from "@/components/public/SectionHeading";
import { getPublicProjectsPage } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Projects",
  description: "Browse the Project Universe archive by project, technology, category, and status.",
};

function ProjectsFallback() {
  return (
    <div className="mt-12">
      <div className="h-96 animate-pulse rounded-3xl bg-surface" aria-hidden="true" />
    </div>
  );
}

async function ProjectsExplorer() {
  const firstPage = await getPublicProjectsPage();
  return (
    <div className="mt-12">
      <ProjectExplorer projects={firstPage.items} nextCursor={firstPage.nextCursor} />
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <SectionHeading
        eyebrow="Archive"
        title="All projects"
        description="Search and filter the public project archive. Entries are ordered for discovery rather than strict chronology."
      />
      <Suspense fallback={<ProjectsFallback />}>
        <ProjectsExplorer />
      </Suspense>
    </section>
  );
}
