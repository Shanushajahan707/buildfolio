import type { CalloutTone, ProjectGalleryItem } from "@/types/project";

export type DocPageStatus = "draft" | "published";
export type DocVisibility = "public" | "unlisted" | "private";

export type DocBlockType =
  | "heading"
  | "paragraph"
  | "code"
  | "image"
  | "gallery"
  | "callout"
  | "list"
  | "table"
  | "quote"
  | "link"
  | "divider"
  | "endpoint-reference"
  | "architecture-diagram";

export interface DocTable {
  headers: string[];
  rows: string[][];
}

interface DocBlockBase {
  id: string;
  title?: string;
}

export type DocBlock = DocBlockBase &
  (
    | { type: "heading"; text: string; level?: 2 | 3 | 4 }
    | { type: "paragraph"; text: string }
    | { type: "code"; code: string; language?: string; caption?: string }
    | { type: "image"; image: ProjectGalleryItem }
    | { type: "gallery"; images: ProjectGalleryItem[] }
    | { type: "callout"; text: string; tone?: CalloutTone }
    | { type: "list"; ordered?: boolean; items: string[] }
    | { type: "table"; table: DocTable }
    | { type: "quote"; text: string; author?: string; source?: string }
    | { type: "link"; label: string; url: string; description?: string }
    | { type: "divider" }
    | { type: "endpoint-reference"; endpointId: string }
    | { type: "architecture-diagram"; diagramSlug: string }
  );

export interface DocumentationPage {
  id: string;
  slug: string;
  title: string;
  description?: string;
  order?: number;
  status: DocPageStatus;
  visibility: DocVisibility;
  content: DocBlock[];
}

export interface DocumentationGroup {
  id: string;
  title: string;
  description?: string;
  order?: number;
  pages: DocumentationPage[];
}

export type ApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type ApiParameterType = "string" | "number" | "boolean";
export type ApiParameterLocation = "path" | "query" | "header";
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface ApiEnvironment {
  id: string;
  name: string;
  baseUrl: string;
  description?: string;
  isDefault?: boolean;
}

export interface ApiParameter {
  id: string;
  name: string;
  location: ApiParameterLocation;
  description?: string;
  required?: boolean;
  type?: ApiParameterType;
  example?: string;
}

export interface ApiResponseExample {
  status: number;
  description?: string;
  body?: JsonValue;
}

export interface ApiEndpoint {
  id: string;
  group: string;
  name: string;
  description?: string;
  method: ApiMethod;
  path: string;
  authenticationRequired: boolean;
  deprecated: boolean;
  tags: string[];
  parameters: ApiParameter[];
  requestBodyDescription?: string;
  exampleRequest?: JsonValue;
  exampleResponse?: JsonValue;
  responses: ApiResponseExample[];
  executable: boolean;
}

export interface ApiDocumentation {
  enabled: boolean;
  title?: string;
  description?: string;
  baseUrl?: string;
  authentication?: string;
  securityNotes?: string;
  globalHeaders: { name: string; value: string }[];
  environments: ApiEnvironment[];
  endpoints: ApiEndpoint[];
}

export interface ProjectDocumentation {
  enabled: boolean;
  title?: string;
  description?: string;
  introduction?: string;
  version?: string;
  lastUpdated?: string | null;
  estimatedReadingTime?: number;
  visibility: DocVisibility;
  groups: DocumentationGroup[];
  api?: ApiDocumentation;
}

// ---- Public API DTOs (mirror backend public.dto.ts) ----

export interface PublicDocsNavPage {
  slug: string;
  title: string;
  description: string | null;
  visibility: DocVisibility;
}

export interface PublicDocsNavGroup {
  id: string;
  title: string;
  description: string | null;
  pages: PublicDocsNavPage[];
}

export interface PublicApiParameter {
  id: string;
  name: string;
  location: ApiParameterLocation;
  description: string | null;
  required: boolean;
  type: ApiParameterType | null;
  example: string | null;
}

export interface PublicApiResponse {
  status: number;
  description: string | null;
  body: JsonValue | null;
}

export interface PublicApiEndpoint {
  id: string;
  group: string;
  name: string;
  description: string | null;
  method: ApiMethod;
  path: string;
  authenticationRequired: boolean;
  deprecated: boolean;
  tags: string[];
  parameters: PublicApiParameter[];
  requestBodyDescription: string | null;
  exampleRequest: JsonValue | null;
  exampleResponse: JsonValue | null;
  responses: PublicApiResponse[];
  executable: boolean;
}

export interface PublicApiEnvironment {
  id: string;
  name: string;
  baseUrl: string;
  description: string | null;
  isDefault: boolean;
}

export interface PublicApiDocs {
  enabled: boolean;
  title: string | null;
  description: string | null;
  baseUrl: string | null;
  authentication: string | null;
  securityNotes: string | null;
  globalHeaders: { name: string; value: string }[];
  environments: PublicApiEnvironment[];
  endpoints: PublicApiEndpoint[];
}

export interface PublicDocsIndex {
  projectSlug: string;
  projectTitle: string;
  title: string;
  description: string | null;
  introduction: string | null;
  version: string | null;
  lastUpdated: string | null;
  estimatedReadingTime: number | null;
  visibility: DocVisibility;
  groups: PublicDocsNavGroup[];
  api: PublicApiDocs | null;
}

export interface PublicDocsPage {
  projectSlug: string;
  projectTitle: string;
  groupId: string;
  groupTitle: string;
  slug: string;
  title: string;
  description: string | null;
  status: DocPageStatus;
  visibility: DocVisibility;
  content: DocBlock[];
  previous: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
  docs: {
    title: string;
    version: string | null;
    visibility: DocVisibility;
  };
  api: PublicApiDocs | null;
}

export interface PublicDocsSearchResult {
  pageSlug: string;
  pageTitle: string;
  groupTitle: string;
  excerpt: string;
}

export interface PublicDocsSearchResponse {
  items: PublicDocsSearchResult[];
}

export const DOC_BLOCK_TYPE_OPTIONS: { value: DocBlockType; label: string }[] = [
  { value: "heading", label: "Heading" },
  { value: "paragraph", label: "Paragraph" },
  { value: "code", label: "Code" },
  { value: "image", label: "Image" },
  { value: "gallery", label: "Gallery" },
  { value: "callout", label: "Callout" },
  { value: "list", label: "List" },
  { value: "table", label: "Table" },
  { value: "quote", label: "Quote" },
  { value: "link", label: "Link" },
  { value: "divider", label: "Divider" },
  { value: "endpoint-reference", label: "API endpoint reference" },
  { value: "architecture-diagram", label: "Architecture diagram" },
];

export const DOC_PAGE_STATUS_OPTIONS: DocPageStatus[] = ["draft", "published"];
export const DOC_VISIBILITY_OPTIONS: DocVisibility[] = ["public", "unlisted", "private"];
export const API_METHOD_OPTIONS: ApiMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];
export const API_PARAMETER_TYPE_OPTIONS: ApiParameterType[] = [
  "string",
  "number",
  "boolean",
];
export const API_PARAMETER_LOCATION_OPTIONS: ApiParameterLocation[] = [
  "path",
  "query",
  "header",
];
