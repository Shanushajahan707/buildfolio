import type { CalloutTone } from './story.entity.js';
import type { ProjectGalleryItem } from './project.entity.js';

export const DOC_PAGE_STATUSES = ['draft', 'published'] as const;
export type DocPageStatus = (typeof DOC_PAGE_STATUSES)[number];

export const DOC_VISIBILITIES = ['public', 'unlisted', 'private'] as const;
export type DocVisibility = (typeof DOC_VISIBILITIES)[number];

export const DOC_BLOCK_TYPES = [
  'heading',
  'paragraph',
  'code',
  'image',
  'gallery',
  'callout',
  'list',
  'table',
  'quote',
  'link',
  'divider',
  'endpoint-reference',
  'architecture-diagram',
] as const;
export type DocBlockType = (typeof DOC_BLOCK_TYPES)[number];

export const API_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type ApiMethod = (typeof API_METHODS)[number];

export const API_EXECUTABLE_METHODS: readonly ApiMethod[] = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
];

export const API_PARAMETER_TYPES = ['string', 'number', 'boolean'] as const;
export type ApiParameterType = (typeof API_PARAMETER_TYPES)[number];

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface DocTable {
  headers: string[];
  rows: string[][];
}

interface DocBlockBase {
  id: string;
  title?: string | undefined;
}

export type DocBlock = DocBlockBase &
  (
    | { type: 'heading'; text: string; level?: 2 | 3 | 4 | undefined }
    | { type: 'paragraph'; text: string }
    | { type: 'code'; code: string; language?: string | undefined; caption?: string | undefined }
    | { type: 'image'; image: ProjectGalleryItem }
    | { type: 'gallery'; images: ProjectGalleryItem[] }
    | { type: 'callout'; text: string; tone?: CalloutTone | undefined }
    | { type: 'list'; ordered?: boolean | undefined; items: string[] }
    | { type: 'table'; table: DocTable }
    | { type: 'quote'; text: string; author?: string | undefined; source?: string | undefined }
    | { type: 'link'; label: string; url: string; description?: string | undefined }
    | { type: 'divider' }
    | { type: 'endpoint-reference'; endpointId: string }
    | { type: 'architecture-diagram'; diagramSlug: string }
  );

export interface DocumentationPage {
  id: string;
  slug: string;
  title: string;
  description?: string | undefined;
  order?: number | undefined;
  status: DocPageStatus;
  visibility: DocVisibility;
  content: DocBlock[];
}

export interface DocumentationGroup {
  id: string;
  title: string;
  description?: string | undefined;
  order?: number | undefined;
  pages: DocumentationPage[];
}

export interface ApiEnvironment {
  id: string;
  name: string;
  baseUrl: string;
  description?: string | undefined;
  isDefault?: boolean | undefined;
}

export interface ApiParameter {
  id: string;
  name: string;
  location: 'path' | 'query' | 'header';
  description?: string | undefined;
  required?: boolean | undefined;
  type?: ApiParameterType | undefined;
  example?: string | undefined;
}

export interface ApiResponseExample {
  status: number;
  description?: string | undefined;
  body?: JsonValue | undefined;
}

export interface ApiEndpoint {
  id: string;
  group: string;
  name: string;
  description?: string | undefined;
  method: ApiMethod;
  path: string;
  authenticationRequired: boolean;
  deprecated: boolean;
  tags: string[];
  parameters: ApiParameter[];
  requestBodyDescription?: string | undefined;
  exampleRequest?: JsonValue | undefined;
  exampleResponse?: JsonValue | undefined;
  responses: ApiResponseExample[];
  executable: boolean;
}

export interface ApiDocumentation {
  enabled: boolean;
  title?: string | undefined;
  description?: string | undefined;
  baseUrl?: string | undefined;
  authentication?: string | undefined;
  securityNotes?: string | undefined;
  globalHeaders: { name: string; value: string }[];
  environments: ApiEnvironment[];
  endpoints: ApiEndpoint[];
}

export interface ProjectDocumentation {
  enabled: boolean;
  title?: string | undefined;
  description?: string | undefined;
  introduction?: string | undefined;
  version?: string | undefined;
  lastUpdated?: string | null | undefined;
  estimatedReadingTime?: number | undefined;
  visibility: DocVisibility;
  groups: DocumentationGroup[];
  api?: ApiDocumentation | undefined;
}
