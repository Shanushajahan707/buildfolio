import type { Db, Document, Filter } from 'mongodb';
import type { AnalyticsEventDocument } from '../entities/analytics.entity.js';
import type {
  AnalyticsCoverage,
  AnalyticsDailyAggregateRow,
  AnalyticsDailyPoint,
  AnalyticsEventListQuery,
  AnalyticsEventListResult,
  AnalyticsGroupField,
  AnalyticsGroupPairQuery,
  AnalyticsGroupPairRow,
  AnalyticsGroupQuery,
  AnalyticsGroupRow,
  AnalyticsProjectStatRow,
  AnalyticsRangeQuery,
  AnalyticsRepository,
  AnalyticsSessionStats,
  AnalyticsSessionTouch,
  LearningPathSessionEvent,
  TourDiscoveryRow,
  TourResourceRow,
  TourSessionEvent,
  TourSessionRow,
  TourTimelineRow,
} from '../repositories/analytics.repository.js';

const EVENTS = 'analytics_events';
const SESSIONS = 'analytics_sessions';
const DAILY = 'analytics_daily';

const GROUP_FIELD_PATHS: Record<AnalyticsGroupField, string> = {
  eventType: '$eventType',
  pagePath: '$pagePath',
  referrerDomain: '$referrerDomain',
  source: '$source',
  deviceCategory: '$deviceCategory',
  browserCategory: '$browserCategory',
  projectSlug: '$projectSlug',
  'metadata.query': '$metadata.query',
  'metadata.technology': '$metadata.technology',
  'metadata.category': '$metadata.category',
  'metadata.value': '$metadata.value',
  'metadata.context': '$metadata.context',
  'metadata.linkKind': '$metadata.linkKind',
  'metadata.targetSlug': '$metadata.targetSlug',
  'metadata.sourceSlug': '$metadata.sourceSlug',
  'metadata.section': '$metadata.section',
  'metadata.learningPath': '$metadata.learningPath',
  'metadata.sectionId': '$metadata.sectionId',
  'metadata.itemId': '$metadata.itemId',
  'metadata.itemType': '$metadata.itemType',
  'metadata.outcome': '$metadata.outcome',
  'metadata.recommendedResourceType': '$metadata.recommendedResourceType',
  'metadata.recommendedResourceSlug': '$metadata.recommendedResourceSlug',
  'metadata.sourceResourceType': '$metadata.sourceResourceType',
  'metadata.sourceResourceSlug': '$metadata.sourceResourceSlug',
  'metadata.recommendationType': '$metadata.recommendationType',
  'metadata.discoverySection': '$metadata.discoverySection',
  'metadata.recommendationReason': '$metadata.recommendationReason',
};

const PROJECT_INTERACTION_TYPES = [
  'project_card_clicked',
  'project_details_opened',
  'story_section_viewed',
  'related_project_clicked',
  'compare_add',
  'compare_remove',
  'search_result_selected',
] as const;

const TOUR_PATH_REGEX = '^/projects/[^/?#]+/tours/[^/?#]+';
const LEARNING_PATH_REGEX = '^/learning-paths/([^/?#]+)';
const LEARNING_PATH_PLAYER_EVENT_TYPES = [
  'learning_path_viewed',
  'learning_path_started',
  'learning_item_viewed',
  'learning_item_completed',
  'learning_item_skipped',
  'learning_path_completed',
  'learning_path_abandoned',
  'learning_path_restarted',
  'learning_assessment_submitted',
] as const;
const TOUR_PLAYER_EVENT_TYPES = [
  'tour_started',
  'tour_step_viewed',
  'tour_step_completed',
  'tour_completed',
  'tour_abandoned',
  'tour_resource_opened',
  'tour_restarted',
] as const;

function rangeFilter(range: AnalyticsRangeQuery): Filter<Document> {
  return { createdAt: { $gte: range.from, $lt: range.to } };
}

function eventTypeFilter(types?: AnalyticsEventDocument['eventType'][]): Filter<Document> {
  return types && types.length > 0 ? { eventType: { $in: types } } : {};
}

function mergeMatch(...filters: Filter<Document>[]): Filter<Document> {
  const defined = filters.filter((filter) => Object.keys(filter).length > 0);
  if (defined.length === 0) return {};
  if (defined.length === 1) return defined[0] as Filter<Document>;
  return { $and: defined };
}

function dateKeyUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function createAnalyticsRepository(db: Db): AnalyticsRepository {
  const events = () => db.collection<AnalyticsEventDocument>(EVENTS);
  const sessions = () => db.collection<Document>(SESSIONS);
  const daily = () => db.collection<Document>(DAILY);

  async function latestAggregate(): Promise<string | null> {
    const doc = await daily().findOne({}, { sort: { date: -1 }, projection: { date: 1 } });
    return (doc?.date as string | undefined) ?? null;
  }

  return {
    async insertEvents(docs: AnalyticsEventDocument[]): Promise<void> {
      if (docs.length === 0) return;
      await events().insertMany(docs, { ordered: false });
    },

    async touchSessions(touches: AnalyticsSessionTouch[]): Promise<Set<string>> {
      if (touches.length === 0) return new Set();
      const ids = [...new Set(touches.map((touch) => touch.sessionId))];
      const existing = await sessions()
        .find({ sessionId: { $in: ids } }, { projection: { sessionId: 1 } })
        .toArray();
      const existingIds = new Set(existing.map((doc) => doc.sessionId as string));

      const bySession = new Map<string, AnalyticsSessionTouch>();
      for (const touch of touches) {
        const current = bySession.get(touch.sessionId);
        if (!current) {
          bySession.set(touch.sessionId, { ...touch });
        } else {
          current.eventCount += touch.eventCount;
          current.pageViews += touch.pageViews;
          if (touch.landingPath && !current.landingPath) {
            current.landingPath = touch.landingPath;
          }
          current.now = touch.now > current.now ? touch.now : current.now;
        }
      }

      const ops = [...bySession.values()].map((touch) => ({
        updateOne: {
          filter: { sessionId: touch.sessionId },
          update: {
            $set: {
              lastSeenAt: touch.now,
              deviceCategory: touch.deviceCategory,
              browserCategory: touch.browserCategory,
              referrerDomain: touch.referrerDomain,
              expiresAt: touch.expiresAt,
            },
            $setOnInsert: {
              sessionId: touch.sessionId,
              firstSeenAt: touch.now,
              createdAt: touch.now,
              landingPath: touch.landingPath,
            },
            $inc: { eventCount: touch.eventCount, pageViews: touch.pageViews },
          },
          upsert: true,
        },
      }));
      await sessions().bulkWrite(ops, { ordered: false });

      return new Set(ids.filter((id) => !existingIds.has(id)));
    },

    async countEvents(range: AnalyticsRangeQuery): Promise<number> {
      return events().countDocuments(rangeFilter(range));
    },

    async dailySeries(range: AnalyticsRangeQuery): Promise<AnalyticsDailyPoint[]> {
      const rows = await events()
        .aggregate<{
          _id: string;
          totalEvents: number;
          pageViews: number;
          projectViews: number;
          sessions: string[];
        }>([
          { $match: rangeFilter(range) },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              totalEvents: { $sum: 1 },
              pageViews: {
                $sum: { $cond: [{ $eq: ['$eventType', 'page_view'] }, 1, 0] },
              },
              projectViews: {
                $sum: { $cond: [{ $eq: ['$eventType', 'project_view'] }, 1, 0] },
              },
              sessions: { $addToSet: '$sessionId' },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray();
      return rows.map((row) => ({
        date: row._id,
        totalEvents: row.totalEvents,
        uniqueSessions: row.sessions.length,
        pageViews: row.pageViews,
        projectViews: row.projectViews,
      }));
    },

    async countByEventType(range) {
      const rows = await events()
        .aggregate<{
          _id: AnalyticsEventDocument['eventType'];
          totalEvents: number;
          sessions: string[];
        }>([
          { $match: rangeFilter(range) },
          {
            $group: {
              _id: '$eventType',
              totalEvents: { $sum: 1 },
              sessions: { $addToSet: '$sessionId' },
            },
          },
          { $sort: { totalEvents: -1 } },
        ])
        .toArray();
      return rows.map((row) => ({
        eventType: row._id,
        totalEvents: row.totalEvents,
        uniqueSessions: row.sessions.length,
      }));
    },

    async groupBy(query: AnalyticsGroupQuery): Promise<AnalyticsGroupRow[]> {
      const fieldPath = GROUP_FIELD_PATHS[query.field];
      const rows = await events()
        .aggregate<{
          _id: unknown;
          totalEvents: number;
          sessions: string[];
        }>([
          {
            $match: mergeMatch(
              rangeFilter(query),
              eventTypeFilter(query.eventTypes),
              (query.match ?? {}) as Filter<Document>,
            ),
          },
          {
            $group: {
              _id: fieldPath,
              totalEvents: { $sum: 1 },
              sessions: { $addToSet: '$sessionId' },
            },
          },
          { $sort: { totalEvents: -1, _id: 1 } },
          ...(query.limit ? [{ $limit: query.limit }] : []),
        ])
        .toArray();
      return rows.map((row) => ({
        key: row._id === null || row._id === undefined ? null : String(row._id),
        totalEvents: row.totalEvents,
        uniqueSessions: row.sessions.length,
      }));
    },

    async groupByPair(query: AnalyticsGroupPairQuery): Promise<AnalyticsGroupPairRow[]> {
      const pathA = GROUP_FIELD_PATHS[query.fieldA];
      const pathB = GROUP_FIELD_PATHS[query.fieldB];
      const rows = await events()
        .aggregate<{
          _id: { a: unknown; b: unknown };
          totalEvents: number;
          sessions: string[];
        }>([
          { $match: mergeMatch(rangeFilter(query), eventTypeFilter(query.eventTypes)) },
          {
            $group: {
              _id: { a: pathA, b: pathB },
              totalEvents: { $sum: 1 },
              sessions: { $addToSet: '$sessionId' },
            },
          },
          { $sort: { totalEvents: -1 } },
          ...(query.limit ? [{ $limit: query.limit }] : []),
        ])
        .toArray();
      return rows.map((row) => ({
        a: row._id.a === null || row._id.a === undefined ? null : String(row._id.a),
        b: row._id.b === null || row._id.b === undefined ? null : String(row._id.b),
        totalEvents: row.totalEvents,
        uniqueSessions: row.sessions.length,
      }));
    },

    async projectStats(range: AnalyticsRangeQuery): Promise<AnalyticsProjectStatRow[]> {
      const countIf = (eventType: string) => ({
        $sum: { $cond: [{ $eq: ['$eventType', eventType] }, 1, 0] },
      });
      const rows = await events()
        .aggregate<{
          _id: string;
          views: number;
          interactions: number;
          githubClicks: number;
          demoClicks: number;
          externalClicks: number;
          compareAdds: number;
          compareRemoves: number;
          relatedClicks: number;
          storyViews: number;
          cardClicks: number;
          searchSelections: number;
          sessions: string[];
        }>([
          {
            $match: mergeMatch(rangeFilter(range), {
              projectSlug: { $nin: [null, ''] },
            }),
          },
          {
            $group: {
              _id: '$projectSlug',
              views: countIf('project_view'),
              interactions: {
                $sum: {
                  $cond: [
                    { $in: ['$eventType', [...PROJECT_INTERACTION_TYPES]] },
                    1,
                    0,
                  ],
                },
              },
              githubClicks: countIf('github_link_clicked'),
              demoClicks: countIf('demo_link_clicked'),
              externalClicks: {
                $sum: {
                  $cond: [
                    { $in: ['$eventType', ['external_link_clicked', 'contact_link_clicked', 'cv_download_clicked']] },
                    1,
                    0,
                  ],
                },
              },
              compareAdds: countIf('compare_add'),
              compareRemoves: countIf('compare_remove'),
              relatedClicks: countIf('related_project_clicked'),
              storyViews: countIf('story_section_viewed'),
              cardClicks: countIf('project_card_clicked'),
              searchSelections: countIf('search_result_selected'),
              sessions: { $addToSet: '$sessionId' },
            },
          },
          { $sort: { views: -1, interactions: -1 } },
        ])
        .toArray();
      return rows.map((row) => ({
        projectSlug: row._id,
        views: row.views,
        uniqueSessions: row.sessions.length,
        interactions: row.interactions,
        githubClicks: row.githubClicks,
        demoClicks: row.demoClicks,
        externalClicks: row.externalClicks,
        compareAdds: row.compareAdds,
        compareRemoves: row.compareRemoves,
        relatedClicks: row.relatedClicks,
        storyViews: row.storyViews,
        cardClicks: row.cardClicks,
        searchSelections: row.searchSelections,
      }));
    },

    async sessionStats(range: AnalyticsRangeQuery): Promise<AnalyticsSessionStats> {
      const [row] = await sessions()
        .aggregate<{
          total: number;
          newSessions: number;
          avgDurationMs: number | null;
          avgPageViews: number | null;
        }>([
          { $match: { lastSeenAt: { $gte: range.from, $lt: range.to } } },
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              newSessions: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $gte: ['$firstSeenAt', range.from] },
                        { $lt: ['$firstSeenAt', range.to] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              avgDurationMs: {
                $avg: {
                  $cond: [
                    { $gt: ['$eventCount', 1] },
                    { $subtract: ['$lastSeenAt', '$firstSeenAt'] },
                    null,
                  ],
                },
              },
              avgPageViews: { $avg: '$pageViews' },
            },
          },
        ])
        .toArray();
      return (
        row ?? { total: 0, newSessions: 0, avgDurationMs: null, avgPageViews: null }
      );
    },

    async sessionGroupBy(range, field, limit = 25) {
      const fieldPath = `$${field}`;
      const rows = await sessions()
        .aggregate<{ _id: unknown; sessions: number; pageViews: number }>([
          { $match: { lastSeenAt: { $gte: range.from, $lt: range.to } } },
          {
            $group: {
              _id: fieldPath,
              sessions: { $sum: 1 },
              pageViews: { $sum: '$pageViews' },
            },
          },
          { $sort: { sessions: -1, pageViews: -1 } },
          { $limit: limit },
        ])
        .toArray();
      return rows.map((row) => ({
        key: row._id === null || row._id === undefined ? null : String(row._id),
        sessions: row.sessions,
        pageViews: row.pageViews,
      }));
    },

    async listEvents(query: AnalyticsEventListQuery): Promise<AnalyticsEventListResult> {
      const match = mergeMatch(
        rangeFilter(query),
        query.eventType ? { eventType: query.eventType } : {},
        query.projectSlug ? { projectSlug: query.projectSlug } : {},
      );
      const [items, total] = await Promise.all([
        events()
          .find(match)
          .sort({ createdAt: -1 })
          .skip((query.page - 1) * query.limit)
          .limit(query.limit)
          .toArray(),
        events().countDocuments(match),
      ]);
      return { items, total, page: query.page, limit: query.limit };
    },

    async listEventsForExport(
      range: AnalyticsRangeQuery,
      eventType?: AnalyticsEventDocument['eventType'],
      limit = 50000,
    ): Promise<AnalyticsEventDocument[]> {
      return events()
        .find(mergeMatch(rangeFilter(range), eventType ? { eventType } : {}))
        .sort({ createdAt: 1 })
        .limit(limit)
        .toArray();
    },

    async listDailyAggregates(range: AnalyticsRangeQuery): Promise<AnalyticsDailyAggregateRow[]> {
      const from = dateKeyUTC(range.from);
      const to = dateKeyUTC(new Date(range.to.getTime() - 1));
      const rows = await daily()
        .find({ date: { $gte: from, $lte: to } })
        .sort({ date: 1, eventType: 1 })
        .toArray();
      return rows.map((row) => ({
        date: row.date as string,
        eventType: row.eventType as AnalyticsEventDocument['eventType'],
        projectSlug: (row.projectSlug as string | null) ?? null,
        pagePath: (row.pagePath as string | null) ?? null,
        totalEvents: row.totalEvents as number,
        uniqueSessions: row.uniqueSessions as number,
      }));
    },

    async latestAggregateDate(): Promise<string | null> {
      return latestAggregate();
    },

    async aggregateDays(dates: string[]): Promise<{ date: string; upserted: number }[]> {
      const results: { date: string; upserted: number }[] = [];
      for (const date of dates) {
        const dayStart = new Date(`${date}T00:00:00.000Z`);
        const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
        const rows = await events()
          .aggregate<{
            _id: { eventType: string; projectSlug: string | null; pagePath: string | null };
            totalEvents: number;
            sessions: string[];
          }>([
            { $match: { createdAt: { $gte: dayStart, $lt: dayEnd } } },
            {
              $group: {
                _id: {
                  eventType: '$eventType',
                  projectSlug: { $ifNull: ['$projectSlug', null] },
                  pagePath: '$pagePath',
                },
                totalEvents: { $sum: 1 },
                sessions: { $addToSet: '$sessionId' },
              },
            },
          ])
          .toArray();

        const ops = rows.map((row) => {
          const key = `${date}|${row._id.eventType}|${row._id.projectSlug ?? ''}|${row._id.pagePath ?? ''}`;
          return {
            updateOne: {
              filter: { key },
              update: {
                $set: {
                  date,
                  eventType: row._id.eventType,
                  projectSlug: row._id.projectSlug,
                  pagePath: row._id.pagePath,
                  totalEvents: row.totalEvents,
                  uniqueSessions: row.sessions.length,
                  updatedAt: new Date(),
                },
              },
              upsert: true,
            },
          };
        });
        if (ops.length > 0) {
          await daily().bulkWrite(ops, { ordered: false });
        }
        results.push({ date, upserted: ops.length });
      }
      return results;
    },

    async purgeEventsBefore(cutoff: Date): Promise<number> {
      const result = await events().deleteMany({ createdAt: { $lt: cutoff } });
      return result.deletedCount;
    },

    async coverage(): Promise<AnalyticsCoverage> {
      const [earliest, totalEvents, latestAggregateDate] = await Promise.all([
        events().findOne({}, { sort: { createdAt: 1 }, projection: { createdAt: 1 } }),
        events().estimatedDocumentCount(),
        latestAggregate(),
      ]);
      return {
        earliestEventAt: (earliest?.createdAt as Date | undefined) ?? null,
        latestAggregateDate,
        totalEvents,
      };
    },

    async tourDiscovery(range: AnalyticsRangeQuery): Promise<TourDiscoveryRow[]> {
      const rows = await events()
        .aggregate<{
          _id: { projectSlug: string; tourSlug: string };
          views: number;
          sessions: string[];
        }>([
          {
            $match: {
              createdAt: { $gte: range.from, $lt: range.to },
              eventType: 'page_view',
              pagePath: { $regex: TOUR_PATH_REGEX },
            },
          },
          {
            $project: {
              sessionId: 1,
              captures: {
                $regexFind: {
                  input: '$pagePath',
                  regex: '^/projects/([^/?#]+)/tours/([^/?#]+)',
                },
              },
            },
          },
          { $match: { 'captures.captures': { $ne: null } } },
          {
            $group: {
              _id: {
                projectSlug: { $arrayElemAt: ['$captures.captures', 0] },
                tourSlug: { $arrayElemAt: ['$captures.captures', 1] },
              },
              views: { $sum: 1 },
              sessions: { $addToSet: '$sessionId' },
            },
          },
          { $sort: { views: -1 } },
        ])
        .toArray();
      return rows.map((row) => ({
        projectSlug: String(row._id.projectSlug),
        tourSlug: String(row._id.tourSlug),
        views: row.views,
        uniqueSessions: row.sessions.length,
      }));
    },

    async tourSessionEvents(
      range: AnalyticsRangeQuery,
      scope,
    ): Promise<TourSessionRow[]> {
      const match = mergeMatch(
        rangeFilter(range),
        { eventType: { $in: [...TOUR_PLAYER_EVENT_TYPES] } },
        scope?.projectSlug ? { projectSlug: scope.projectSlug } : {},
        scope?.tourSlug ? { 'metadata.tour': scope.tourSlug } : {},
      );
      const rows = await events()
        .aggregate<{
          _id: { projectSlug: string | null; tourSlug: string | null; sessionId: string };
          events: Array<{
            type: AnalyticsEventDocument['eventType'];
            stepId: string | null;
            stepIndex: number | null;
            completionPercentage: number | null;
            at: Date;
          }>;
        }>([
          { $match: match },
          {
            $group: {
              _id: {
                projectSlug: '$projectSlug',
                tourSlug: '$metadata.tour',
                sessionId: '$sessionId',
              },
              events: {
                $push: {
                  type: '$eventType',
                  stepId: { $ifNull: ['$metadata.stepId', null] },
                  stepIndex: { $ifNull: ['$metadata.stepIndex', null] },
                  completionPercentage: {
                    $ifNull: ['$metadata.completionPercentage', null],
                  },
                  at: '$createdAt',
                },
              },
            },
          },
        ])
        .toArray();
      return rows.map((row) => ({
        projectSlug: row._id.projectSlug ?? null,
        tourSlug: row._id.tourSlug ?? null,
        sessionId: row._id.sessionId,
        events: row.events.map(
          (event): TourSessionEvent => ({
            type: event.type,
            stepId: event.stepId ?? null,
            stepIndex:
              typeof event.stepIndex === 'number' ? event.stepIndex : null,
            completionPercentage:
              typeof event.completionPercentage === 'number'
                ? event.completionPercentage
                : null,
            at: event.at instanceof Date ? event.at : new Date(event.at),
          }),
        ),
      }));
    },

    async tourResourceEngagement(
      range: AnalyticsRangeQuery,
      scope,
    ): Promise<TourResourceRow[]> {
      const match = mergeMatch(
        rangeFilter(range),
        { eventType: 'tour_resource_opened' },
        { projectSlug: { $nin: [null, ''] }, 'metadata.tour': { $nin: [null, ''] } },
        scope?.projectSlug ? { projectSlug: scope.projectSlug } : {},
        scope?.tourSlug ? { 'metadata.tour': scope.tourSlug } : {},
      );
      const rows = await events()
        .aggregate<{
          _id: { projectSlug: string; tourSlug: string; resourceType: string | null };
          totalEvents: number;
          sessions: string[];
        }>([
          { $match: match },
          {
            $group: {
              _id: {
                projectSlug: '$projectSlug',
                tourSlug: '$metadata.tour',
                resourceType: {
                  $ifNull: ['$metadata.resourceType', '$metadata.targetType'],
                },
              },
              totalEvents: { $sum: 1 },
              sessions: { $addToSet: '$sessionId' },
            },
          },
          { $sort: { totalEvents: -1 } },
        ])
        .toArray();
      return rows.map((row) => ({
        projectSlug: row._id.projectSlug ?? null,
        tourSlug: row._id.tourSlug ?? null,
        resourceType: row._id.resourceType ?? null,
        totalEvents: row.totalEvents,
        uniqueSessions: row.sessions.length,
      }));
    },

    async tourTimeline(range: AnalyticsRangeQuery): Promise<TourTimelineRow[]> {
      const rows = await events()
        .aggregate<{
          _id: string;
          tourPageViews: number;
          starts: number;
          completions: number;
          abandons: number;
          stepViews: number;
          resourceOpens: number;
        }>([
          {
            $match: mergeMatch(rangeFilter(range), {
              $or: [
                {
                  eventType: 'page_view',
                  pagePath: { $regex: TOUR_PATH_REGEX },
                },
                { eventType: { $in: [...TOUR_PLAYER_EVENT_TYPES] } },
              ],
            }),
          },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              tourPageViews: {
                $sum: { $cond: [{ $eq: ['$eventType', 'page_view'] }, 1, 0] },
              },
              starts: {
                $sum: { $cond: [{ $eq: ['$eventType', 'tour_started'] }, 1, 0] },
              },
              completions: {
                $sum: { $cond: [{ $eq: ['$eventType', 'tour_completed'] }, 1, 0] },
              },
              abandons: {
                $sum: { $cond: [{ $eq: ['$eventType', 'tour_abandoned'] }, 1, 0] },
              },
              stepViews: {
                $sum: {
                  $cond: [{ $eq: ['$eventType', 'tour_step_viewed'] }, 1, 0],
                },
              },
              resourceOpens: {
                $sum: {
                  $cond: [
                    { $eq: ['$eventType', 'tour_resource_opened'] },
                    1,
                    0,
                  ],
                },
              },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray();
      return rows.map((row) => ({
        date: row._id,
        tourPageViews: row.tourPageViews,
        starts: row.starts,
        completions: row.completions,
        abandons: row.abandons,
        stepViews: row.stepViews,
        resourceOpens: row.resourceOpens,
      }));
    },

    async learningPathDiscovery(range) {
      const rows = await events()
        .aggregate<{
          _id: string;
          views: number;
          sessions: string[];
        }>([
          {
            $match: {
              createdAt: { $gte: range.from, $lt: range.to },
              eventType: 'page_view',
              pagePath: { $regex: LEARNING_PATH_REGEX },
            },
          },
          {
            $project: {
              sessionId: 1,
              captures: {
                $regexFind: {
                  input: '$pagePath',
                  regex: LEARNING_PATH_REGEX,
                },
              },
            },
          },
          { $match: { 'captures.captures': { $ne: null } } },
          {
            $group: {
              _id: { $arrayElemAt: ['$captures.captures', 0] },
              views: { $sum: 1 },
              sessions: { $addToSet: '$sessionId' },
            },
          },
          { $sort: { views: -1 } },
        ])
        .toArray();
      return rows.map((row) => ({
        pathSlug: String(row._id),
        views: row.views,
        uniqueSessions: row.sessions.length,
      }));
    },

    async learningPathSessionEvents(range, scope) {
      const match = mergeMatch(
        rangeFilter(range),
        { eventType: { $in: [...LEARNING_PATH_PLAYER_EVENT_TYPES] } },
        { 'metadata.learningPath': { $nin: [null, ''] } },
        scope?.pathSlug ? { 'metadata.learningPath': scope.pathSlug } : {},
      );
      const rows = await events()
        .aggregate<{
          _id: { pathSlug: string | null; sessionId: string };
          events: Array<{
            type: AnalyticsEventDocument['eventType'];
            sectionId: unknown;
            itemId: unknown;
            itemType: unknown;
            itemPosition: unknown;
            completionPercentage: unknown;
            score: unknown;
            outcome: unknown;
            at: Date;
          }>;
        }>([
          { $match: match },
          {
            $group: {
              _id: {
                pathSlug: '$metadata.learningPath',
                sessionId: '$sessionId',
              },
              events: {
                $push: {
                  type: '$eventType',
                  sectionId: { $ifNull: ['$metadata.sectionId', null] },
                  itemId: { $ifNull: ['$metadata.itemId', null] },
                  itemType: { $ifNull: ['$metadata.itemType', null] },
                  itemPosition: { $ifNull: ['$metadata.itemPosition', null] },
                  completionPercentage: {
                    $ifNull: ['$metadata.completionPercentage', null],
                  },
                  score: { $ifNull: ['$metadata.score', null] },
                  outcome: { $ifNull: ['$metadata.outcome', null] },
                  at: '$createdAt',
                },
              },
            },
          },
        ])
        .toArray();
      const str = (value: unknown): string | null =>
        typeof value === 'string' && value ? value : null;
      const num = (value: unknown): number | null =>
        typeof value === 'number' && Number.isFinite(value) ? value : null;
      return rows.map((row) => ({
        pathSlug: row._id.pathSlug ?? null,
        sessionId: row._id.sessionId,
        events: row.events.map(
          (event): LearningPathSessionEvent => ({
            type: event.type,
            sectionId: str(event.sectionId),
            itemId: str(event.itemId),
            itemType: str(event.itemType),
            itemPosition: num(event.itemPosition),
            completionPercentage: num(event.completionPercentage),
            score: num(event.score),
            outcome: str(event.outcome),
            at: event.at instanceof Date ? event.at : new Date(event.at),
          }),
        ),
      }));
    },
  };
}
