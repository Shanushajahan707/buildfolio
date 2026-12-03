"use client";

import { ThemeEditorForm } from "@/components/admin/ThemeEditorForm";

export default function NewThemePage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl text-foreground">New theme</h1>
        <p className="mt-1 text-sm text-muted">
          Themes start as drafts — publish, then activate or set as default.
        </p>
      </div>
      <ThemeEditorForm mode="create" />
    </div>
  );
}
