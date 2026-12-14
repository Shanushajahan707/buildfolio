import type { ObjectId } from 'mongodb';

export const ANALYTICS_EVENT_TYPES = [
  'page_view',
  'project_view',
  'explore_visit',
  'technology_visit',
  'compare_visit',
  'search_submitted',
  'search_result_selected',
  'technology_filter',
  'category_filter',
  'status_filter',
  'sort_changed',
  'pagination',
  'project_card_clicked',
  'project_details_opened',
  'story_section_viewed',
  'related_project_clicked',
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
  'content_reported',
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
  'tour_list_viewed',
  'tour_started',
  'tour_step_viewed',
  'tour_step_completed',
  'tour_completed',
  'tour_abandoned',
  'tour_resource_opened',
  'tour_restarted',
  'playground_list_viewed',
  'playground_viewed',
  'playground_started',
  'playground_module_viewed',
  'playground_module_completed',
  'playground_interaction',
  'playground_reset',
  'playground_exited',
  'playground_api_executed',
  'learning_path_list_viewed',
  'learning_path_viewed',
  'learning_path_started',
  'learning_item_viewed',
  'learning_item_completed',
  'learning_item_skipped',
  'learning_path_completed',
  'learning_path_abandoned',
  'learning_path_restarted',
  'learning_assessment_submitted',
  'discovery_preferences_saved',
  'discovery_preferences_cleared',
  'discovery_section_viewed',
  'recommendation_impression',
  'recommendation_clicked',
  'recommendation_dismissed',
  'related_resource_clicked',
  'comparison_viewed',
  'comparison_shared',
  'comparison_filter_toggled',
  'comparison_project_opened',
  'search_suggestion_selected',
  'search_no_results',
  'filter_changed',
  'ecosystem_viewed',
  'ecosystem_node_selected',
  'ecosystem_relationship_selected',
  'ecosystem_filter_changed',
  'ecosystem_project_opened',
  'ecosystem_technology_selected',
  'web_vital',
] as const;
export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];

export const ANALYTICS_DEVICE_CATEGORIES = [
  'desktop',
  'mobile',
  'tablet',
  'unknown',
] as const;
export type AnalyticsDeviceCategory = (typeof ANALYTICS_DEVICE_CATEGORIES)[number];

export const ANALYTICS_BROWSER_CATEGORIES = [
  'chrome',
  'firefox',
  'safari',
  'edge',
  'opera',
  'other',
  'unknown',
] as const;
export type AnalyticsBrowserCategory = (typeof ANALYTICS_BROWSER_CATEGORIES)[number];

export const ANALYTICS_METADATA_KEYS = [
  'query',
  'technology',
  'category',
  'value',
  'sort',
  'page',
  'direction',
  'resultCount',
  'hasResults',
  'targetSlug',
  'sourceSlug',
  'section',
  'context',
  'linkKind',
  'docsPage',
  'method',
  'httpStatus',
  'environment',
  'diagram',
  'nodeCategory',
  'tour',
  'stepId',
  'stepIndex',
  'stepType',
  'targetType',
  'stepCount',
  'completedSteps',
  'completionPercentage',
  'resourceType',
  'count',
  'playground',
  'playgroundType',
  'moduleId',
  'moduleType',
  'endpointId',
  'outcome',
  'durationMs',
  'moduleCount',
  'learningPath',
  'sectionId',
  'itemId',
  'itemType',
  'itemPosition',
  'itemRequired',
  'score',
  'recommendedResourceType',
  'recommendedResourceSlug',
  'sourceResourceType',
  'sourceResourceSlug',
  'recommendationType',
  'recommendationPosition',
  'recommendationReason',
  'discoverySection',
  'preferenceCount',
  'projectCount',
  'comparisonCount',
  'differenceFilterEnabled',
  'sourceComponent',
  'action',
  'comparisonCategory',
  'filter',
  'relationshipType',
  'metric',
  'rating',
] as const;
export type AnalyticsMetadataKey = (typeof ANALYTICS_METADATA_KEYS)[number];

export type AnalyticsMetadataValue = string | number | boolean;
export type AnalyticsMetadata = Partial<
  Record<AnalyticsMetadataKey, AnalyticsMetadataValue>
>;

export interface AnalyticsEventDocument {
  _id?: ObjectId;
  eventType: AnalyticsEventType;
  projectId: string | null;
  projectSlug: string | null;
  pagePath: string;
  referrerDomain: string | null;
  source: 'direct' | 'referral' | 'internal';
  deviceCategory: AnalyticsDeviceCategory;
  browserCategory: AnalyticsBrowserCategory | null;
  sessionId: string;
  sessionIsNew: boolean;
  metadata: AnalyticsMetadata;
  createdAt: Date;
  expiresAt: Date;
}

export interface AnalyticsSessionDocument {
  sessionId: string;
  firstSeenAt: Date;
  lastSeenAt: Date;
  eventCount: number;
  pageViews: number;
  deviceCategory: AnalyticsDeviceCategory;
  browserCategory: AnalyticsBrowserCategory | null;
  referrerDomain: string | null;
  landingPath: string | null;
  createdAt: Date;
  expiresAt: Date;
}

export interface AnalyticsDailyAggregateDocument {
  key: string;
  date: string;
  eventType: AnalyticsEventType;
  projectSlug: string | null;
  pagePath: string | null;
  totalEvents: number;
  uniqueSessions: number;
  updatedAt: Date;
}
