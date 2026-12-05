"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useState,
  type FormEvent,
} from "react";
import type {
  AdminProject,
  AdminProjectPatch,
  AdminProjectSection,
  AdminProjectWrite,
} from "@/types/admin";
import {
  ADMIN_PROJECT_APPROACHES,
  ADMIN_PROJECT_CATEGORIES,
  ADMIN_PROJECT_COMPLEXITIES,
  ADMIN_PROJECT_PUBLICATIONS,
  ADMIN_PROJECT_STATUSES,
  ADMIN_PROJECT_VISIBILITIES,
} from "@/types/admin";
import type { ProjectLink, ProjectTechnology } from "@/types/project";
import {
  ApiError,
  createProject,
  listThemes,
  updateProject,
} from "@/lib/admin/client";
import { CheckboxField, Field, SelectInput, TextArea, TextInput } from "./editor/fields";
import { useToast } from "./toast";
import {
  LinksEditor,
  SectionsEditor,
  TechnologiesEditor,
} from "./editor/list-editors";

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function cleanSections(sections: AdminProjectSection[]): AdminProjectSection[] {
  return sections.map((section) => {
    const cleaned: AdminProjectSection = {
      id: section.id,
      type: section.type,
    };
    if (section.title?.trim()) cleaned.title = section.title.trim();
    if (section.body?.trim()) cleaned.body = section.body;
    if (section.type === "gallery" && section.images?.length) {
      const images = section.images
        .filter((image) => image.url.trim())
        .map((image) => ({
          url: image.url.trim(),
          alt: image.alt.trim(),
          ...(image.caption?.trim() ? { caption: image.caption.trim() } : {}),
          ...(image.publicId ? { publicId: image.publicId } : {}),
        }));
      if (images.length) cleaned.images = images;
    }
    if (section.type === "links" && section.links?.length) {
      const links = section.links
        .filter((link) => link.url.trim() || link.label.trim())
        .map((link) => ({
          label: link.label.trim() || link.url.trim(),
          url: link.url.trim(),
          kind: link.kind,
        }));
      if (links.length) cleaned.links = links;
    }
    return cleaned;
  });
}

function cleanLinks(links: ProjectLink[]): ProjectLink[] {
  return links
    .filter((link) => link.url.trim())
    .map((link) => ({
      label: link.label.trim() || link.url.trim(),
      url: link.url.trim(),
      kind: link.kind,
    }));
}

function cleanTechnologies(technologies: ProjectTechnology[]): ProjectTechnology[] {
  return technologies
    .filter((tech) => tech.name.trim())
    .map((tech) => ({ name: tech.name.trim(), category: tech.category }));
}

interface FormState {
  slug: string;
  title: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  category: AdminProjectWrite["category"];
  status: AdminProjectWrite["status"];
  visibility: AdminProjectWrite["visibility"];
  publication: AdminProjectWrite["publication"];
  technologies: ProjectTechnology[];
  accentColor: string;
  isFeatured: boolean;
  displayOrder: string;
  approach: string;
  complexity: string;
  publishedAt: string;
  themeSlug: string;
  links: ProjectLink[];
  sections: AdminProjectSection[];
  internalNotes: string;
}

function initialState(project?: AdminProject): FormState {
  return {
    slug: project?.slug ?? "",
    title: project?.title ?? "",
    tagline: project?.tagline ?? "",
    shortDescription: project?.shortDescription ?? "",
    fullDescription: project?.fullDescription ?? "",
    category: project?.category ?? "personal",
    status: project?.status ?? "idea",
    visibility: project?.visibility ?? "private",
    publication: project?.publication ?? "draft",
    technologies: project?.technologies ?? [],
    accentColor: project?.accentColor ?? "#2dd4bf",
    isFeatured: project?.isFeatured ?? false,
    displayOrder: String(project?.displayOrder ?? 0),
    approach: project?.approach ?? "",
    complexity: project?.complexity ?? "",
    publishedAt: toDateTimeLocal(project?.publishedAt ?? null),
    themeSlug: project?.themeSlug ?? "",
    links: project?.links ?? [],
    sections: project?.sections ?? [],
    internalNotes: project?.internalNotes ?? "",
  };
}

function toPayload(form: FormState, includeSlug: boolean): AdminProjectWrite | AdminProjectPatch {
  const base = {
    title: form.title.trim(),
    tagline: form.tagline.trim(),
    shortDescription: form.shortDescription.trim(),
    fullDescription: form.fullDescription.trim(),
    category: form.category,
    status: form.status,
    visibility: form.visibility,
    publication: form.publication,
    technologies: cleanTechnologies(form.technologies),
    accentColor: form.accentColor,
    isFeatured: form.isFeatured,
    displayOrder: Number.parseInt(form.displayOrder, 10) || 0,
    approach: (form.approach || null) as AdminProjectWrite["approach"],
    complexity: (form.complexity || null) as AdminProjectWrite["complexity"],
    publishedAt: form.publishedAt ? new Date(form.publishedAt).toISOString() : null,
    themeSlug: form.themeSlug.trim() || null,
    links: cleanLinks(form.links),
    sections: cleanSections(form.sections),
    internalNotes: form.internalNotes.trim() || null,
  };
  return includeSlug ? { ...base, slug: form.slug.trim() } : base;
}

export interface ProjectEditorFormHandle {
  submit: () => Promise<boolean>;
}

export const ProjectEditorForm = forwardRef<
  ProjectEditorFormHandle,
  {
    mode: "create" | "edit";
    project?: AdminProject;
  }
>(function ProjectEditorForm({ mode, project }, ref) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<FormState>(() => initialState(project));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [themeOptions, setThemeOptions] = useState<string[]>([]);
  const [mediaBusy, setMediaBusy] = useState(false);

  useEffect(() => {
    let active = true;
    listThemes()
      .then((themes) => {
        if (active) {
          setThemeOptions(
            themes.filter((theme) => theme.status === "published").map((theme) => theme.slug),
          );
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setDirty(true);
    setSavedAt(null);
  };

  const performSubmit = useCallback(async (): Promise<boolean> => {
    setError(null);
    setPending(true);
    try {
      if (mode === "create") {
        const created = await createProject(toPayload(form, true) as AdminProjectWrite);
        toast.success("Project created");
        router.push(`/console/projects/${created.slug}`);
        return true;
      }
      if (!project) return false;
      await updateProject(project.slug, toPayload(form, false));
      toast.success("Changes saved");
      setDirty(false);
      setSavedAt(new Date().toLocaleTimeString());
      return true;
    } catch (err) {
      const message =
        err instanceof ApiError
          ? (() => {
              const details = err.details as
                | { issues?: { path: string | (string | number)[]; message: string }[] }
                | undefined;
              const issueText = details?.issues
                ?.slice(0, 3)
                .map(
                  (issue) =>
                    `${Array.isArray(issue.path) ? issue.path.join(".") : issue.path}: ${issue.message}`,
                )
                .join("; ");
              return issueText ? `${err.message} (${issueText})` : err.message;
            })()
          : "Failed to save the project.";
      setError(message);
      toast.error(message);
      return false;
    } finally {
      setPending(false);
    }
  }, [form, mode, project, router, toast]);

  useImperativeHandle(ref, () => ({ submit: performSubmit }), [performSubmit]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void performSubmit();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8">
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-foreground">Basics</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {mode === "create" ? (
            <Field label="Slug" hint="Lowercase letters, numbers, and hyphens. Cannot be changed later.">
              <TextInput
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                value={form.slug}
                onChange={(event) => set("slug", event.target.value)}
                placeholder="my-project"
              />
            </Field>
          ) : (
            <Field label="Slug">
              <TextInput value={project?.slug ?? ""} disabled />
            </Field>
          )}
          <Field label="Title">
            <TextInput required value={form.title} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field label="Tagline">
            <TextInput required value={form.tagline} onChange={(e) => set("tagline", e.target.value)} />
          </Field>
          <Field label="Category">
            <SelectInput
              value={form.category}
              onChange={(e) => set("category", e.target.value as FormState["category"])}
              options={ADMIN_PROJECT_CATEGORIES}
            />
          </Field>
          <Field label="Status">
            <SelectInput
              value={form.status}
              onChange={(e) => set("status", e.target.value as FormState["status"])}
              options={ADMIN_PROJECT_STATUSES}
            />
          </Field>
          <Field label="Visibility">
            <SelectInput
              value={form.visibility}
              onChange={(e) => set("visibility", e.target.value as FormState["visibility"])}
              options={ADMIN_PROJECT_VISIBILITIES}
            />
          </Field>
          <Field label="Publication">
            <SelectInput
              value={form.publication}
              onChange={(e) => set("publication", e.target.value as FormState["publication"])}
              options={ADMIN_PROJECT_PUBLICATIONS}
            />
          </Field>
          <Field label="Accent color">
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={form.accentColor}
                onChange={(e) => set("accentColor", e.target.value)}
                className="h-10 w-14 cursor-pointer rounded-lg border border-border bg-background"
                aria-label="Accent color picker"
              />
              <TextInput
                value={form.accentColor}
                onChange={(e) => set("accentColor", e.target.value)}
                pattern="#[0-9a-fA-F]{6}"
                className="w-28 font-mono"
                aria-label="Accent color hex"
              />
            </div>
          </Field>
          <Field label="Display order">
            <TextInput
              type="number"
              min={0}
              value={form.displayOrder}
              onChange={(e) => set("displayOrder", e.target.value)}
            />
          </Field>
          <Field label="Development approach" hint="Optional — used by discovery filters.">
            <SelectInput
              value={form.approach}
              onChange={(e) => set("approach", e.target.value)}
              options={["", ...ADMIN_PROJECT_APPROACHES]}
            />
          </Field>
          <Field label="Complexity" hint="Optional — used by discovery filters.">
            <SelectInput
              value={form.complexity}
              onChange={(e) => set("complexity", e.target.value)}
              options={["", ...ADMIN_PROJECT_COMPLEXITIES]}
            />
          </Field>
          <Field label="Published at">
            <TextInput
              type="datetime-local"
              value={form.publishedAt}
              onChange={(e) => set("publishedAt", e.target.value)}
            />
          </Field>
          <Field
            label="Theme"
            hint="Published themes only. Empty uses the active/default theme."
          >
            <SelectInput
              value={form.themeSlug}
              onChange={(e) => set("themeSlug", e.target.value)}
              options={[
                "",
                ...themeOptions,
                ...(form.themeSlug && !themeOptions.includes(form.themeSlug)
                  ? [form.themeSlug]
                  : []),
              ]}
            />
          </Field>
          <div className="flex items-end pb-1">
            <CheckboxField
              label="Featured project"
              checked={form.isFeatured}
              onChange={(e) => set("isFeatured", e.target.checked)}
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-foreground">Descriptions</h2>
        <div className="mt-5 grid gap-4">
          <Field label="Short description">
            <TextArea
              required
              rows={3}
              value={form.shortDescription}
              onChange={(e) => set("shortDescription", e.target.value)}
            />
          </Field>
          <Field label="Full description">
            <TextArea
              required
              rows={8}
              value={form.fullDescription}
              onChange={(e) => set("fullDescription", e.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-foreground">Technologies</h2>
        <div className="mt-5">
          <TechnologiesEditor
            value={form.technologies}
            onChange={(technologies) => set("technologies", technologies)}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-foreground">Links</h2>
        <div className="mt-5">
          <LinksEditor value={form.links} onChange={(links) => set("links", links)} />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-foreground">Story sections</h2>
        <p className="mt-1 text-sm text-muted">
          Structured blocks rendered on the public project page.
        </p>
        <div className="mt-5">
          <SectionsEditor
            value={form.sections}
            onChange={(sections) => set("sections", sections)}
            projectSlug={form.slug.trim() || undefined}
            onMediaBusyChange={setMediaBusy}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-foreground">Internal notes</h2>
        <p className="mt-1 text-sm text-muted">Never shown publicly.</p>
        <div className="mt-5">
          <TextArea
            rows={4}
            value={form.internalNotes}
            onChange={(e) => set("internalNotes", e.target.value)}
          />
        </div>
      </section>

      {error ? (
        <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending || mediaBusy}
          className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-background transition-opacity disabled:opacity-50"
        >
          {pending
            ? "Saving…"
            : mediaBusy
              ? "Uploading media…"
              : mode === "create"
                ? "Create project"
                : "Save changes"}
        </button>
        {savedAt ? <span className="text-sm text-accent">Saved at {savedAt}</span> : null}
        <Link
          href="/console"
          className="text-sm text-muted transition-colors hover:text-accent"
        >
          Back to dashboard
        </Link>
      </div>
    </form>
  );
});
