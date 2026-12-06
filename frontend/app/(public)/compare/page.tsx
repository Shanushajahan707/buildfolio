import { Suspense } from "react";
import type { Metadata } from "next";
import { SectionHeading } from "@/components/public/SectionHeading";
import { CompareExplorer } from "@/components/public/compare/CompareExplorer";

export const metadata: Metadata = {
  title: "Compare projects",
  description:
    "Compare up to three Project Universe projects side by side — technologies, status, links, and more.",
  robots: { index: false, follow: false },
};

export default function ComparePage() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <SectionHeading
        eyebrow="Compare"
        title="Project comparison"
        description="Select two or three projects to compare their technology stacks, categories, statuses, and links. The selection lives in the URL, so you can share it."
      />
      <div className="mt-12">
        <Suspense
          fallback={
            <p className="text-sm text-muted" role="status">
              Loading comparison…
            </p>
          }
        >
          <CompareExplorer />
        </Suspense>
      </div>
    </section>
  );
}
