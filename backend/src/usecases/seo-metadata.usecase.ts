import type { Project, ProjectGalleryItem } from '../entities/project.entity.js';
import type { ProjectSeo, ResolvedProjectSeo } from '../entities/seo.entity.js';
import type { StoryBlock } from '../entities/story.entity.js';
import {
  absolutizeSitePath,
  getPublicSiteUrl,
  SITE_NAME,
} from '../config/site.js';

const DESCRIPTION_TARGET = 160;

function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) {
    return clean;
  }
  const slice = clean.slice(0, max);
  const boundary = slice.lastIndexOf(' ');
  return `${(boundary > max * 0.6 ? slice.slice(0, boundary) : slice).trimEnd()}…`;
}

function* galleryImages(project: Project): Generator<ProjectGalleryItem> {
  for (const section of project.sections) {
    for (const image of section.images ?? []) {
      yield image;
    }
  }
  const story = project.story;
  if (!story) return;
  for (const milestone of story.timeline ?? []) {
    for (const image of milestone.images ?? []) {
      yield image;
    }
  }
  for (const diagram of story.architecture?.diagrams ?? []) {
    yield diagram;
  }
  for (const version of story.versions ?? []) {
    for (const image of version.media ?? []) {
      yield image;
    }
  }
  for (const block of story.blocks ?? []) {
    switch (block.type) {
      case 'image':
        yield block.image;
        break;
      case 'gallery':
        yield* block.images;
        break;
      case 'feature':
        if (block.media) yield block.media;
        break;
      default:
        break;
    }
  }
}

function* storyBlocks(project: Project): Generator<StoryBlock> {
  for (const block of project.story?.blocks ?? []) {
    yield block;
  }
}

/** First usable image URL on the project, or null when the project has none. */
export function findProjectImage(project: Project): ProjectGalleryItem | null {
  for (const image of galleryImages(project)) {
    if (image.url.trim()) {
      return image;
    }
  }
  return null;
}

export function projectHasMeaningfulStory(project: Project): boolean {
  const story = project.story;
  if (!story) return false;
  if ((story.timeline ?? []).length > 0) return true;
  if ((story.metrics ?? []).length > 0) return true;
  if ((story.versions ?? []).length > 0) return true;
  if ((story.blocks ?? []).length > 0) return true;
  if (story.architecture && Object.keys(story.architecture).length > 0) return true;
  if (story.journey && Object.values(story.journey).some((v) => v?.trim())) {
    return true;
  }
  return false;
}

export function projectHeadingCount(project: Project): number {
  let count = 0;
  for (const section of project.sections) {
    if (section.title?.trim() || section.type === 'rich-text') {
      count += 1;
    }
  }
  for (const block of storyBlocks(project)) {
    if (block.type === 'heading') count += 1;
  }
  return count;
}

export function resolveProjectSeo(
  project: Project,
  siteUrl: string = getPublicSiteUrl(),
): ResolvedProjectSeo {
  const seo: ProjectSeo = project.seo ?? {};
  const site = siteUrl.replace(/\/+$/, '');

  const title = seo.metaTitle?.trim() || `${project.title} — ${SITE_NAME}`;
  const description =
    seo.metaDescription?.trim() ||
    truncate(project.tagline || project.shortDescription || project.fullDescription, DESCRIPTION_TARGET);

  const canonicalPath = `/projects/${project.slug}`;
  const canonicalUrl = seo.canonicalUrl?.trim()
    ? absolutizeSitePath(seo.canonicalUrl.trim(), site)
    : `${site}${canonicalPath}`;

  const toAbsolute = (url: string): string =>
    url.startsWith('http://') || url.startsWith('https://')
      ? url
      : absolutizeSitePath(url, site);

  const primaryImage = findProjectImage(project);
  const ogImage = seo.ogImage?.trim()
    ? toAbsolute(seo.ogImage.trim())
    : primaryImage?.url
      ? toAbsolute(primaryImage.url)
      : null;
  const twitterImage = seo.twitterImage?.trim()
    ? toAbsolute(seo.twitterImage.trim())
    : ogImage;

  const ogTitle = seo.ogTitle?.trim() || title;
  const ogDescription = seo.ogDescription?.trim() || description;
  const twitterTitle = seo.twitterTitle?.trim() || ogTitle;
  const twitterDescription = seo.twitterDescription?.trim() || ogDescription;

  const keywords = [
    ...(seo.focusKeywords ?? []),
    ...(seo.secondaryKeywords ?? []),
  ]
    .map((keyword) => keyword.trim())
    .filter((keyword) => keyword.length > 0);

  return {
    title,
    description,
    canonicalUrl,
    robotsIndex: seo.robotsIndex !== false,
    robotsFollow: seo.robotsFollow !== false,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      image: ogImage,
      url: canonicalUrl,
      type: 'article',
      siteName: SITE_NAME,
    },
    twitter: {
      card: ogImage || twitterImage ? 'summary_large_image' : 'summary',
      title: twitterTitle,
      description: twitterDescription,
      image: twitterImage,
    },
    keywords,
    imageAltText:
      seo.imageAltText?.trim() ||
      primaryImage?.alt?.trim() ||
      null,
    structuredDataEnabled: seo.structuredDataEnabled !== false,
  };
}
