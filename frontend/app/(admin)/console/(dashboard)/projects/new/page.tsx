import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewProjectLoader } from "@/components/admin/NewProjectLoader";

export const metadata: Metadata = {
  title: "New project",
  robots: { index: false, follow: false },
};

export const instant = false;

export default function NewProjectPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/console" className="text-sm text-muted transition-colors hover:text-accent">
          ← Dashboard
        </Link>
        <h1 className="mt-2 font-display text-3xl text-foreground">New project</h1>
        <p className="mt-1 text-sm text-muted">
          Fill in the details, then publish when the story is ready.
        </p>
      </div>
      <Suspense fallback={<p className="font-mono text-sm text-muted">Loading…</p>}>
        <NewProjectLoader />
      </Suspense>
    </div>
  );
}
