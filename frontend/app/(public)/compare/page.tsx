import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { SectionHeading } from "@/components/public/SectionHeading";
import { CompareExplorer } from "@/components/public/compare/CompareExplorer";
import { pageMetadata } from "@/lib/seo";

const BASE_METADATA = pageMetadata({
  title: "Compare projects",
  description:
    "Compare up to four Project Universe projects side by side — technologies, architecture, development approach, features, and resources.",
  path: "/compare",
});

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ projects?: string }>;
}): Promise<Metadata> {
  const { projects } = await searchParams;
  // Dynamic project combinations are not indexable; the base page is.
  if (projects && projects.trim().length > 0) {
    return {
      ...BASE_METADATA,
      robots: { index: false, follow: true },
    };
  }
  return BASE_METADATA;
}

// The page shell is prerenderable but generateMetadata reads searchParams
// (runtime URL data) to noindex project combinations. This marker opts the
// route into intentional dynamic rendering so metadata can stream at request
// time instead of blocking the route.
const DynamicMarker = async () => {
  await connection();
  return null;
};

export default function ComparePage() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <SectionHeading
        eyebrow="Compare"
        title="Project comparison"
        description="Select two to four projects to compare their technology stacks, architectures, development approaches, features, and resources. The selection lives in the URL, so you can share it."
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
      <Suspense>
        <DynamicMarker />
      </Suspense>
    </section>
  );
}
