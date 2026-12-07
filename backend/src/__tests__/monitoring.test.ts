import {
  isPublicIpAddress,
  isPublicIpv4,
  isPublicIpv6,
  validateMonitorableUrl,
} from '../utils/url-security.js';
import {
  classifyCheckOutcome,
  applyCheckOutcome,
  type MonitoringEngineDeps,
} from '../usecases/monitoring-engine.usecase.js';
import type { ProbeOutcome } from '../usecases/monitoring-probe.usecase.js';
import {
  summarizeCheckIntervals,
  getResourceAvailability,
} from '../usecases/monitoring-metrics.usecase.js';
import { overallHealthStatus } from '../usecases/public-monitoring.usecase.js';
import type {
  MonitoringCheckResult,
  MonitoringConfig,
  MonitoringIncident,
  MonitoredResource,
} from '../entities/monitoring.entity.js';
import type { MonitoringRepository } from '../repositories/monitoring.repository.js';

const OPTS = { allowHttp: false, allowedPorts: new Set([80, 443]) };
const OPTS_HTTP = { allowHttp: true, allowedPorts: new Set([80, 443, 3000]) };

describe('validateMonitorableUrl', () => {
  it('accepts a normal https URL', () => {
    const result = validateMonitorableUrl('https://example.com/health', OPTS);
    expect(result.ok).toBe(true);
  });

  it('rejects http when not explicitly allowed', () => {
    const result = validateMonitorableUrl('http://example.com/', OPTS);
    expect(result).toEqual({ ok: false, error: 'unsupported-protocol' });
  });

  it('accepts http only when allowHttp is enabled', () => {
    expect(validateMonitorableUrl('http://example.com/', OPTS_HTTP).ok).toBe(true);
    expect(validateMonitorableUrl('http://example.com:3000/', OPTS_HTTP).ok).toBe(true);
  });

  it('rejects non-http(s) protocols', () => {
    for (const url of [
      'ftp://example.com/',
      'file:///etc/passwd',
      'gopher://example.com/',
    ]) {
      expect(validateMonitorableUrl(url, OPTS_HTTP)).toEqual({
        ok: false,
        error: 'unsupported-protocol',
      });
    }
  });

  it('rejects embedded credentials', () => {
    const result = validateMonitorableUrl(
      'https://user:pass@example.com/',
      OPTS,
    );
    expect(result).toEqual({ ok: false, error: 'credentials-not-allowed' });
  });

  it('rejects localhost and internal hostnames', () => {
    for (const url of [
      'https://localhost/',
      'https://api.localhost/',
      'https://service.internal/',
      'https://host.local/',
      'https://printer.lan/',
    ]) {
      const result = validateMonitorableUrl(url, OPTS);
      expect(result.ok).toBe(false);
    }
  });

  it('rejects private, loopback and link-local IP literals', () => {
    for (const url of [
      'https://127.0.0.1/',
      'https://10.0.0.5/',
      'https://192.168.1.1/',
      'https://172.16.0.1/',
      'https://169.254.169.254/latest/meta-data',
      'https://0.0.0.0/',
      'https://[::1]/',
      'https://[fd00::1]/',
      'https://[fe80::1]/',
    ]) {
      const result = validateMonitorableUrl(url, OPTS);
      expect(result.ok).toBe(false);
    }
  });

  it('accepts public IP literals', () => {
    expect(validateMonitorableUrl('https://1.1.1.1/', OPTS).ok).toBe(true);
    expect(validateMonitorableUrl('https://[2606:4700:4700::1111]/', OPTS).ok).toBe(
      true,
    );
  });

  it('restricts ports', () => {
    expect(validateMonitorableUrl('https://example.com:8443/', OPTS).ok).toBe(
      false,
    );
    expect(validateMonitorableUrl('http://example.com:3000/', OPTS_HTTP).ok).toBe(
      true,
    );
    expect(validateMonitorableUrl('http://example.com:9999/', OPTS_HTTP).ok).toBe(
      false,
    );
  });

  it('rejects malformed URLs', () => {
    expect(validateMonitorableUrl('not a url', OPTS).ok).toBe(false);
    expect(validateMonitorableUrl('', OPTS).ok).toBe(false);
  });
});

describe('isPublicIpAddress', () => {
  it('classifies IPv4 ranges', () => {
    expect(isPublicIpv4('8.8.8.8')).toBe(true);
    expect(isPublicIpv4('192.168.0.1')).toBe(false);
    expect(isPublicIpv4('10.1.2.3')).toBe(false);
    expect(isPublicIpv4('127.0.0.1')).toBe(false);
    expect(isPublicIpv4('169.254.169.254')).toBe(false);
    expect(isPublicIpv4('100.64.0.1')).toBe(false);
    expect(isPublicIpv4('224.0.0.1')).toBe(false);
    expect(isPublicIpv4('203.0.113.5')).toBe(false);
  });

  it('classifies IPv6 ranges', () => {
    expect(isPublicIpv6('2606:4700:4700::1111')).toBe(true);
    expect(isPublicIpv6('::1')).toBe(false);
    expect(isPublicIpv6('fc00::1')).toBe(false);
    expect(isPublicIpv6('fe80::1')).toBe(false);
    expect(isPublicIpv6('ff02::1')).toBe(false);
    expect(isPublicIpv6('2001:db8::1')).toBe(false);
    expect(isPublicIpv6('::ffff:127.0.0.1')).toBe(false);
    expect(isPublicIpv6('::ffff:8.8.8.8')).toBe(true);
  });

  it('rejects non-IP input', () => {
    expect(isPublicIpAddress('example.com')).toBe(false);
    expect(isPublicIpAddress('999.1.1.1')).toBe(false);
  });
});

// ---------------------------------------------------------------------------

function makeResource(overrides: Partial<MonitoredResource> = {}): MonitoredResource {
  const now = new Date();
  return {
    id: 'res-1',
    projectId: 'proj-1',
    projectSlug: 'demo',
    name: 'Live demo',
    description: '',
    type: 'live-demo',
    url: 'https://example.com',
    enabled: true,
    visibility: 'public',
    expectedStatusCodes: [200],
    timeoutMs: 10000,
    intervalOverrideMinutes: null,
    group: null,
    order: 0,
    maintenanceMode: false,
    latencyThresholdMs: null,
    status: 'operational',
    consecutiveFailures: 0,
    lastCheckedAt: now,
    lastStatusCode: 200,
    lastResponseTimeMs: 120,
    nextCheckAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makeConfig(overrides: Partial<MonitoringConfig> = {}): MonitoringConfig {
  const now = new Date();
  return {
    projectId: 'proj-1',
    projectSlug: 'demo',
    enabled: true,
    visibility: 'public',
    monitoringIntervalMinutes: 15,
    alertThreshold: 3,
    retentionDays: 30,
    latencyThresholdMs: 5000,
    lastConfiguredAt: now,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

const okResponse: ProbeOutcome = {
  kind: 'response',
  statusCode: 200,
  responseTimeMs: 150,
};

const timeoutFailure: ProbeOutcome = {
  kind: 'failure',
  errorCategory: 'timeout',
  publicMessage: 'Request timed out',
  responseTimeMs: 10000,
};

describe('classifyCheckOutcome', () => {
  it('classifies expected fast responses as operational', () => {
    const result = classifyCheckOutcome(makeResource(), makeConfig(), okResponse);
    expect(result.status).toBe('operational');
    expect(result.consecutiveFailures).toBe(0);
  });

  it('classifies slow expected responses as degraded', () => {
    const slow: ProbeOutcome = { kind: 'response', statusCode: 200, responseTimeMs: 9000 };
    const result = classifyCheckOutcome(makeResource(), makeConfig(), slow);
    expect(result.status).toBe('degraded');
    expect(result.consecutiveFailures).toBe(0);
  });

  it('classifies unexpected status as degraded before threshold', () => {
    const resource = makeResource({ consecutiveFailures: 0 });
    const outcome: ProbeOutcome = {
      kind: 'response',
      statusCode: 503,
      responseTimeMs: 200,
    };
    const result = classifyCheckOutcome(resource, makeConfig(), outcome);
    expect(result.status).toBe('degraded');
    expect(result.consecutiveFailures).toBe(1);
    expect(result.errorCategory).toBe('http-status');
  });

  it('classifies redirects as redirect category', () => {
    const outcome: ProbeOutcome = {
      kind: 'response',
      statusCode: 302,
      responseTimeMs: 100,
    };
    const result = classifyCheckOutcome(makeResource(), makeConfig(), outcome);
    expect(result.errorCategory).toBe('redirect');
  });

  it('does not mark down before the consecutive-failure threshold', () => {
    const config = makeConfig({ alertThreshold: 3 });
    let resource = makeResource({ consecutiveFailures: 0 });
    for (let i = 0; i < 2; i += 1) {
      const result = classifyCheckOutcome(resource, config, timeoutFailure);
      expect(result.status).toBe('degraded');
      resource = makeResource({ consecutiveFailures: result.consecutiveFailures });
    }
    const third = classifyCheckOutcome(resource, config, timeoutFailure);
    expect(third.status).toBe('down');
    expect(third.consecutiveFailures).toBe(3);
  });
});

// ---------------------------------------------------------------------------
// In-memory monitoring repository for engine tests
// ---------------------------------------------------------------------------

function createMemoryMonitoringRepo(): MonitoringRepository & {
  checks: MonitoringCheckResult[];
  incidents: MonitoringIncident[];
  notifications: Array<Record<string, unknown>>;
} {
  const checks: MonitoringCheckResult[] = [];
  const incidents: MonitoringIncident[] = [];
  const notifications: Array<Record<string, unknown>> = [];
  const resources = new Map<string, MonitoredResource>();

  const repo = {
    checks,
    incidents,
    notifications,
    resources,

    async getConfig() {
      return makeConfig();
    },
    async getConfigBySlug() {
      return makeConfig();
    },
    async upsertConfig() {
      return makeConfig();
    },
    async patchConfig() {
      return makeConfig();
    },
    async listEnabledConfigs() {
      return [makeConfig()];
    },
    async listResourcesForProject() {
      return [...resources.values()];
    },
    async findResource(id: string) {
      return resources.get(id) ?? null;
    },
    async createResource(_p: string, _s: string, write: never) {
      void write;
      return makeResource();
    },
    async updateResource(id: string) {
      return resources.get(id) ?? null;
    },
    async deleteResource() {
      return true;
    },
    async listResourcesDue() {
      return [];
    },
    async listResourcesByIds(ids: string[]) {
      return ids.map((id) => resources.get(id)).filter(Boolean) as MonitoredResource[];
    },
    async updateResourceRuntime(id: string, patch: Record<string, unknown>) {
      const resource = resources.get(id);
      if (resource) {
        resources.set(id, { ...resource, ...patch, updatedAt: new Date() } as MonitoredResource);
      }
    },
    async countResources() {
      return resources.size;
    },
    async listAllResources() {
      return [...resources.values()];
    },
    async insertCheck(check: MonitoringCheckResult) {
      checks.push(check);
    },
    async listChecksForResource(resourceId: string, since: Date) {
      return checks
        .filter(
          (check) => check.resourceId === resourceId && check.checkedAt >= since,
        )
        .sort((a, b) => b.checkedAt.getTime() - a.checkedAt.getTime());
    },
    async listChecksForResources() {
      return [...checks];
    },
    async listRecentChecks(limit: number) {
      return checks.slice(-limit);
    },
    async createIncident(
      write: {
        projectId: string;
        projectSlug: string;
        resourceId: string | null;
        title: string;
        publicDescription: string;
        severity: 'minor' | 'major' | 'critical';
      },
      options: { isAutomatic: boolean; createdBy: string },
    ) {
      const now = new Date();
      const incident: MonitoringIncident = {
        id: `inc-${incidents.length + 1}`,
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
      incidents.push(incident);
      return incident;
    },
    async findIncident(id: string) {
      return incidents.find((incident) => incident.id === id) ?? null;
    },
    async findOpenAutomaticIncident(resourceId: string) {
      return (
        incidents.find(
          (incident) =>
            incident.resourceId === resourceId &&
            incident.isAutomatic &&
            incident.status !== 'resolved',
        ) ?? null
      );
    },
    async listIncidents(query: { resourceId?: string; since?: Date; limit?: number }) {
      return incidents
        .filter((incident) => {
          if (query.resourceId && incident.resourceId !== query.resourceId) return false;
          if (query.since && incident.startedAt < query.since) return false;
          return true;
        })
        .slice(0, query.limit ?? 100);
    },
    async countActiveIncidents() {
      return incidents.filter((incident) => incident.status !== 'resolved').length;
    },
    async updateIncident(id: string, patch: Record<string, unknown>) {
      const incident = incidents.find((entry) => entry.id === id);
      if (!incident) return null;
      Object.assign(incident, patch, { updatedAt: new Date() });
      return incident;
    },
    async addIncidentUpdate(id: string, update: never) {
      void update;
      return incidents.find((entry) => entry.id === id) ?? null;
    },
    async resolveAutomaticIncidentsForResource(resourceId: string, resolvedAt: Date) {
      const resolved: MonitoringIncident[] = [];
      for (const incident of incidents) {
        if (
          incident.resourceId === resourceId &&
          incident.isAutomatic &&
          incident.status !== 'resolved'
        ) {
          incident.status = 'resolved';
          incident.resolvedAt = resolvedAt;
          incident.updatedAt = new Date();
          resolved.push(incident);
        }
      }
      return resolved;
    },
    async createNotification(input: Record<string, unknown>) {
      notifications.push(input);
      return { id: `ntf-${notifications.length}`, ...input, open: true, createdAt: new Date() };
    },
    async closeOpenNotifications() {},
    async listRecentNotifications(limit: number) {
      return notifications.slice(-limit);
    },
    async upsertDailyAggregate() {},
    async listDailyAggregates() {
      return [];
    },
    async purgeDailyAggregatesBefore() {
      return 0;
    },
    async deleteByProject() {},
  };

  return repo as unknown as MonitoringRepository & {
    checks: MonitoringCheckResult[];
    incidents: MonitoringIncident[];
    notifications: Array<Record<string, unknown>>;
  };
}

describe('applyCheckOutcome — incidents', () => {
  it('creates an automatic incident when a resource goes down', async () => {
    const repo = createMemoryMonitoringRepo();
    const deps: MonitoringEngineDeps = { monitoring: repo };
    const resource = makeResource({ status: 'degraded', consecutiveFailures: 2 });
    const config = makeConfig({ alertThreshold: 3 });

    await applyCheckOutcome(deps, resource, config, timeoutFailure, new Date());

    expect(repo.incidents).toHaveLength(1);
    expect(repo.incidents[0]?.isAutomatic).toBe(true);
    expect(repo.incidents[0]?.status).toBe('investigating');
    expect(repo.checks).toHaveLength(1);
    expect(repo.checks[0]?.status).toBe('down');
  });

  it('does not create a duplicate incident while one is open', async () => {
    const repo = createMemoryMonitoringRepo();
    const deps: MonitoringEngineDeps = { monitoring: repo };
    const resource = makeResource({ status: 'down', consecutiveFailures: 3 });
    const config = makeConfig({ alertThreshold: 3 });

    await applyCheckOutcome(deps, resource, config, timeoutFailure, new Date());
    await applyCheckOutcome(deps, resource, config, timeoutFailure, new Date());

    expect(repo.incidents).toHaveLength(0);
  });

  it('resolves automatic incidents on recovery', async () => {
    const repo = createMemoryMonitoringRepo();
    const deps: MonitoringEngineDeps = { monitoring: repo };
    const config = makeConfig({ alertThreshold: 2 });

    const failing = makeResource({ status: 'degraded', consecutiveFailures: 1 });
    await applyCheckOutcome(deps, failing, config, timeoutFailure, new Date());
    expect(repo.incidents).toHaveLength(1);

    const recovered = makeResource({ status: 'down', consecutiveFailures: 2 });
    await applyCheckOutcome(deps, recovered, config, okResponse, new Date());

    expect(repo.incidents[0]?.status).toBe('resolved');
    expect(repo.incidents[0]?.resolvedAt).not.toBeNull();
  });

  it('does not resolve manual incidents on recovery', async () => {
    const repo = createMemoryMonitoringRepo();
    const deps: MonitoringEngineDeps = { monitoring: repo };
    const now = new Date();
    const manual = await repo.createIncident(
      {
        projectId: 'proj-1',
        projectSlug: 'demo',
        resourceId: 'res-1',
        title: 'Manual incident',
        publicDescription: 'Planned work',
        severity: 'minor',
      },
      { isAutomatic: false, createdBy: 'admin@example.com' },
    );
    void now;

    const resource = makeResource({ status: 'down', consecutiveFailures: 3 });
    await applyCheckOutcome(deps, resource, makeConfig(), okResponse, new Date());

    const after = await repo.findIncident(manual.id);
    expect(after?.status).toBe('investigating');
    expect(after?.resolvedAt).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Metrics
// ---------------------------------------------------------------------------

function check(
  status: MonitoringCheckResult['status'],
  offsetMinutes: number,
  responseTimeMs: number | null = 100,
): MonitoringCheckResult {
  const base = new Date('2026-01-10T00:00:00Z');
  return {
    resourceId: 'res-1',
    projectId: 'proj-1',
    projectSlug: 'demo',
    status,
    responseStatusCode: status === 'operational' ? 200 : null,
    responseTimeMs,
    checkedAt: new Date(base.getTime() + offsetMinutes * 60 * 1000),
    errorCategory: null,
    shortPublicMessage: null,
    expiresAt: new Date(base.getTime() + 30 * 24 * 60 * 60 * 1000),
  };
}

describe('summarizeCheckIntervals', () => {
  const start = new Date('2026-01-10T00:00:00Z');
  const end = new Date('2026-01-10T01:00:00Z');

  it('computes uptime from check intervals', () => {
    // operational for first 30 min, down for last 30 min
    const checks = [check('operational', 0), check('down', 30)];
    const stats = summarizeCheckIntervals(checks, start, end);
    expect(stats.measuredMs).toBe(60 * 60 * 1000);
    expect(stats.upMs).toBe(30 * 60 * 1000);
    expect(stats.downMs).toBe(30 * 60 * 1000);
  });

  it('excludes unknown periods before the first check', () => {
    const checks = [check('operational', 30)];
    const stats = summarizeCheckIntervals(checks, start, end);
    // 30 min unknown (excluded) + 30 min operational
    expect(stats.measuredMs).toBe(30 * 60 * 1000);
    expect(stats.upMs).toBe(30 * 60 * 1000);
  });

  it('excludes maintenance periods from the denominator', () => {
    const checks = [check('operational', 0), check('maintenance', 30)];
    const stats = summarizeCheckIntervals(checks, start, end);
    expect(stats.measuredMs).toBe(30 * 60 * 1000);
    expect(stats.maintenanceMs).toBe(30 * 60 * 1000);
  });

  it('carries state across the window boundary', () => {
    // A down check before the window should mark the start as down.
    const checks = [
      check('down', -60),
      check('operational', 30),
    ];
    const stats = summarizeCheckIntervals(checks, start, end);
    expect(stats.downMs).toBe(30 * 60 * 1000);
    expect(stats.upMs).toBe(30 * 60 * 1000);
  });

  it('computes response time stats', () => {
    const checks = [
      check('operational', 0, 100),
      check('operational', 30, 300),
    ];
    const stats = summarizeCheckIntervals(checks, start, end);
    expect(stats.responseSamples).toBe(2);
    expect(stats.responseTimeSumMs).toBe(400);
    expect(stats.responseTimeMaxMs).toBe(300);
  });
});

describe('getResourceAvailability', () => {
  it('returns null uptime when there is no data', async () => {
    const repo = createMemoryMonitoringRepo();
    const result = await getResourceAvailability(repo, 'res-1');
    expect(result.day.uptimePercent).toBeNull();
    expect(result.week.uptimePercent).toBeNull();
    expect(result.month.uptimePercent).toBeNull();
  });
});

describe('overallHealthStatus', () => {
  it('returns unknown for empty input', () => {
    expect(overallHealthStatus([])).toBe('unknown');
  });
  it('worst-of ordering', () => {
    expect(overallHealthStatus(['operational', 'degraded'])).toBe('degraded');
    expect(overallHealthStatus(['operational', 'down'])).toBe('down');
    expect(overallHealthStatus(['operational', 'unknown'])).toBe('unknown');
    expect(overallHealthStatus(['maintenance', 'maintenance'])).toBe('maintenance');
    expect(overallHealthStatus(['maintenance', 'operational'])).toBe('operational');
  });
});
