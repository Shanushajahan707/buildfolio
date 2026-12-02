import type { Metadata } from "next";
import Link from "next/link";
import { ProjectEditorForm } from "@/components/admin/ProjectEditorForm";

export const metadata: Metadata = {
  title: "New project",
  robots: { index: false, follow: false },
};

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
      <ProjectEditorForm mode="create" />
    </div>
  );
}
