import { z } from 'zod';
import {
  MONITORING_INCIDENT_SEVERITIES,
  MONITORING_INCIDENT_STATUSES,
  MONITORING_RESOURCE_TYPES,
  MONITORING_VISIBILITIES,
} from '../entities/monitoring.entity.js';

const intervalMinutes = z.number().int().min(5).max(1440);

export const monitoringConfigWriteSchema = z.object({
  enabled: z.boolean(),
  visibility: z.enum(MONITORING_VISIBILITIES),
  monitoringIntervalMinutes: intervalMinutes,
  alertThreshold: z.number().int().min(1).max(10),
  retentionDays: z.number().int().min(7).max(365),
  latencyThresholdMs: z.number().int().min(500).max(60000),
});

export const monitoringConfigPatchSchema = monitoringConfigWriteSchema.partial();

const expectedStatusCodesSchema = z
  .array(z.number().int().min(100).max(599))
  .min(1)
  .max(10);

export const monitoredResourceWriteSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).default(''),
  type: z.enum(MONITORING_RESOURCE_TYPES),
  url: z.string().trim().min(1).max(2048),
  enabled: z.boolean().default(true),
  visibility: z.enum(MONITORING_VISIBILITIES).default('private'),
  expectedStatusCodes: expectedStatusCodesSchema.default([200]),
  timeoutMs: z.number().int().min(1000).max(30000).default(10000),
  intervalOverrideMinutes: intervalMinutes.nullable().optional(),
  group: z.string().trim().max(60).nullable().optional(),
  order: z.number().int().min(0).max(10000).default(0),
  maintenanceMode: z.boolean().default(false),
  latencyThresholdMs: z.number().int().min(500).max(60000).nullable().optional(),
});

export const monitoredResourcePatchSchema = monitoredResourceWriteSchema
  .omit({ url: true })
  .partial()
  .extend({
    url: z.string().trim().min(1).max(2048).optional(),
  });

export const monitoringResourceIdParamsSchema = z.object({
  id: z.string().trim().min(8).max(80),
});

export const monitoringChecksQuerySchema = z.object({
  hours: z.coerce.number().int().min(1).max(24 * 30).default(24),
});

export const monitoringResourcesQuerySchema = z.object({
  projectId: z.string().trim().min(1).max(80).optional(),
  status: z
    .enum(['operational', 'degraded', 'down', 'unknown', 'maintenance'])
    .optional(),
  enabled: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  visibility: z.enum(MONITORING_VISIBILITIES).optional(),
  limit: z.coerce.number().int().min(1).max(1000).default(500),
});

export const monitoringIncidentCreateSchema = z.object({
  projectSlug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(120),
  resourceId: z.string().trim().min(8).max(80).nullable().optional(),
  title: z.string().trim().min(1).max(200),
  publicDescription: z.string().trim().min(1).max(2000),
  severity: z.enum(MONITORING_INCIDENT_SEVERITIES),
});

export const monitoringIncidentPatchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  publicDescription: z.string().trim().min(1).max(2000).optional(),
  status: z.enum(MONITORING_INCIDENT_STATUSES).optional(),
  severity: z.enum(MONITORING_INCIDENT_SEVERITIES).optional(),
});

export const monitoringIncidentNoteSchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

export const monitoringIncidentsQuerySchema = z.object({
  projectId: z.string().trim().min(1).max(80).optional(),
  status: z.enum(MONITORING_INCIDENT_STATUSES).optional(),
  resourceId: z.string().trim().min(8).max(80).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});
