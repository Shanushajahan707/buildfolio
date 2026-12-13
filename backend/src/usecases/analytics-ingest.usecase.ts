import { randomUUID } from 'node:crypto';
import type { AnalyticsEventDocument } from '../entities/analytics.entity.js';
import { ANALYTICS_METADATA_KEYS } from '../entities/analytics.entity.js';
import type { ProjectRepository } from '../repositories/project.repository.js';
import type { AnalyticsRepository } from '../repositories/analytics.repository.js';
import type { AnalyticsIngestPayload } from '../validators/index.js';
import {
  isBotUserAgent,
  parseBrowserCategory,
  parseDeviceCategory,
} from '../utils/user-agent.js';

export interface AnalyticsIngestDeps {
  analytics: AnalyticsRepository;
  projects: ProjectRepository;
  retentionDays: number;
}

export interface AnalyticsIngestContext {
  userAgent?: string | undefined;
}

export interface AnalyticsIngestResult {
  accepted: number;
  dropped: number;
}

const PROJECT_SCOPED_TYPES = new Set<AnalyticsEventDocument['eventType']>([
  'project_view',
  'project_details_opened',
  'story_section_viewed',
  'related_project_clicked',
  'project_card_clicked',
  'search_result_selected',
  'compare_add',
  'compare_remove',
  'github_link_clicked',
  'demo_link_clicked',
  'external_link_clicked',
  'contact_link_clicked',
  'cv_download_clicked',
  'feedback_submitted',
  'discussion_started',
  'discussion_reply_submitted',
  'project_appreciated',
  'suggestion_voted',
  'docs_opened',
  'docs_page_viewed',
  'docs_search_used',
  'docs_search_result_clicked',
  'api_endpoint_viewed',
  'api_playground_executed',
  'api_playground_error',
  'docs_code_copied',
  'architecture_opened',
  'architecture_diagram_viewed',
  'architecture_node_selected',
  'architecture_flow_started',
  'architecture_flow_completed',
  'architecture_documentation_clicked',
  'monitoring_status_viewed',
  'monitoring_resource_viewed',
  'monitoring_incident_viewed',
  'playground_list_viewed',
  'playground_viewed',
  'playground_started',
  'playground_module_viewed',
  'playground_module_completed',
  'playground_interaction',
  'playground_reset',
  'playground_exited',
  'playground_api_executed',
  'comparison_project_opened',
]);

const PROJECT_PATH_PATTERN = /^\/projects\/([a-z0-9]+(?:-[a-z0-9]+)*)/;
const ALLOWED_METADATA_KEYS = new Set<string>(ANALYTICS_METADATA_KEYS);
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;

function slugFromPath(pagePath: string): string | null {
  const match = PROJECT_PATH_PATTERN.exec(pagePath);
  return match?.[1] ?? null;
}

function sanitizeMetadata(
  metadata: AnalyticsIngestPayload['events'][number]['metadata'],
): AnalyticsEventDocument['metadata'] {
  if (!metadata) return {};
  const clean: AnalyticsEventDocument['metadata'] = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (!ALLOWED_METADATA_KEYS.has(key)) continue;
    if (typeof value === 'string') {
      const trimmed = value.replace(CONTROL_CHARS, '').trim().slice(0, 200);
      if (!trimmed) continue;
      clean[key as keyof typeof clean] =
        key === 'query' ? trimmed.toLowerCase() : trimmed;
    } else {
      clean[key as keyof typeof clean] = value;
    }
  }
  return clean;
}

function normalizeReferrerDomain(domain: string | undefined): string | null {
  if (!domain) return null;
  const normalized = domain.trim().toLowerCase().replace(/^www\./, '');
  return /^[a-z0-9.-]{1,120}$/.test(normalized) ? normalized : null;
}

export async function ingestAnalyticsEvents(
  deps: AnalyticsIngestDeps,
  payload: AnalyticsIngestPayload,
  context: AnalyticsIngestContext,
): Promise<AnalyticsIngestResult> {
  if (isBotUserAgent(context.userAgent)) {
    return { accepted: 0, dropped: payload.events.length };
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + deps.retentionDays * 24 * 60 * 60 * 1000);
  const sessionId = payload.sessionId ?? `anon-${randomUUID()}`;
  const referrerDomain = normalizeReferrerDomain(payload.referrerDomain);
  const deviceCategory = parseDeviceCategory(context.userAgent);
  const browserCategory = parseBrowserCategory(context.userAgent);

  const slugCandidates = new Set<string>();
  for (const event of payload.events) {
    const slug = event.projectSlug ?? slugFromPath(event.pagePath);
    if (slug) slugCandidates.add(slug);
  }
  const resolved = slugCandidates.size
    ? await deps.projects.findPublishedBySlugs([...slugCandidates])
    : [];
  const projectBySlug = new Map(resolved.map((project) => [project.slug, project]));

  const accepted: AnalyticsIngestPayload['events'] = [];
  let dropped = 0;
  for (const event of payload.events) {
    const slug = event.projectSlug ?? slugFromPath(event.pagePath);
    if (slug && !projectBySlug.has(slug) && PROJECT_SCOPED_TYPES.has(event.eventType)) {
      dropped += 1;
      continue;
    }
    accepted.push(event);
  }
  if (accepted.length === 0) {
    return { accepted: 0, dropped };
  }

  const pageViews = accepted.filter((event) => event.eventType === 'page_view').length;
  const landingPath =
    accepted.find((event) => event.eventType === 'page_view')?.pagePath ??
    accepted[0]?.pagePath ??
    null;

  const newSessions = await deps.analytics.touchSessions([
    {
      sessionId,
      now,
      eventCount: accepted.length,
      pageViews,
      landingPath,
      deviceCategory,
      browserCategory,
      referrerDomain,
      expiresAt,
    },
  ]);
  const sessionIsNew = newSessions.has(sessionId);

  const docs: AnalyticsEventDocument[] = accepted.map((event) => {
    const slug = event.projectSlug ?? slugFromPath(event.pagePath) ?? null;
    const project = slug ? projectBySlug.get(slug) : undefined;
    return {
      eventType: event.eventType,
      projectId: project?.id ?? null,
      projectSlug: project?.slug ?? null,
      pagePath: event.pagePath.slice(0, 300),
      referrerDomain,
      source: referrerDomain ? 'referral' : 'direct',
      deviceCategory,
      browserCategory,
      sessionId,
      sessionIsNew,
      metadata: sanitizeMetadata(event.metadata),
      createdAt: now,
      expiresAt,
    };
  });

  await deps.analytics.insertEvents(docs);
  return { accepted: docs.length, dropped };
}
