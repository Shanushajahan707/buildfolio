import type { Metadata } from "next";
import type { PublicProject, PublicProjectSummary } from "@/types/project";
import { projectCategoryLabel, projectStatusLabel } from "@/lib/project-display";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://shanubuildfolio.vercel.app";
export const SITE_NAME = "Project Universe";

const DEFAULT_OG_IMAGE = {
  url: `${SITE_URL}/og.png`,
  width: 1200,
  height: 630,
};

/** Build Next.js Metadata for a public project detail page. */
export function projectMetadata(project: PublicProject): Metadata {
  const seo = project.seo;
  const title = seo?.title ?? `${project.title} — ${SITE_NAME}`;
  const description =
    seo?.description ??
    project.tagline ??
    project.shortDescription;
  const canonical = seo?.canonicalUrl ?? `${SITE_URL}/projects/${project.slug}`;
  const ogImage = seo?.openGraph.image ?? null;
  const twitterImage = seo?.twitter.image ?? ogImage;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: {
      index: seo?.robotsIndex ?? true,
      follow: seo?.robotsFollow ?? true,
    },
    openGraph: {
      title: seo?.openGraph.title ?? title,
      description: seo?.openGraph.description ?? description,
      url: canonical,
      type: "article",
      siteName: SITE_NAME,
      images: ogImage
        ? [{ url: ogImage, alt: seo?.imageAltText ?? project.title }]
        : [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: seo?.twitter.card ?? (ogImage || twitterImage ? "summary_large_image" : "summary"),
      title: seo?.twitter.title ?? title,
      description: seo?.twitter.description ?? description,
      images: twitterImage ? [twitterImage] : undefined,
    },
  };
}

/** JSON-LD for a project detail page: WebPage + BreadcrumbList + CreativeWork. */
export function projectJsonLd(project: PublicProject): Record<string, unknown>[] {
  if (project.seo?.structuredDataEnabled === false) {
    return [];
  }
  const canonical = project.seo?.canonicalUrl ?? `${SITE_URL}/projects/${project.slug}`;
  const image = project.seo?.openGraph.image ?? null;
  const description =
    project.seo?.description ?? project.tagline ?? project.shortDescription;
  const technologies = project.technologies.map((tech) => tech.name);
  const publishedAt = project.publishedAt || null;

  const webPage: Record<string, unknown> = {
    "@type": "WebPage",
    "@id": `${canonical}#webpage`,
    url: canonical,
    name: project.title,
    description,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${canonical}#project` },
    ...(publishedAt ? { datePublished: publishedAt } : {}),
    ...(publishedAt ? { dateModified: project.updatedAt ?? publishedAt } : {}),
  };

  const breadcrumb: Record<string, unknown> = {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${SITE_URL}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Projects",
        item: `${SITE_URL}/projects`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: project.title,
        item: canonical,
      },
    ],
  };

  const creativeWork: Record<string, unknown> = {
    "@type": "CreativeWork",
    "@id": `${canonical}#project`,
    name: project.title,
    description,
    url: canonical,
    ...(image ? { image } : {}),
    ...(publishedAt ? { datePublished: publishedAt } : {}),
    ...(publishedAt && project.updatedAt ? { dateModified: project.updatedAt } : {}),
    ...(technologies.length > 0 ? { keywords: technologies.join(", ") } : {}),
    genre: projectCategoryLabel(project.category),
    additionalProperty: [
      {
        "@type": "PropertyValue",
        name: "Status",
        value: projectStatusLabel(project.status),
      },
    ],
    isAccessibleForFree: true,
  };

  return [webPage, breadcrumb, creativeWork];
}

/** Site-wide JSON-LD: WebSite + Person, rendered once in the public layout. */
export function siteJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description:
          "A dedicated world for exploring software projects, stories, systems, and experiments.",
      },
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#author`,
        name: "Shanu Shajahan",
        url: "https://github.com/Shanushajahan707",
      },
    ],
  };
}

/** Escape `<` so JSON-LD cannot break out of the script tag (XSS-safe). */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Metadata for technology discovery pages. */
export function technologyMetadata(input: {
  name: string;
  count: number;
  canonical: string;
}): Metadata {
  const title = `${input.name} projects`;
  const description = `Browse ${input.count} ${input.count === 1 ? "project" : "projects"} built with ${input.name} in the Project Universe archive.`;
  const canonical = `${SITE_URL}${input.canonical}`;
  return {
    title: { absolute: `${title} — ${SITE_NAME}` },
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

/** Metadata helper for list/discovery pages with a canonical path. */
export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
}): Metadata {
  const canonical = `${SITE_URL}${input.path}`;
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical },
    robots: input.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      title: input.title,
      description: input.description,
      url: canonical,
      siteName: SITE_NAME,
      type: "website",
    },
    twitter: {
      card: "summary",
      title: input.title,
      description: input.description,
    },
  };
}

export type { PublicProjectSummary };
