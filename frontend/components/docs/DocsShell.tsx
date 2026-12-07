"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { trackPageView } from "@/lib/analytics/client";
import type {
  PublicDocsIndex,
  PublicDocsNavGroup,
  PublicDocsSearchResult,
} from "@/types/documentation";

function docsBase(slug: string): string {
  return `/projects/${slug}/docs`;
}

function SearchBox({ projectSlug }: { projectSlug: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PublicDocsSearchResult[] | null>(null);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const router = useRouter();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trackedRef = useRef(false);

  const runSearch = useCallback(
    async (value: string) => {
      const trimmed = value.trim();
      if (trimmed.length < 2) {
        setResults(null);
        setOpen(false);
        return;
      }
      setSearching(true);
      try {
        const response = await fetch(
          `/api-proxy/public/projects/${encodeURIComponent(projectSlug)}/docs/search?q=${encodeURIComponent(trimmed)}`,
        );
        if (!response.ok) {
          setResults([]);
        } else {
          const data = (await response.json()) as {
            items: PublicDocsSearchResult[];
          };
          setResults(data.items);
        }
        setOpen(true);
        if (!trackedRef.current) {
          trackedRef.current = true;
          trackPageView("docs_search_used", {
            projectSlug,
            metadata: { query: trimmed.slice(0, 120) },
          });
        }
      } catch {
        setResults([]);
        setOpen(true);
      } finally {
        setSearching(false);
      }
    },
    [projectSlug],
  );

  const onChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => void runSearch(value), 300);
  };

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  return (
    <div className="relative">
      <label className="sr-only" htmlFor="docs-search">
        Search documentation
      </label>
      <input
        id="docs-search"
        type="search"
        value={query}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => results && setOpen(true)}
        placeholder="Search docs…"
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent"
      />
      {open && query.trim().length >= 2 ? (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
          {searching ? (
            <p className="px-4 py-3 text-sm text-muted">Searching…</p>
          ) : results && results.length > 0 ? (
            <ul className="max-h-80 overflow-y-auto py-1">
              {results.map((result) => (
                <li key={result.pageSlug}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      trackPageView("docs_search_result_clicked", {
                        projectSlug,
                        metadata: {
                          query: query.trim().slice(0, 120),
                          targetSlug: result.pageSlug,
                        },
                      });
                      router.push(`${docsBase(projectSlug)}/${result.pageSlug}`);
                    }}
                    className="block w-full px-4 py-2.5 text-left transition-colors hover:bg-raised/60"
                  >
                    <span className="block text-sm text-foreground">
                      {result.pageTitle}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {result.groupTitle}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-xs text-muted/80">
                      {result.excerpt}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-3 text-sm text-muted">No matching pages.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

function DocsNav({
  groups,
  activeSlug,
  projectSlug,
  onNavigate,
}: {
  groups: PublicDocsNavGroup[];
  activeSlug: string | null;
  projectSlug: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Documentation pages" className="space-y-6">
      {groups.map((group) => (
        <div key={group.id}>
          <h2 className="px-2 pb-1 font-mono text-xs uppercase tracking-[0.18em] text-muted">
            {group.title}
          </h2>
          {group.description ? (
            <p className="px-2 pb-2 text-xs leading-5 text-muted/70">
              {group.description}
            </p>
          ) : null}
          <ul className="space-y-0.5">
            {group.pages.map((page) => {
              const href = `${docsBase(projectSlug)}/${page.slug}`;
              const active = page.slug === activeSlug;
              return (
                <li key={page.slug}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                      active
                        ? "bg-raised text-accent"
                        : "text-muted hover:bg-raised/50 hover:text-foreground"
                    }`}
                  >
                    {page.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      setProgress(total > 0 ? Math.min(1, doc.scrollTop / total) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className="fixed inset-x-0 top-0 z-50 h-0.5 bg-transparent"
      aria-hidden="true"
    >
      <div
        className="h-full bg-accent transition-[width] duration-150"
        style={{ width: `${Math.round(progress * 100)}%` }}
      />
    </div>
  );
}

export interface DocsTocItem {
  id: string;
  label: string;
}

export function DocsShell({
  index,
  activeSlug,
  children,
  previous,
  next,
  toc,
}: {
  index: PublicDocsIndex;
  activeSlug: string | null;
  children: ReactNode;
  previous?: { slug: string; title: string } | null;
  next?: { slug: string; title: string } | null;
  toc?: DocsTocItem[];
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const trackedPage = useRef<string | null>(null);

  useEffect(() => {
    if (trackedPage.current === pathname) return;
    trackedPage.current = pathname;
    trackPageView(activeSlug ? "docs_page_viewed" : "docs_opened", {
      projectSlug: index.projectSlug,
      metadata: activeSlug
        ? { docsPage: activeSlug.slice(0, 120) }
        : { section: "docs" },
    });
  }, [pathname, activeSlug, index.projectSlug]);

  const firstPage = index.groups[0]?.pages[0] ?? null;

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-28 sm:px-8">
      <ReadingProgress />

      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/projects" className="transition-colors hover:text-accent">
              Projects
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={`/projects/${index.projectSlug}`}
              className="transition-colors hover:text-accent"
            >
              {index.projectTitle}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            {index.title}
          </li>
        </ol>
      </nav>

      <header className="mt-8 max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
          {index.projectTitle}
        </p>
        <h1 className="mt-3 font-display text-4xl leading-[1.08] text-foreground sm:text-5xl">
          {index.title}
        </h1>
        {index.description ? (
          <p className="mt-4 text-lg leading-8 text-muted">{index.description}</p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-xs text-muted">
          {index.version ? <span>v{index.version}</span> : null}
          {index.lastUpdated ? (
            <span>Updated {index.lastUpdated.slice(0, 10)}</span>
          ) : null}
          {index.estimatedReadingTime ? (
            <span>{index.estimatedReadingTime} min read</span>
          ) : null}
        </div>
      </header>

      <div
        className={`mt-10 gap-10 ${
          toc && toc.length > 0
            ? "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_13rem]"
            : "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]"
        }`}
      >
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto rounded-2xl border border-border bg-surface/50 p-4">
            <SearchBox projectSlug={index.projectSlug} />
            <div className="mt-4">
              <DocsNav
                groups={index.groups}
                activeSlug={activeSlug}
                projectSlug={index.projectSlug}
              />
            </div>
          </div>
        </aside>

        <div className="mt-8 min-w-0 lg:mt-0">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-controls="docs-mobile-nav"
              className="rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent"
            >
              {mobileOpen ? "Close contents" : "Contents"}
            </button>
            <div className="flex-1">
              <SearchBox projectSlug={index.projectSlug} />
            </div>
          </div>

          {mobileOpen ? (
            <div
              id="docs-mobile-nav"
              className="mb-8 rounded-2xl border border-border bg-surface/60 p-4 lg:hidden"
            >
              <DocsNav
                groups={index.groups}
                activeSlug={activeSlug}
                projectSlug={index.projectSlug}
                onNavigate={() => setMobileOpen(false)}
              />
            </div>
          ) : null}

          {children}

          {(previous || next) && (
            <nav
              aria-label="Documentation pagination"
              className="mt-16 grid gap-4 border-t border-border pt-8 sm:grid-cols-2"
            >
              {previous ? (
                <Link
                  href={`${docsBase(index.projectSlug)}/${previous.slug}`}
                  className="group rounded-2xl border border-border bg-surface/60 p-5 transition-colors hover:border-accent"
                >
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                    ← Previous
                  </span>
                  <span className="mt-2 block text-base font-medium text-foreground transition-colors group-hover:text-accent">
                    {previous.title}
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link
                  href={`${docsBase(index.projectSlug)}/${next.slug}`}
                  className="group rounded-2xl border border-border bg-surface/60 p-5 text-right transition-colors hover:border-accent sm:col-start-2"
                >
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                    Next →
                  </span>
                  <span className="mt-2 block text-base font-medium text-foreground transition-colors group-hover:text-accent">
                    {next.title}
                  </span>
                </Link>
              ) : null}
            </nav>
          )}

          {activeSlug === null && firstPage ? (
            <p className="mt-10 text-sm text-muted">
              <Link
                href={`${docsBase(index.projectSlug)}/${firstPage.slug}`}
                className="text-accent transition-colors hover:underline"
              >
                Start with “{firstPage.title}” →
              </Link>
            </p>
          ) : null}
        </div>

        {toc && toc.length > 0 ? (
          <aside className="mt-10 hidden xl:block" aria-label="On this page">
            <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto">
              <h2 className="px-2 pb-2 font-mono text-xs uppercase tracking-[0.18em] text-muted">
                On this page
              </h2>
              <ul className="space-y-1 border-l border-border">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="-ml-px block border-l border-transparent py-1 pl-3 text-sm text-muted transition-colors hover:border-accent hover:text-accent"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
