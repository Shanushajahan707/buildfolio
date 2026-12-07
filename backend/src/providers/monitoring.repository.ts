import { randomUUID } from 'node:crypto';
import type { Collection, Db, Document, Filter } from 'mongodb';
import type {
  IncidentPatch,
  MonitoringConfigPatch,
  MonitoringListQuery,
  MonitoringRepository,
  MonitoredResourcePatch,
  ResourceRuntimePatch,
} from '../repositories/monitoring.repository.js';
import type {
  MonitoringCheckResult,
  MonitoringConfigWrite,
  MonitoringIncident,
  MonitoringIncidentWrite,
  MonitoringIncidentUpdate,
  MonitoredResourceWrite,
} from '../entities/monitoring.entity.js';
import {
  toMonitoringCheck,
  toMonitoringConfig,
  toMonitoringDailyAggregate,
  toMonitoringIncident,
  toMonitoringNotification,
  toMonitoredResource,
} from './monitoring.mapper.js';

function configs(db: Db): Collection<Document> {
  return db.collection('monitoring_configs');
}
function resources(db: Db): Collection<Document> {
  return db.collection('monitoring_resources');
}
function checks(db: Db): Collection<Document> {
  return db.collection('monitoring_checks');
}
function incidents(db: Db): Collection<Document> {
  return db.collection('monitoring_incidents');
}
function notifications(db: Db): Collection<Document> {
  return db.collection('monitoring_notifications');
}
function daily(db: Db): Collection<Document> {
  return db.collection('monitoring_daily');
}

export function createMonitoringRepository(db: Db): MonitoringRepository {
  return {
    // ----- configs -----
    async getConfig(projectId) {
      const doc = await configs(db).findOne({ projectId });
      return doc ? toMonitoringConfig(doc) : null;
    },

    async getConfigBySlug(projectSlug) {
      const doc = await configs(db).findOne({ projectSlug });
      return doc ? toMonitoringConfig(doc) : null;
    },

    async upsertConfig(projectId, projectSlug, write: MonitoringConfigWrite) {
      const now = new Date();
      const existing = await configs(db).findOne({ projectId });
      const doc = {
        projectId,
        projectSlug,
        enabled: write.enabled,
        visibility: write.visibility,
        monitoringIntervalMinutes: write.monitoringIntervalMinutes,
        alertThreshold: write.alertThreshold,
        retentionDays: write.retentionDays,
        latencyThresholdMs: write.latencyThresholdMs,
        lastConfiguredAt: now,
        createdAt: (existing?.createdAt as Date | undefined) ?? now,
        updatedAt: now,
      };
      await configs(db).updateOne({ projectId }, { $set: doc }, { upsert: true });
      return toMonitoringConfig(doc);
    },

    async patchConfig(projectId, patch: MonitoringConfigPatch) {
      const update: Document = { $set: { ...patch, updatedAt: new Date() } };
      if (patch.enabled !== undefined || Object.keys(patch).length > 0) {
        update.$set.lastConfiguredAt = new Date();
      }
      const result = await configs(db).findOneAndUpdate(
        { projectId },
        update,
        { returnDocument: 'after' },
      );
      return result ? toMonitoringConfig(result) : null;
    },

    async listEnabledConfigs() {
      const docs = await configs(db).find({ enabled: true }).toArray();
      return docs.map(toMonitoringConfig);
    },

    // ----- resources -----
    async listResourcesForProject(projectId) {
      const docs = await resources(db)
        .find({ projectId })
        .sort({ order: 1, createdAt: 1 })
        .toArray();
      return docs.map(toMonitoredResource);
    },

    async findResource(resourceId) {
      const doc = await resources(db).findOne({ id: resourceId });
      return doc ? toMonitoredResource(doc) : null;
    },

    async createResource(projectId, projectSlug, write: MonitoredResourceWrite) {
      const now = new Date();
      const doc = {
        id: randomUUID(),
        projectId,
        projectSlug,
        ...write,
        status: 'unknown',
        consecutiveFailures: 0,
        lastCheckedAt: null,
        lastStatusCode: null,
        lastResponseTimeMs: null,
        nextCheckAt: null,
        createdAt: now,
        updatedAt: now,
      };
      await resources(db).insertOne(doc);
      return toMonitoredResource(doc);
    },

    async updateResource(resourceId, patch: MonitoredResourcePatch) {
      const result = await resources(db).findOneAndUpdate(
        { id: resourceId },
        { $set: { ...patch, updatedAt: new Date() } },
        { returnDocument: 'after' },
      );
      return result ? toMonitoredResource(result) : null;
    },

    async deleteResource(resourceId) {
      const result = await resources(db).deleteOne({ id: resourceId });
      return result.deletedCount > 0;
    },

    async listResourcesDue(now, limit) {
      const docs = await resources(db)
        .find({
          enabled: true,
          $or: [{ nextCheckAt: { $lte: now } }, { nextCheckAt: null }],
        })
        .sort({ nextCheckAt: 1 })
        .limit(limit)
        .toArray();
      return docs.map(toMonitoredResource);
    },

    async listResourcesByIds(resourceIds) {
      if (resourceIds.length === 0) return [];
      const docs = await resources(db)
        .find({ id: { $in: resourceIds } })
        .toArray();
      return docs.map(toMonitoredResource);
    },

    async updateResourceRuntime(resourceId, patch: ResourceRuntimePatch) {
      await resources(db).updateOne(
        { id: resourceId },
        { $set: { ...patch, updatedAt: new Date() } },
      );
    },

    async countResources(filter = {}) {
      return resources(db).countDocuments(filter);
    },

    async listAllResources(limit = 500) {
      const docs = await resources(db)
        .find({})
        .sort({ projectSlug: 1, order: 1 })
        .limit(limit)
        .toArray();
      return docs.map(toMonitoredResource);
    },

    // ----- checks -----
    async insertCheck(check: MonitoringCheckResult) {
      await checks(db).insertOne({ ...check });
    },

    async listChecksForResource(resourceId, since, until, limit = 500) {
      const range: Filter<Document> = { $gte: since };
      if (until) range.$lte = until;
      const docs = await checks(db)
        .find({ resourceId, checkedAt: range })
        .sort({ checkedAt: -1 })
        .limit(limit)
        .toArray();
      return docs.map(toMonitoringCheck);
    },

    async listChecksForResources(resourceIds, since, until, limitPerResource = 2000) {
      if (resourceIds.length === 0) return [];
      const range: Filter<Document> = { $gte: since };
      if (until) range.$lte = until;
      const docs = await checks(db)
        .find({ resourceId: { $in: resourceIds }, checkedAt: range })
        .sort({ checkedAt: 1 })
        .limit(resourceIds.length * limitPerResource)
        .toArray();
      return docs.map(toMonitoringCheck);
    },

    async listRecentChecks(limit) {
      const docs = await checks(db)
        .find({})
        .sort({ checkedAt: -1 })
        .limit(limit)
        .toArray();
      return docs.map(toMonitoringCheck);
    },

    // ----- incidents -----
    async createIncident(
      write: MonitoringIncidentWrite,
      options: { isAutomatic: boolean; createdBy: string },
    ) {
      const now = new Date();
      const doc = {
        id: randomUUID(),
        ...write,
        status: 'investigating',
        startedAt: now,
        detectedAt: now,
        resolvedAt: null,
        createdBy: options.createdBy,
        isAutomatic: options.isAutomatic,
        updates: [],
        createdAt: now,
        updatedAt: now,
      };
      await incidents(db).insertOne(doc);
      return toMonitoringIncident(doc);
    },

    async findIncident(incidentId) {
      const doc = await incidents(db).findOne({ id: incidentId });
      return doc ? toMonitoringIncident(doc) : null;
    },

    async findOpenAutomaticIncident(resourceId) {
      const doc = await incidents(db).findOne({
        resourceId,
        isAutomatic: true,
        status: { $ne: 'resolved' },
      });
      return doc ? toMonitoringIncident(doc) : null;
    },

    async listIncidents(query: MonitoringListQuery) {
      const filter: Filter<Document> = {};
      if (query.projectId) filter.projectId = query.projectId;
      if (query.resourceId) filter.resourceId = query.resourceId;
      if (query.resourceIds && query.resourceIds.length > 0) {
        filter.resourceId = { $in: query.resourceIds };
      }
      if (query.since) filter.startedAt = { $gte: query.since };
      if (query.status) filter.status = query.status;
      const docs = await incidents(db)
        .find(filter)
        .sort({ createdAt: -1 })
        .limit(query.limit ?? 100)
        .toArray();
      return docs.map(toMonitoringIncident);
    },

    async countActiveIncidents() {
      return incidents(db).countDocuments({ status: { $ne: 'resolved' } });
    },

    async updateIncident(incidentId, patch: IncidentPatch) {
      const result = await incidents(db).findOneAndUpdate(
        { id: incidentId },
        { $set: { ...patch, updatedAt: new Date() } },
        { returnDocument: 'after' },
      );
      return result ? toMonitoringIncident(result) : null;
    },

    async addIncidentUpdate(incidentId, update: MonitoringIncidentUpdate) {
      const mongoUpdate: Document = {
        $push: { updates: { $each: [update] } },
        $set: { updatedAt: new Date() },
      };
      const result = await incidents(db).findOneAndUpdate(
        { id: incidentId },
        mongoUpdate,
        { returnDocument: 'after' },
      );
      return result ? toMonitoringIncident(result) : null;
    },

    async resolveAutomaticIncidentsForResource(resourceId, resolvedAt) {
      const open = await incidents(db)
        .find({ resourceId, isAutomatic: true, status: { $ne: 'resolved' } })
        .toArray();
      const resolved: MonitoringIncident[] = [];
      for (const doc of open) {
        const result = await incidents(db).findOneAndUpdate(
          { _id: doc._id },
          {
            $set: {
              status: 'resolved',
              resolvedAt,
              updatedAt: new Date(),
            },
          },
          { returnDocument: 'after' },
        );
        if (result) resolved.push(toMonitoringIncident(result));
      }
      return resolved;
    },

    // ----- notifications -----
    async createNotification(input) {
      const open = await notifications(db).findOne({
        dedupeKey: input.dedupeKey,
        open: true,
      });
      if (open) return null;
      const doc = {
        id: randomUUID(),
        ...input,
        open: true,
        createdAt: new Date(),
      };
      await notifications(db).insertOne(doc);
      return toMonitoringNotification(doc);
    },

    async closeOpenNotifications(dedupeKeys) {
      if (dedupeKeys.length === 0) return;
      await notifications(db).updateMany(
        { dedupeKey: { $in: dedupeKeys }, open: true },
        { $set: { open: false } },
      );
    },

    async listRecentNotifications(limit) {
      const docs = await notifications(db)
        .find({})
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();
      return docs.map(toMonitoringNotification);
    },

    // ----- daily aggregates -----
    async upsertDailyAggregate(aggregate) {
      const { key, ...rest } = aggregate;
      await daily(db).updateOne(
        { key },
        {
          $set: {
            ...rest,
            key,
            updatedAt: aggregate.updatedAt ?? new Date(),
          },
        },
        { upsert: true },
      );
    },

    async listDailyAggregates(resourceIds, sinceDate, untilDate) {
      if (resourceIds.length === 0) return [];
      const filter: Filter<Document> = {
        resourceId: { $in: resourceIds },
        date: { $gte: sinceDate },
      };
      if (untilDate) filter.date = { $gte: sinceDate, $lte: untilDate };
      const docs = await daily(db)
        .find(filter)
        .sort({ date: 1 })
        .toArray();
      return docs.map(toMonitoringDailyAggregate);
    },

    async purgeDailyAggregatesBefore(date) {
      const result = await daily(db).deleteMany({ date: { $lt: date } });
      return result.deletedCount;
    },

    // ----- lifecycle -----
    async deleteByProject(projectId) {
      const resourceDocs = await resources(db)
        .find({ projectId }, { projection: { id: 1 } })
        .toArray();
      const resourceIds = resourceDocs
        .map((doc) => (typeof doc.id === 'string' ? doc.id : null))
        .filter((id): id is string => Boolean(id));
      await Promise.all([
        configs(db).deleteMany({ projectId }),
        resources(db).deleteMany({ projectId }),
        incidents(db).deleteMany({ projectId }),
        notifications(db).deleteMany({ projectId }),
        daily(db).deleteMany({ projectId }),
        resourceIds.length > 0
          ? checks(db).deleteMany({ resourceId: { $in: resourceIds } })
          : Promise.resolve({ deletedCount: 0 }),
      ]);
    },
  };
}
