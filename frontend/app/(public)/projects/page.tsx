import type { Metadata } from "next";
import { ProjectExplorer } from "@/components/public/ProjectExplorer";
import { SectionHeading } from "@/components/public/SectionHeading";
import { getPublicProjectsPage } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Projects",
  description: "Browse the Project Universe archive by project, technology, category, and status.",
};

export default async function ProjectsPage() {
  const firstPage = await getPublicProjectsPage();

  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <SectionHeading
        eyebrow="Archive"
        title="All projects"
        description="Search and filter the public project archive. Entries are ordered for discovery rather than strict chronology."
      />
      <div className="mt-12">
        <ProjectExplorer projects={firstPage.items} nextCursor={firstPage.nextCursor} />
      </div>
    </section>
  );
}
