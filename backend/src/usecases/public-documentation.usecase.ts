import type {
  PublicApiDocsDto,
  PublicDocsIndexDto,
  PublicDocsPageDto,
  PublicDocsSearchDto,
  PublicDocsSearchResultDto,
} from '../entities/public.dto.js';
import type {
  ApiDocumentation,
  ApiEndpoint,
  DocBlock,
  DocumentationGroup,
  DocumentationPage,
  ProjectDocumentation,
} from '../entities/documentation.entity.js';
import type { Project } from '../entities/project.entity.js';
import type { PublicRepositories } from '../repositories/index.js';
import { AppError } from '../utils/app-error.js';

const MAX_SEARCH_RESULTS = 10;
const EXCERPT_RADIUS = 60;

function sortOrdered<T extends { order?: number | undefined }>(items: T[]): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (a.item.order ?? a.index) - (b.item.order ?? b.index) || a.index - b.index)
    .map(({ item }) => item);
}

function isPagePublic(page: DocumentationPage): boolean {
  return page.status === 'published' && page.visibility !== 'private';
}

function isDocsAccessible(docs: ProjectDocumentation): boolean {
  return docs.enabled && docs.visibility !== 'private';
}

function requireDocs(project: Project | null): { project: Project; docs: ProjectDocumentation } {
  if (!project) {
    throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  }
  const docs = project.documentation;
  if (!docs || !isDocsAccessible(docs)) {
    throw new AppError(404, 'Documentation not found', 'DOCUMENTATION_NOT_FOUND');
  }
  return { project, docs };
}

async function requirePublicProject(
  repos: PublicRepositories,
  slug: string,
): Promise<{ project: Project; docs: ProjectDocumentation }> {
  const project = await repos.projects.findPublishedBySlug(slug);
  return requireDocs(project);
}

function toPublicApi(api: ApiDocumentation | undefined): PublicApiDocsDto | null {
  if (!api || !api.enabled) {
    return null;
  }
  return {
    enabled: true,
    title: api.title ?? null,
    description: api.description ?? null,
    baseUrl: api.baseUrl ?? null,
    authentication: api.authentication ?? null,
    securityNotes: api.securityNotes ?? null,
    globalHeaders: api.globalHeaders,
    environments: api.environments.map((env) => ({
      id: env.id,
      name: env.name,
      baseUrl: env.baseUrl,
      description: env.description ?? null,
      isDefault: env.isDefault === true,
    })),
    endpoints: api.endpoints.map((endpoint: ApiEndpoint) => ({
      id: endpoint.id,
      group: endpoint.group,
      name: endpoint.name,
      description: endpoint.description ?? null,
      method: endpoint.method,
      path: endpoint.path,
      authenticationRequired: endpoint.authenticationRequired,
      deprecated: endpoint.deprecated,
      tags: endpoint.tags,
      parameters: endpoint.parameters.map((param) => ({
        id: param.id,
        name: param.name,
        location: param.location,
        description: param.description ?? null,
        required: param.required === true,
        type: param.type ?? null,
        example: param.example ?? null,
      })),
      requestBodyDescription: endpoint.requestBodyDescription ?? null,
      exampleRequest: endpoint.exampleRequest ?? null,
      exampleResponse: endpoint.exampleResponse ?? null,
      responses: endpoint.responses.map((response) => ({
        status: response.status,
        description: response.description ?? null,
        body: response.body ?? null,
      })),
      executable: endpoint.executable,
    })),
  };
}

function publicGroups(docs: ProjectDocumentation): {
  groups: { group: DocumentationGroup; pages: DocumentationPage[] }[];
  flat: { group: DocumentationGroup; page: DocumentationPage }[];
} {
  const groups = sortOrdered(docs.groups)
    .map((group) => ({
      group,
      pages: sortOrdered(group.pages).filter(isPagePublic),
    }))
    .filter((entry) => entry.pages.length > 0);
  const flat = groups.flatMap(({ group, pages }) =>
    pages.map((page) => ({ group, page })),
  );
  return { groups, flat };
}

export async function getPublicDocsIndex(
  repos: PublicRepositories,
  slug: string,
): Promise<PublicDocsIndexDto> {
  const { project, docs } = await requirePublicProject(repos, slug);
  const { groups } = publicGroups(docs);

  return {
    projectSlug: project.slug,
    projectTitle: project.title,
    title: docs.title ?? 'Documentation',
    description: docs.description ?? null,
    introduction: docs.introduction ?? null,
    version: docs.version ?? null,
    lastUpdated: docs.lastUpdated ?? null,
    estimatedReadingTime: docs.estimatedReadingTime ?? null,
    visibility: docs.visibility,
    groups: groups.map(({ group, pages }) => ({
      id: group.id,
      title: group.title,
      description: group.description ?? null,
      pages: pages.map((page) => ({
        slug: page.slug,
        title: page.title,
        description: page.description ?? null,
        visibility: page.visibility,
      })),
    })),
    api: toPublicApi(docs.api),
  };
}

export async function getPublicDocsPage(
  repos: PublicRepositories,
  slug: string,
  pageSlug: string,
): Promise<PublicDocsPageDto> {
  const { project, docs } = await requirePublicProject(repos, slug);
  const { flat } = publicGroups(docs);
  const index = flat.findIndex((entry) => entry.page.slug === pageSlug);
  if (index === -1) {
    throw new AppError(404, 'Documentation page not found', 'DOC_PAGE_NOT_FOUND');
  }
  const { group, page } = flat[index]!;
  const previous = index > 0 ? flat[index - 1]! : null;
  const next = index < flat.length - 1 ? flat[index + 1]! : null;

  return {
    projectSlug: project.slug,
    projectTitle: project.title,
    groupId: group.id,
    groupTitle: group.title,
    slug: page.slug,
    title: page.title,
    description: page.description ?? null,
    status: page.status,
    visibility: page.visibility,
    content: page.content,
    previous: previous
      ? { slug: previous.page.slug, title: previous.page.title }
      : null,
    next: next ? { slug: next.page.slug, title: next.page.title } : null,
    docs: {
      title: docs.title ?? 'Documentation',
      version: docs.version ?? null,
      visibility: docs.visibility,
    },
    api: toPublicApi(docs.api),
  };
}

function blockText(block: DocBlock): string[] {
  switch (block.type) {
    case 'heading':
    case 'paragraph':
    case 'callout':
    case 'quote':
      return [block.text];
    case 'code':
      return [block.code];
    case 'list':
      return block.items;
    case 'table':
      return [...block.table.headers, ...block.table.rows.flat()];
    case 'link':
      return [block.label, block.description ?? ''];
    default:
      return [];
  }
}

function pageSearchText(page: DocumentationPage): string {
  return [page.title, page.description ?? '', ...page.content.flatMap(blockText)]
    .join('\n')
    .toLowerCase();
}

function excerptAround(text: string, query: string): string {
  const haystack = text.toLowerCase();
  const at = haystack.indexOf(query);
  if (at === -1) {
    return text.slice(0, EXCERPT_RADIUS * 2).trim();
  }
  const start = Math.max(0, at - EXCERPT_RADIUS);
  const end = Math.min(text.length, at + query.length + EXCERPT_RADIUS);
  return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`;
}

export async function searchPublicDocs(
  repos: PublicRepositories,
  slug: string,
  query: string,
): Promise<PublicDocsSearchDto> {
  const { docs } = await requirePublicProject(repos, slug);
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return { items: [] };
  }
  const { flat } = publicGroups(docs);
  const items: PublicDocsSearchResultDto[] = [];
  for (const { group, page } of flat) {
    const text = pageSearchText(page);
    if (!text.includes(needle)) {
      continue;
    }
    items.push({
      pageSlug: page.slug,
      pageTitle: page.title,
      groupTitle: group.title,
      excerpt: excerptAround(text, needle),
    });
    if (items.length >= MAX_SEARCH_RESULTS) {
      break;
    }
  }
  return { items };
}
