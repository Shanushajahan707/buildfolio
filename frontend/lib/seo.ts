import type { Metadata } from "next";
import type { PublicProject, PublicProjectSummary } from "@/types/project";
import type {
  PublicDocsIndex,
  PublicDocsPage,
} from "@/types/documentation";
import type {
  PublicArchitectureDiagramPage,
  PublicArchitectureIndex,
} from "@/types/architecture";
import type { PublicTourDetail } from "@/types/tour";
import type { PublicPlaygroundDetail } from "@/types/playground";
import type { PublicLearningPathDetail } from "@/types/learning-path";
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

/** Metadata for a project documentation index page. */
export function docsIndexMetadata(index: PublicDocsIndex): Metadata {
  const title = `${index.title} — ${index.projectTitle}`;
  const description =
    index.description ??
    `Documentation for ${index.projectTitle} in the Project Universe archive.`;
  const canonical = `${SITE_URL}/projects/${index.projectSlug}/docs`;
  const indexable = index.visibility === "public";
  return {
    title: { absolute: `${title} — ${SITE_NAME}` },
    description,
    alternates: { canonical },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: "article",
    },
    twitter: { card: "summary", title, description },
  };
}

/** Metadata for a single documentation page. */
export function docsPageMetadata(page: PublicDocsPage): Metadata {
  const title = `${page.title} — ${page.docs.title}`;
  const description =
    page.description ??
    `${page.title} in the ${page.docs.title} documentation for ${page.projectTitle}.`;
  const canonical = `${SITE_URL}/projects/${page.projectSlug}/docs/${page.slug}`;
  const indexable = page.visibility === "public" && page.docs.visibility === "public";
  return {
    title: { absolute: `${title} — ${SITE_NAME}` },
    description,
    alternates: { canonical },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: "article",
    },
    twitter: { card: "summary", title, description },
  };
}

/** JSON-LD for documentation pages: WebPage + BreadcrumbList. */
export function docsJsonLd(
  page: Pick<
    PublicDocsPage,
    "projectSlug" | "projectTitle" | "slug" | "title" | "description" | "groupTitle"
  > & { docsTitle: string },
): Record<string, unknown>[] {
  const canonical = `${SITE_URL}/projects/${page.projectSlug}/docs/${page.slug}`;
  const docsCanonical = `${SITE_URL}/projects/${page.projectSlug}/docs`;
  const projectCanonical = `${SITE_URL}/projects/${page.projectSlug}`;
  const description =
    page.description ?? `${page.title} — ${page.docsTitle} for ${page.projectTitle}`;

  return [
    {
      "@type": "WebPage",
      "@id": `${canonical}#webpage`,
      url: canonical,
      name: page.title,
      description,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": projectCanonical },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: "Projects",
          item: `${SITE_URL}/projects`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: page.projectTitle,
          item: projectCanonical,
        },
        {
          "@type": "ListItem",
          position: 4,
          name: page.docsTitle,
          item: docsCanonical,
        },
        {
          "@type": "ListItem",
          position: 5,
          name: page.title,
          item: canonical,
        },
      ],
    },
  ];
}

/** Metadata for a project architecture overview page. */
export function architectureIndexMetadata(
  index: PublicArchitectureIndex,
): Metadata {
  const title = index.overview.title
    ? `${index.overview.title} — ${index.projectTitle}`
    : `Architecture — ${index.projectTitle}`;
  const description =
    index.overview.summary ??
    index.overview.description ??
    `Interactive architecture diagrams for ${index.projectTitle}.`;
  const canonical = `${SITE_URL}/projects/${index.projectSlug}/architecture`;
  const indexable = index.overview.visibility === "public";
  return {
    title: { absolute: `${title} — ${SITE_NAME}` },
    description,
    alternates: { canonical },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: "article",
    },
    twitter: { card: "summary", title, description },
  };
}

/** Metadata for a single architecture diagram page. */
export function architectureDiagramMetadata(
  page: PublicArchitectureDiagramPage,
): Metadata {
  const title = `${page.diagram.title} — ${page.overview.title ?? "Architecture"}`;
  const description =
    page.diagram.description ??
    page.overview.summary ??
    `Architecture diagram "${page.diagram.title}" for ${page.projectTitle}.`;
  const canonical = `${SITE_URL}/projects/${page.projectSlug}/architecture/${page.diagram.slug}`;
  const indexable =
    page.overview.visibility === "public" && page.diagram.visibility === "public";
  return {
    title: { absolute: `${title} — ${SITE_NAME}` },
    description,
    alternates: { canonical },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: "article",
    },
    twitter: { card: "summary", title, description },
  };
}

/** JSON-LD for architecture pages: WebPage + BreadcrumbList. */
export function architectureJsonLd(
  input:
    | {
        kind: "index";
        projectSlug: string;
        projectTitle: string;
        title: string;
        description: string | null;
      }
    | {
        kind: "diagram";
        projectSlug: string;
        projectTitle: string;
        diagramSlug: string;
        diagramTitle: string;
        description: string | null;
        overviewTitle: string | null;
      },
): Record<string, unknown>[] {
  const projectCanonical = `${SITE_URL}/projects/${input.projectSlug}`;
  const architectureCanonical = `${SITE_URL}/projects/${input.projectSlug}/architecture`;
  const canonical =
    input.kind === "diagram"
      ? `${architectureCanonical}/${input.diagramSlug}`
      : architectureCanonical;
  const name = input.kind === "diagram" ? input.diagramTitle : input.title;
  const description =
    input.description ??
    (input.kind === "diagram"
      ? `${input.diagramTitle} architecture diagram for ${input.projectTitle}`
      : `Architecture documentation for ${input.projectTitle}`);

  const crumbs: Record<string, unknown>[] = [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    {
      "@type": "ListItem",
      position: 2,
      name: "Projects",
      item: `${SITE_URL}/projects`,
    },
    {
      "@type": "ListItem",
      position: 3,
      name: input.projectTitle,
      item: projectCanonical,
    },
    {
      "@type": "ListItem",
      position: 4,
      name: "Architecture",
      item: architectureCanonical,
    },
  ];
  if (input.kind === "diagram") {
    crumbs.push({
      "@type": "ListItem",
      position: 5,
      name: input.diagramTitle,
      item: canonical,
    });
  }

  return [
    {
      "@type": "WebPage",
      "@id": `${canonical}#webpage`,
      url: canonical,
      name,
      description,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": projectCanonical },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: crumbs,
    },
  ];
}

/** Metadata for a guided project tour page. */
export function tourMetadata(tour: PublicTourDetail): Metadata {
  const title = `${tour.title} — Guided tour`;
  const description =
    tour.description ??
    tour.subtitle ??
    `A guided ${tour.difficulty} tour of ${tour.projectTitle} with ${tour.stepCount} steps.`;
  const canonical = `${SITE_URL}/projects/${tour.projectSlug}/tours/${tour.slug}`;
  const indexable =
    tour.visibility === "public" && tour.stepCount > 0;
  const image = tour.coverImage?.url ?? null;
  return {
    title: { absolute: `${title} — ${SITE_NAME}` },
    description,
    alternates: { canonical },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: "article",
      images: image ? [{ url: image, alt: tour.title }] : [DEFAULT_OG_IMAGE],
    },
    twitter: { card: "summary", title, description },
  };
}

/** JSON-LD for a tour page: WebPage + BreadcrumbList. */
export function tourJsonLd(tour: PublicTourDetail): Record<string, unknown>[] {
  const projectCanonical = `${SITE_URL}/projects/${tour.projectSlug}`;
  const canonical = `${projectCanonical}/tours/${tour.slug}`;
  const description =
    tour.description ??
    `Guided tour of ${tour.projectTitle} with ${tour.stepCount} steps.`;
  return [
    {
      "@type": "WebPage",
      "@id": `${canonical}#webpage`,
      url: canonical,
      name: tour.title,
      description,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": projectCanonical },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: "Projects",
          item: `${SITE_URL}/projects`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: tour.projectTitle,
          item: projectCanonical,
        },
        {
          "@type": "ListItem",
          position: 4,
          name: "Guided tour",
          item: canonical,
        },
        {
          "@type": "ListItem",
          position: 5,
          name: tour.title,
          item: canonical,
        },
      ],
    },
  ];
}

/** Metadata for a project playground page. */
export function playgroundMetadata(
  playground: PublicPlaygroundDetail,
): Metadata {
  const title = `${playground.title} — Interactive playground`;
  const description =
    playground.description ??
    playground.subtitle ??
    `An interactive ${playground.playgroundType} demo for ${playground.projectTitle} with ${playground.moduleCount} modules.`;
  const canonical = `${SITE_URL}/projects/${playground.projectSlug}/playgrounds/${playground.slug}`;
  const indexable = playground.visibility === "public" && playground.moduleCount > 0;
  const image = playground.coverImage?.url ?? null;
  return {
    title: { absolute: `${title} — ${SITE_NAME}` },
    description,
    alternates: { canonical },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: "article",
      images: image ? [{ url: image, alt: playground.title }] : [DEFAULT_OG_IMAGE],
    },
    twitter: { card: "summary", title, description },
  };
}

/** JSON-LD for a playground page: WebPage + BreadcrumbList. */
export function playgroundJsonLd(
  playground: PublicPlaygroundDetail,
): Record<string, unknown>[] {
  const projectCanonical = `${SITE_URL}/projects/${playground.projectSlug}`;
  const canonical = `${projectCanonical}/playgrounds/${playground.slug}`;
  const description =
    playground.description ??
    `Interactive playground for ${playground.projectTitle} with ${playground.moduleCount} demo modules.`;
  return [
    {
      "@type": "WebPage",
      "@id": `${canonical}#webpage`,
      url: canonical,
      name: playground.title,
      description,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": projectCanonical },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: "Projects",
          item: `${SITE_URL}/projects`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: playground.projectTitle,
          item: projectCanonical,
        },
        {
          "@type": "ListItem",
          position: 4,
          name: "Playgrounds",
          item: `${projectCanonical}/playgrounds`,
        },
        {
          "@type": "ListItem",
          position: 5,
          name: playground.title,
          item: canonical,
        },
      ],
    },
  ];
}

/** Metadata for the learning paths discovery page. */
export function learningPathsIndexMetadata(): Metadata {
  return pageMetadata({
    title: "Learning paths",
    description:
      "Curated learning journeys through Project Universe — structured paths connecting projects, stories, documentation, architecture, guided tours, playgrounds, and knowledge checks.",
    path: "/learning-paths",
  });
}

/** Metadata for a learning path detail page. Unlisted paths are noindex. */
export function learningPathMetadata(
  path: PublicLearningPathDetail,
): Metadata {
  const title = `${path.title} — Learning path`;
  const description =
    path.description ??
    path.subtitle ??
    `A curated ${path.difficulty} learning path with ${path.itemCount} items across ${path.sectionCount} sections.`;
  const canonical = `${SITE_URL}/learning-paths/${path.slug}`;
  const indexable = path.visibility === "public" && path.itemCount > 0;
  const image = path.coverImage?.url ?? null;
  return {
    title: { absolute: `${title} — ${SITE_NAME}` },
    description,
    alternates: { canonical },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: "article",
      images: image ? [{ url: image, alt: path.title }] : [DEFAULT_OG_IMAGE],
    },
    twitter: { card: "summary", title, description },
  };
}

/** JSON-LD for a learning path page: WebPage + BreadcrumbList + Course. */
export function learningPathJsonLd(
  path: PublicLearningPathDetail,
): Record<string, unknown>[] {
  const canonical = `${SITE_URL}/learning-paths/${path.slug}`;
  const description =
    path.description ??
    `Curated learning path: ${path.title} (${path.itemCount} items).`;
  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebPage",
      "@id": `${canonical}#webpage`,
      url: canonical,
      name: path.title,
      description,
      isPartOf: { "@id": `${SITE_URL}/#website` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: "Learning paths",
          item: `${SITE_URL}/learning-paths`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: path.title,
          item: canonical,
        },
      ],
    },
  ];
  if (path.visibility === "public") {
    graph.push({
      "@type": "Course",
      "@id": `${canonical}#course`,
      name: path.title,
      description,
      url: canonical,
      provider: { "@id": `${SITE_URL}/#website` },
      ...(path.coverImage?.url ? { image: path.coverImage.url } : {}),
      ...(path.objectives.length > 0
        ? { teaches: path.objectives.join("; ") }
        : {}),
      ...(path.publishedAt ? { datePublished: path.publishedAt } : {}),
    });
  }
  return graph;
}

export type { PublicProjectSummary };
