"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import type {
  ApiEndpoint,
  DocBlock,
  DocumentationGroup,
  DocumentationPage,
  ProjectDocumentation,
} from "@/types/documentation";
import {
  DOC_PAGE_STATUS_OPTIONS,
  DOC_VISIBILITY_OPTIONS,
} from "@/types/documentation";
import {
  getProjectDocumentation,
  updateProjectDocumentation,
} from "@/lib/admin/documentation";
import { getProjectArchitecture } from "@/lib/admin/architecture";
import { ApiError } from "@/lib/admin/client";
import {
  CheckboxField,
  Field,
  IconButton,
  SelectInput,
  TextArea,
  TextInput,
} from "../editor/fields";
import { useToast } from "../toast";
import { DocBlockEditor, emptyDocBlock } from "./DocBlockEditor";
import { ApiDocsEditor } from "./ApiDocsEditor";

function emptyDocumentation(): ProjectDocumentation {
  return {
    enabled: false,
    visibility: "public",
    groups: [],
  };
}

function emptyGroup(): DocumentationGroup {
  return { id: crypto.randomUUID(), title: "", pages: [] };
}

function emptyPage(): DocumentationPage {
  return {
    id: crypto.randomUUID(),
    slug: "",
    title: "",
    status: "draft",
    visibility: "public",
    content: [],
  };
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 120);
}

function PageEditor({
  page,
  pageIndex,
  totalPages,
  endpoints,
  diagrams,
  projectSlug,
  onChange,
  onRemove,
  onMove,
}: {
  page: DocumentationPage;
  pageIndex: number;
  totalPages: number;
  endpoints: ApiEndpoint[];
  diagrams: { slug: string; title: string }[];
  projectSlug: string;
  onChange: (next: DocumentationPage) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  const [open, setOpen] = useState(false);
  const patch = (next: Partial<DocumentationPage>) => onChange({ ...page, ...next });

  return (
    <div className="rounded-xl border border-border bg-background/60">
      <div className="flex items-center justify-between gap-3 p-4">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
              page.status === "published"
                ? "border-emerald-400/40 text-emerald-300"
                : "border-border text-muted"
            }`}
          >
            {page.status}
          </span>
          <span className="truncate font-mono text-xs text-muted">
            /{page.slug || "…"}
          </span>
          <span className="truncate text-sm text-foreground">
            {page.title || "Untitled page"}
          </span>
          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] ${
              page.visibility === "public"
                ? "border-sky-400/40 text-sky-300"
                : "border-border text-muted"
            }`}
          >
            {page.visibility}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          <IconButton label="Move page up" onClick={() => onMove(-1)} disabled={pageIndex === 0}>
            <ChevronUp className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label="Move page down"
            onClick={() => onMove(1)}
            disabled={pageIndex === totalPages - 1}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton label="Remove page" onClick={onRemove} danger>
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      {open ? (
        <div className="space-y-4 border-t border-border/70 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <TextInput
                value={page.title}
                onChange={(event) => patch({ title: event.target.value })}
                placeholder="Page title"
              />
            </Field>
            <Field label="Slug" hint="Used in the URL: /docs/{slug}">
              <TextInput
                value={page.slug}
                onChange={(event) => patch({ slug: slugify(event.target.value) })}
                placeholder="quickstart"
                className="font-mono text-xs"
              />
            </Field>
          </div>
          <Field label="Description">
            <TextInput
              value={page.description ?? ""}
              onChange={(event) => patch({ description: event.target.value })}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Status">
              <SelectInput
                value={page.status}
                onChange={(event) =>
                  patch({ status: event.target.value as DocumentationPage["status"] })
                }
                options={DOC_PAGE_STATUS_OPTIONS}
              />
            </Field>
            <Field label="Visibility">
              <SelectInput
                value={page.visibility}
                onChange={(event) =>
                  patch({
                    visibility: event.target.value as DocumentationPage["visibility"],
                  })
                }
                options={DOC_VISIBILITY_OPTIONS}
              />
            </Field>
          </div>
          <div>
            <h4 className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Content blocks
            </h4>
            <div className="flex flex-col gap-3">
              {page.content.map((block: DocBlock, blockIndex: number) => (
                <DocBlockEditor
                  key={block.id}
                  block={block}
                  index={blockIndex}
                  total={page.content.length}
                  endpoints={endpoints}
                  diagrams={diagrams}
                  projectSlug={projectSlug}
                  onChange={(next) =>
                    patch({
                      content: page.content.map((item, i) =>
                        i === blockIndex ? next : item,
                      ),
                    })
                  }
                  onRemove={() =>
                    patch({ content: page.content.filter((_, i) => i !== blockIndex) })
                  }
                  onMove={(direction) =>
                    patch({ content: moveItem(page.content, blockIndex, direction) })
                  }
                />
              ))}
              <div className="flex flex-wrap gap-2">
                {(["paragraph", "heading", "code", "callout"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() =>
                      patch({ content: [...page.content, emptyDocBlock(type)] })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs capitalize text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    <Plus className="h-3.5 w-3.5" /> {type}
                  </button>
                ))}
                <select
                  value=""
                  onChange={(event) => {
                    if (event.target.value) {
                      patch({
                        content: [
                          ...page.content,
                          emptyDocBlock(event.target.value as DocBlock["type"]),
                        ],
                      });
                    }
                  }}
                  className="rounded-full border border-dashed border-border bg-transparent px-3 py-1.5 text-xs text-muted outline-none"
                  aria-label="Add content block"
                >
                  <option value="">+ More…</option>
                  {(
                    [
                      "image",
                      "gallery",
                      "list",
                      "table",
                      "quote",
                      "link",
                      "divider",
                      "endpoint-reference",
                      "architecture-diagram",
                    ] as const
                  ).map((type) => (
                    <option key={type} value={type}>
                      {type.replace("-", " ")}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ProjectDocsEditor({
  slug,
  projectTitle,
}: {
  slug: string;
  projectTitle: string;
}) {
  const toast = useToast();
  const [docs, setDocs] = useState<ProjectDocumentation | null>(null);
  const [savedDocs, setSavedDocs] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [diagrams, setDiagrams] = useState<{ slug: string; title: string }[]>([]);
  const dirtyRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await getProjectArchitecture(slug);
        if (cancelled || !response.architecture) return;
        setDiagrams(
          response.architecture.diagrams.map((diagram) => ({
            slug: diagram.slug,
            title: diagram.title,
          })),
        );
      } catch {
        // Diagram options are best-effort; docs editing works without them.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await getProjectDocumentation(slug);
        if (cancelled) return;
        const value = response.documentation ?? emptyDocumentation();
        setDocs(value);
        setSavedDocs(JSON.stringify(value));
      } catch (error) {
        if (cancelled) return;
        setLoadError(
          error instanceof ApiError ? error.message : "Failed to load documentation.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const dirty = docs !== null && JSON.stringify(docs) !== savedDocs;

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        event.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  const update = useCallback((next: ProjectDocumentation) => {
    setDocs(next);
  }, []);

  const save = async () => {
    if (!docs || saving) return;
    setSaving(true);
    try {
      const response = await updateProjectDocumentation(slug, docs);
      const value = response.documentation ?? docs;
      setDocs(value);
      setSavedDocs(JSON.stringify(value));
      toast.success("Documentation saved.");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? `Save failed: ${error.message}`
          : "Save failed. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="grid place-items-center py-24">
        <p className="font-mono text-sm text-muted">Loading documentation…</p>
      </div>
    );
  }

  if (loadError || !docs) {
    return (
      <div className="rounded-2xl border border-red-400/40 bg-red-400/5 p-6 text-sm text-red-200">
        {loadError ?? "Documentation could not be loaded."}
      </div>
    );
  }

  const endpoints = docs.api?.enabled ? docs.api.endpoints : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-foreground">
            Documentation — {projectTitle}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {dirty ? "Unsaved changes" : "All changes saved"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/projects/${slug}/docs`}
            target="_blank"
            className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:border-accent hover:text-accent"
          >
            Preview public docs ↗
          </Link>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || !dirty}
            className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-background transition-opacity disabled:opacity-40"
          >
            {saving ? "Saving…" : "Save documentation"}
          </button>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface/60 p-5">
        <CheckboxField
          label="Enable documentation for this project"
          checked={docs.enabled}
          onChange={(event) => update({ ...docs, enabled: event.target.checked })}
        />
        {docs.enabled ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Title">
              <TextInput
                value={docs.title ?? ""}
                onChange={(event) => update({ ...docs, title: event.target.value })}
                placeholder="Documentation"
              />
            </Field>
            <Field label="Version">
              <TextInput
                value={docs.version ?? ""}
                onChange={(event) => update({ ...docs, version: event.target.value })}
                placeholder="1.0.0"
              />
            </Field>
            <Field label="Last updated">
              <TextInput
                value={docs.lastUpdated ?? ""}
                onChange={(event) =>
                  update({ ...docs, lastUpdated: event.target.value || null })
                }
                placeholder="2026-12-06"
              />
            </Field>
            <Field label="Estimated reading time (minutes)">
              <TextInput
                type="number"
                min={0}
                value={String(docs.estimatedReadingTime ?? "")}
                onChange={(event) =>
                  update({
                    ...docs,
                    estimatedReadingTime: event.target.value
                      ? Number(event.target.value)
                      : undefined,
                  })
                }
              />
            </Field>
            <Field label="Visibility">
              <SelectInput
                value={docs.visibility}
                onChange={(event) =>
                  update({
                    ...docs,
                    visibility: event.target.value as ProjectDocumentation["visibility"],
                  })
                }
                options={DOC_VISIBILITY_OPTIONS}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Description">
                <TextInput
                  value={docs.description ?? ""}
                  onChange={(event) => update({ ...docs, description: event.target.value })}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Introduction">
                <TextArea
                  value={docs.introduction ?? ""}
                  onChange={(event) =>
                    update({ ...docs, introduction: event.target.value })
                  }
                  rows={4}
                />
              </Field>
            </div>
          </div>
        ) : null}
      </section>

      {docs.enabled ? (
        <section className="rounded-2xl border border-border bg-surface/60 p-5">
          <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            Pages & groups
          </h2>
          <div className="mt-4 flex flex-col gap-4">
            {docs.groups.map((group, groupIndex) => (
              <div
                key={group.id}
                className="rounded-xl border border-border bg-background/60 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs uppercase tracking-wider text-muted">
                    Group {groupIndex + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <IconButton
                      label="Move group up"
                      onClick={() =>
                        update({ ...docs, groups: moveItem(docs.groups, groupIndex, -1) })
                      }
                      disabled={groupIndex === 0}
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      label="Move group down"
                      onClick={() =>
                        update({ ...docs, groups: moveItem(docs.groups, groupIndex, 1) })
                      }
                      disabled={groupIndex === docs.groups.length - 1}
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      label="Remove group"
                      onClick={() =>
                        update({
                          ...docs,
                          groups: docs.groups.filter((_, i) => i !== groupIndex),
                        })
                      }
                      danger
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Group title">
                    <TextInput
                      value={group.title}
                      onChange={(event) =>
                        update({
                          ...docs,
                          groups: docs.groups.map((item, i) =>
                            i === groupIndex ? { ...item, title: event.target.value } : item,
                          ),
                        })
                      }
                      placeholder="Getting started"
                    />
                  </Field>
                  <Field label="Group description (optional)">
                    <TextInput
                      value={group.description ?? ""}
                      onChange={(event) =>
                        update({
                          ...docs,
                          groups: docs.groups.map((item, i) =>
                            i === groupIndex
                              ? { ...item, description: event.target.value }
                              : item,
                          ),
                        })
                      }
                    />
                  </Field>
                </div>
                <div className="mt-4 flex flex-col gap-3">
                  {group.pages.map((page, pageIndex) => (
                    <PageEditor
                      key={page.id}
                      page={page}
                      pageIndex={pageIndex}
                      totalPages={group.pages.length}
                      endpoints={endpoints}
                      diagrams={diagrams}
                      projectSlug={slug}
                      onChange={(next) =>
                        update({
                          ...docs,
                          groups: docs.groups.map((item, i) =>
                            i === groupIndex
                              ? {
                                  ...item,
                                  pages: item.pages.map((entry, j) =>
                                    j === pageIndex ? next : entry,
                                  ),
                                }
                              : item,
                          ),
                        })
                      }
                      onRemove={() =>
                        update({
                          ...docs,
                          groups: docs.groups.map((item, i) =>
                            i === groupIndex
                              ? {
                                  ...item,
                                  pages: item.pages.filter((_, j) => j !== pageIndex),
                                }
                              : item,
                          ),
                        })
                      }
                      onMove={(direction) =>
                        update({
                          ...docs,
                          groups: docs.groups.map((item, i) =>
                            i === groupIndex
                              ? {
                                  ...item,
                                  pages: moveItem(item.pages, pageIndex, direction),
                                }
                              : item,
                          ),
                        })
                      }
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        ...docs,
                        groups: docs.groups.map((item, i) =>
                          i === groupIndex
                            ? { ...item, pages: [...item.pages, emptyPage()] }
                            : item,
                        ),
                      })
                    }
                    className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add page
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => update({ ...docs, groups: [...docs.groups, emptyGroup()] })}
              className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
            >
              <Plus className="h-3.5 w-3.5" /> Add group
            </button>
          </div>
        </section>
      ) : null}

      {docs.enabled ? (
        <section className="rounded-2xl border border-border bg-surface/60 p-5">
          <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
            API documentation & playground
          </h2>
          <div className="mt-4">
            <ApiDocsEditor
              value={docs.api ?? { enabled: false, globalHeaders: [], environments: [], endpoints: [] }}
              onChange={(api) => update({ ...docs, api })}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
