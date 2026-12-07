"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Play, RefreshCw, Trash2 } from "lucide-react";
import {
  addIncidentUpdate,
  createMonitoringIncident,
  createMonitoredResource,
  deleteMonitoredResource,
  getMonitoringOverview,
  getProjectMonitoring,
  listMonitoredResources,
  listMonitoringIncidents,
  listRecentNotifications,
  triggerResourceCheck,
  updateMonitoringConfig,
  updateMonitoringIncident,
  updateMonitoredResource,
  type MonitoredResourcePatch,
} from "@/lib/admin/monitoring";
import { listAdminProjects } from "@/lib/admin/client";
import { useToast } from "@/components/admin/toast";
import {
  DataTable,
  EmptyState,
  formatNumber,
  SectionCard,
  StatCard,
} from "@/components/admin/analytics/widgets";
import {
  HealthBadge,
  formatRelativeTime,
  formatResponseTime,
} from "@/components/status/health";
import {
  MONITORING_HEALTH_STATUSES,
  MONITORING_INCIDENT_SEVERITIES,
  MONITORING_INCIDENT_STATUSES,
  MONITORING_RESOURCE_TYPES,
  MONITORING_VISIBILITIES,
  type MonitoringConfig,
  type MonitoringIncident,
  type MonitoringNotification,
  type MonitoringOverview,
  type MonitoredResource,
} from "@/types/monitoring";

const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent";
const selectClass = inputClass;
const labelClass =
  "mb-1 block font-mono text-[10px] uppercase tracking-[0.16em] text-muted";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

const RESOURCE_TYPE_LABELS: Record<string, string> = {
  "live-demo": "Live demo",
  "api-health": "API health",
  website: "Website",
  documentation: "Documentation",
  repository: "Repository",
  "external-dependency": "External dependency",
};

interface ResourceFormState {
  name: string;
  description: string;
  type: MonitoredResource["type"];
  url: string;
  enabled: boolean;
  visibility: MonitoredResource["visibility"];
  expectedStatusCodes: string;
  timeoutMs: string;
  intervalOverrideMinutes: string;
  group: string;
  order: string;
  maintenanceMode: boolean;
  latencyThresholdMs: string;
}

const emptyResourceForm: ResourceFormState = {
  name: "",
  description: "",
  type: "live-demo",
  url: "",
  enabled: true,
  visibility: "public",
  expectedStatusCodes: "200",
  timeoutMs: "10000",
  intervalOverrideMinutes: "",
  group: "",
  order: "0",
  maintenanceMode: false,
  latencyThresholdMs: "",
};

function resourceToForm(resource: MonitoredResource): ResourceFormState {
  return {
    name: resource.name,
    description: resource.description,
    type: resource.type,
    url: resource.url,
    enabled: resource.enabled,
    visibility: resource.visibility,
    expectedStatusCodes: resource.expectedStatusCodes.join(", "),
    timeoutMs: String(resource.timeoutMs),
    intervalOverrideMinutes:
      resource.intervalOverrideMinutes === null
        ? ""
        : String(resource.intervalOverrideMinutes),
    group: resource.group ?? "",
    order: String(resource.order),
    maintenanceMode: resource.maintenanceMode,
    latencyThresholdMs:
      resource.latencyThresholdMs === null ? "" : String(resource.latencyThresholdMs),
  };
}

function parseCodes(value: string): number[] {
  return value
    .split(",")
    .map((entry) => Number(entry.trim()))
    .filter((entry) => Number.isInteger(entry) && entry >= 100 && entry <= 599);
}

function parseOptionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function ResourceFormModal({
  projectSlug,
  projects,
  editing,
  onClose,
  onSaved,
}: {
  projectSlug: string | null;
  projects: Array<{ slug: string; title: string }>;
  editing: MonitoredResource | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [selectedProject, setSelectedProject] = useState(
    projectSlug ?? editing?.projectSlug ?? projects[0]?.slug ?? "",
  );
  const [form, setForm] = useState<ResourceFormState>(
    editing ? resourceToForm(editing) : emptyResourceForm,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof ResourceFormState>(
    key: K,
    value: ResourceFormState[K],
  ) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const expectedStatusCodes = parseCodes(form.expectedStatusCodes);
    if (expectedStatusCodes.length === 0) {
      setError("Enter at least one expected status code (e.g. 200, 204).");
      setBusy(false);
      return;
    }
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      type: form.type,
      url: form.url.trim(),
      enabled: form.enabled,
      visibility: form.visibility,
      expectedStatusCodes,
      timeoutMs: Number(form.timeoutMs) || 10000,
      intervalOverrideMinutes: parseOptionalNumber(form.intervalOverrideMinutes),
      group: form.group.trim() || null,
      order: Number(form.order) || 0,
      maintenanceMode: form.maintenanceMode,
      latencyThresholdMs: parseOptionalNumber(form.latencyThresholdMs),
    };
    try {
      if (editing) {
        await updateMonitoredResource(editing.id, payload as MonitoredResourcePatch);
        toast.success("Resource updated");
      } else {
        await createMonitoredResource(selectedProject, payload);
        toast.success("Resource added");
      }
      onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to save resource");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? "Edit monitored resource" : "Add monitored resource"}
    >
      <form
        onSubmit={submit}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6"
      >
        <h2 className="font-display text-xl text-foreground">
          {editing ? "Edit resource" : "Add monitored resource"}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Only explicitly configured HTTPS endpoints are checked. Redirects are
          never followed.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {!projectSlug && !editing ? (
            <Field label="Project">
              <select
                className={selectClass}
                value={selectedProject}
                onChange={(event) => setSelectedProject(event.target.value)}
              >
                {projects.map((project) => (
                  <option key={project.slug} value={project.slug}>
                    {project.title}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
          <Field label="Name">
            <input
              className={inputClass}
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
              required
              maxLength={120}
            />
          </Field>
          <Field label="Type">
            <select
              className={selectClass}
              value={form.type}
              onChange={(event) =>
                set("type", event.target.value as MonitoredResource["type"])
              }
            >
              {MONITORING_RESOURCE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {RESOURCE_TYPE_LABELS[type] ?? type}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="URL (https)">
              <input
                className={inputClass}
                type="url"
                value={form.url}
                onChange={(event) => set("url", event.target.value)}
                placeholder="https://example.com/health"
                required
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Description">
              <input
                className={inputClass}
                value={form.description}
                onChange={(event) => set("description", event.target.value)}
                maxLength={300}
              />
            </Field>
          </div>
          <Field label="Expected status codes">
            <input
              className={inputClass}
              value={form.expectedStatusCodes}
              onChange={(event) => set("expectedStatusCodes", event.target.value)}
              placeholder="200, 204"
            />
          </Field>
          <Field label="Timeout (ms)">
            <input
              className={inputClass}
              type="number"
              min={500}
              max={30000}
              value={form.timeoutMs}
              onChange={(event) => set("timeoutMs", event.target.value)}
            />
          </Field>
          <Field label="Interval override (min, blank = config)">
            <input
              className={inputClass}
              type="number"
              min={1}
              max={1440}
              value={form.intervalOverrideMinutes}
              onChange={(event) => set("intervalOverrideMinutes", event.target.value)}
            />
          </Field>
          <Field label="Latency threshold (ms, blank = config)">
            <input
              className={inputClass}
              type="number"
              min={0}
              value={form.latencyThresholdMs}
              onChange={(event) => set("latencyThresholdMs", event.target.value)}
            />
          </Field>
          <Field label="Group">
            <input
              className={inputClass}
              value={form.group}
              onChange={(event) => set("group", event.target.value)}
              maxLength={60}
            />
          </Field>
          <Field label="Order">
            <input
              className={inputClass}
              type="number"
              value={form.order}
              onChange={(event) => set("order", event.target.value)}
            />
          </Field>
          <Field label="Visibility">
            <select
              className={selectClass}
              value={form.visibility}
              onChange={(event) =>
                set("visibility", event.target.value as MonitoredResource["visibility"])
              }
            >
              {MONITORING_VISIBILITIES.map((visibility) => (
                <option key={visibility} value={visibility}>
                  {visibility}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="mt-4 flex flex-wrap gap-5 text-sm text-foreground">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(event) => set("enabled", event.target.checked)}
            />
            Enabled
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.maintenanceMode}
              onChange={(event) => set("maintenanceMode", event.target.checked)}
            />
            Maintenance mode
          </label>
        </div>

        {error ? <p className="mt-4 text-sm text-rose-400">{error}</p> : null}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-4 py-2 text-sm text-muted hover:text-foreground"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || (!editing && !selectedProject)}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
          >
            {busy ? "Saving…" : editing ? "Save changes" : "Add resource"}
          </button>
        </div>
      </form>
    </div>
  );
}

function ConfigForm({
  projectSlug,
  config,
  onSaved,
}: {
  projectSlug: string;
  config: MonitoringConfig | null;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [enabled, setEnabled] = useState(config?.enabled ?? false);
  const [visibility, setVisibility] = useState<MonitoringConfig["visibility"]>(
    config?.visibility ?? "public",
  );
  const [interval, setIntervalMinutes] = useState(
    String(config?.monitoringIntervalMinutes ?? 5),
  );
  const [threshold, setThreshold] = useState(String(config?.alertThreshold ?? 2));
  const [retention, setRetention] = useState(String(config?.retentionDays ?? 30));
  const [latency, setLatency] = useState(
    String(config?.latencyThresholdMs ?? 2000),
  );
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await updateMonitoringConfig(projectSlug, {
        enabled,
        visibility,
        monitoringIntervalMinutes: Number(interval) || 5,
        alertThreshold: Number(threshold) || 2,
        retentionDays: Number(retention) || 30,
        latencyThresholdMs: Number(latency) || 2000,
      });
      toast.success("Monitoring configuration saved");
      onSaved();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Failed to save config");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SectionCard
      title="Monitoring configuration"
      description="Controls how often resources are checked and how failures are classified."
    >
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-3">
        <Field label="Interval (minutes)">
          <input
            className={inputClass}
            type="number"
            min={1}
            max={1440}
            value={interval}
            onChange={(event) => setIntervalMinutes(event.target.value)}
          />
        </Field>
        <Field label="Failure threshold">
          <input
            className={inputClass}
            type="number"
            min={1}
            max={10}
            value={threshold}
            onChange={(event) => setThreshold(event.target.value)}
          />
        </Field>
        <Field label="Retention (days)">
          <input
            className={inputClass}
            type="number"
            min={1}
            max={365}
            value={retention}
            onChange={(event) => setRetention(event.target.value)}
          />
        </Field>
        <Field label="Latency threshold (ms)">
          <input
            className={inputClass}
            type="number"
            min={0}
            max={60000}
            value={latency}
            onChange={(event) => setLatency(event.target.value)}
          />
        </Field>
        <Field label="Public visibility">
          <select
            className={selectClass}
            value={visibility}
            onChange={(event) =>
              setVisibility(event.target.value as MonitoringConfig["visibility"])
            }
          >
            {MONITORING_VISIBILITIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <label className="flex items-end gap-2 pb-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
          Monitoring enabled
        </label>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save configuration"}
          </button>
        </div>
      </form>
    </SectionCard>
  );
}

function IncidentPanel({
  incidents,
  projects,
  onChanged,
}: {
  incidents: MonitoringIncident[];
  projects: Array<{ slug: string; title: string }>;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<MonitoringIncident["severity"]>("minor");
  const [projectSlug, setProjectSlug] = useState(projects[0]?.slug ?? "");
  const [updateFor, setUpdateFor] = useState<string | null>(null);
  const [updateMessage, setUpdateMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function createIncident(event: React.FormEvent) {
    event.preventDefault();
    if (!projectSlug || !title.trim()) return;
    setBusy(true);
    try {
      await createMonitoringIncident({
        projectSlug,
        title: title.trim(),
        publicDescription: description.trim(),
        severity,
      });
      toast.success("Incident created");
      setTitle("");
      setDescription("");
      onChanged();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Failed to create incident");
    } finally {
      setBusy(false);
    }
  }

  async function patchIncident(
    id: string,
    patch: Parameters<typeof updateMonitoringIncident>[1],
  ) {
    try {
      await updateMonitoringIncident(id, patch);
      toast.success("Incident updated");
      onChanged();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Failed to update incident");
    }
  }

  async function submitUpdate(id: string) {
    if (!updateMessage.trim()) return;
    setBusy(true);
    try {
      await addIncidentUpdate(id, updateMessage.trim());
      toast.success("Update added");
      setUpdateFor(null);
      setUpdateMessage("");
      onChanged();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Failed to add update");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SectionCard
      title="Incidents"
      description="Automatic incidents are created on confirmed outages and resolved on recovery. Manual incidents are managed independently."
    >
      <form
        onSubmit={createIncident}
        className="mb-6 grid gap-3 rounded-xl border border-border bg-background/50 p-4 sm:grid-cols-2"
      >
        <Field label="Project">
          <select
            className={selectClass}
            value={projectSlug}
            onChange={(event) => setProjectSlug(event.target.value)}
          >
            {projects.map((project) => (
              <option key={project.slug} value={project.slug}>
                {project.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Severity">
          <select
            className={selectClass}
            value={severity}
            onChange={(event) =>
              setSeverity(event.target.value as MonitoringIncident["severity"])
            }
          >
            {MONITORING_INCIDENT_SEVERITIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Title">
          <input
            className={inputClass}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            maxLength={160}
          />
        </Field>
        <Field label="Public description">
          <input
            className={inputClass}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={500}
          />
        </Field>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={busy || !projectSlug}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
          >
            Create manual incident
          </button>
        </div>
      </form>

      {incidents.length === 0 ? (
        <EmptyState message="No incidents recorded." />
      ) : (
        <ul className="space-y-4">
          {incidents.map((incident) => (
            <li
              key={incident.id}
              className="rounded-xl border border-border bg-background/40 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {incident.title}
                    {incident.isAutomatic ? (
                      <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-muted">
                        auto
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {incident.projectSlug}
                    {incident.resourceId ? ` · resource ${incident.resourceId.slice(0, 8)}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    className="rounded-lg border border-border bg-background px-2 py-1 text-xs text-foreground"
                    value={incident.status}
                    onChange={(event) =>
                      patchIncident(incident.id, {
                        status: event.target
                          .value as (typeof MONITORING_INCIDENT_STATUSES)[number],
                      })
                    }
                    aria-label="Incident status"
                  >
                    {MONITORING_INCIDENT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                  <select
                    className="rounded-lg border border-border bg-background px-2 py-1 text-xs text-foreground"
                    value={incident.severity}
                    onChange={(event) =>
                      patchIncident(incident.id, {
                        severity: event.target
                          .value as (typeof MONITORING_INCIDENT_SEVERITIES)[number],
                      })
                    }
                    aria-label="Incident severity"
                  >
                    {MONITORING_INCIDENT_SEVERITIES.map((severityOption) => (
                      <option key={severityOption} value={severityOption}>
                        {severityOption}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="mt-2 text-sm text-muted">{incident.publicDescription}</p>
              <p className="mt-1 font-mono text-[10px] text-muted">
                Started {formatRelativeTime(incident.startedAt)}
                {incident.resolvedAt
                  ? ` · Resolved ${formatRelativeTime(incident.resolvedAt)}`
                  : ""}
              </p>
              {incident.updates.length > 0 ? (
                <ul className="mt-3 space-y-1 border-l-2 border-border pl-3">
                  {incident.updates.map((update) => (
                    <li key={update.id} className="text-xs text-muted">
                      {update.message}
                      <span className="ml-2 font-mono text-[10px]">
                        {formatRelativeTime(update.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUpdateFor(
                      updateFor === incident.id ? null : incident.id,
                    );
                    setUpdateMessage("");
                  }}
                  className="rounded-lg border border-border px-3 py-1 text-xs text-muted hover:text-foreground"
                >
                  Add public update
                </button>
                {incident.status !== "resolved" ? (
                  <button
                    type="button"
                    onClick={() => patchIncident(incident.id, { status: "resolved" })}
                    className="rounded-lg border border-border px-3 py-1 text-xs text-muted hover:text-foreground"
                  >
                    Resolve
                  </button>
                ) : null}
              </div>
              {updateFor === incident.id ? (
                <div className="mt-3 flex gap-2">
                  <input
                    className={inputClass}
                    value={updateMessage}
                    onChange={(event) => setUpdateMessage(event.target.value)}
                    placeholder="Public status update…"
                    maxLength={500}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => submitUpdate(incident.id)}
                    className="shrink-0 rounded-lg bg-accent px-3 py-2 text-xs font-medium text-background disabled:opacity-50"
                  >
                    Post
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

function ResourceTable({
  resources,
  showProject,
  onCheck,
  onEdit,
  onDelete,
  checkingId,
}: {
  resources: MonitoredResource[];
  showProject: boolean;
  onCheck: (resource: MonitoredResource) => void;
  onEdit: (resource: MonitoredResource) => void;
  onDelete: (resource: MonitoredResource) => void;
  checkingId: string | null;
}) {
  if (resources.length === 0) {
    return <EmptyState message="No monitored resources yet." />;
  }
  return (
    <DataTable
      head={[
        "Resource",
        ...(showProject ? ["Project"] : []),
        "Type",
        "Status",
        "Last check",
        "Response",
        "Checks",
        "Actions",
      ]}
      rows={resources.map((resource) => [
        <div key="name" className="min-w-40">
          <p className="font-medium text-foreground">{resource.name}</p>
          <p className="max-w-64 truncate text-xs text-muted" title={resource.url}>
            {resource.url}
          </p>
          {!resource.enabled ? (
            <p className="text-[10px] uppercase tracking-wider text-amber-400">
              disabled
            </p>
          ) : resource.maintenanceMode ? (
            <p className="text-[10px] uppercase tracking-wider text-muted">
              maintenance
            </p>
          ) : null}
        </div>,
        ...(showProject
          ? [<span key="project" className="text-muted">{resource.projectSlug}</span>]
          : []),
        <span key="type" className="text-muted">
          {RESOURCE_TYPE_LABELS[resource.type] ?? resource.type}
          <span className="ml-1 text-[10px] uppercase">{resource.visibility}</span>
        </span>,
        <HealthBadge key="status" status={resource.status} />,
        <span key="checked" className="text-muted">
          {formatRelativeTime(resource.lastCheckedAt)}
        </span>,
        <span key="response" className="text-muted">
          {formatResponseTime(resource.lastResponseTimeMs)}
          {resource.lastStatusCode ? ` · ${resource.lastStatusCode}` : ""}
        </span>,
        <span key="failures" className="text-muted">
          {resource.consecutiveFailures > 0
            ? `${resource.consecutiveFailures} consecutive`
            : "—"}
        </span>,
        <div key="actions" className="flex gap-1">
          <button
            type="button"
            onClick={() => onCheck(resource)}
            disabled={checkingId === resource.id}
            className="rounded-lg border border-border p-1.5 text-muted hover:text-foreground disabled:opacity-40"
            title="Run check now"
            aria-label={`Check ${resource.name} now`}
          >
            <Play className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(resource)}
            className="rounded-lg border border-border px-2 py-1 text-xs text-muted hover:text-foreground"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(resource)}
            className="rounded-lg border border-border p-1.5 text-muted hover:text-rose-400"
            title="Delete resource"
            aria-label={`Delete ${resource.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>,
      ])}
    />
  );
}

export function MonitoringDashboard({ projectSlug }: { projectSlug?: string }) {
  const toast = useToast();
  const [overview, setOverview] = useState<MonitoringOverview | null>(null);
  const [resources, setResources] = useState<MonitoredResource[]>([]);
  const [incidents, setIncidents] = useState<MonitoringIncident[]>([]);
  const [notifications, setNotifications] = useState<MonitoringNotification[]>([]);
  const [projects, setProjects] = useState<Array<{ slug: string; title: string }>>([]);
  const [config, setConfig] = useState<MonitoringConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<{ open: boolean; editing: MonitoredResource | null }>({
    open: false,
    editing: null,
  });
  const [checkingId, setCheckingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (projectSlug) {
        const projectData = await getProjectMonitoring(projectSlug);
        setConfig(projectData.config);
        setResources(projectData.resources);
      } else {
        const [overviewData, resourceData, incidentData, notificationData] =
          await Promise.all([
            getMonitoringOverview(),
            listMonitoredResources({ limit: 200 }),
            listMonitoringIncidents({ limit: 50 }),
            listRecentNotifications(20),
          ]);
        setOverview(overviewData.overview);
        setResources(resourceData.items);
        setIncidents(incidentData.items);
        setNotifications(notificationData.items);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load monitoring data");
    } finally {
      setLoading(false);
    }
  }, [projectSlug]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      await Promise.resolve();
      if (active) await load();
    };
    void run();
    return () => {
      active = false;
    };
  }, [load]);

  useEffect(() => {
    if (projectSlug) return;
    listAdminProjects({ limit: 200 })
      .then((items) =>
        setProjects(
          items.map((project) => ({
            slug: project.slug,
            title: project.title,
          })),
        ),
      )
      .catch(() => setProjects([]));
  }, [projectSlug]);

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase();
    return resources.filter((resource) => {
      if (statusFilter && resource.status !== statusFilter) return false;
      if (!query) return true;
      return (
        resource.name.toLowerCase().includes(query) ||
        resource.url.toLowerCase().includes(query) ||
        resource.projectSlug.toLowerCase().includes(query)
      );
    });
  }, [resources, statusFilter, search]);

  async function handleCheck(resource: MonitoredResource) {
    setCheckingId(resource.id);
    try {
      await triggerResourceCheck(resource.id);
      toast.success(`Check completed for ${resource.name}`);
      await load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Check failed");
    } finally {
      setCheckingId(null);
    }
  }

  async function handleDelete(resource: MonitoredResource) {
    if (!window.confirm(`Delete monitored resource "${resource.name}"?`)) return;
    try {
      await deleteMonitoredResource(resource.id);
      toast.success("Resource deleted");
      await load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Failed to delete resource");
    }
  }

  if (loading) {
    return (
      <div className="space-y-4" aria-hidden="true">
        <div className="h-24 animate-pulse rounded-2xl bg-raised" />
        <div className="h-64 animate-pulse rounded-2xl bg-raised" />
      </div>
    );
  }

  if (error) {
    return (
      <SectionCard title="Monitoring">
        <EmptyState message={error} />
        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm text-muted hover:text-foreground"
        >
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      </SectionCard>
    );
  }

  return (
    <div className="space-y-8">
      {projectSlug && config ? (
        <ConfigForm
          projectSlug={projectSlug}
          config={config}
          onSaved={() => void load()}
        />
      ) : null}

      {overview ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Monitored projects"
            value={formatNumber(overview.monitoredProjects)}
            hint={`${overview.enabledProjects} enabled`}
          />
          <StatCard
            label="Operational"
            value={formatNumber(overview.operational)}
            hint={`${overview.degraded} degraded · ${overview.down} down`}
          />
          <StatCard
            label="Active incidents"
            value={formatNumber(overview.activeIncidents)}
            hint={`${overview.unknown} unknown · ${overview.maintenance} maintenance`}
          />
          <StatCard
            label="Recent checks"
            value={formatNumber(overview.recentChecks)}
            hint={`${formatNumber(overview.recentNotifications)} notifications`}
          />
        </div>
      ) : null}

      <SectionCard
        title="Resources"
        description={
          projectSlug
            ? "Monitored endpoints for this project."
            : "All monitored resources across projects."
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input
              className={`${inputClass} w-56`}
              placeholder="Search name, URL, project…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              className={selectClass}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              {MONITORING_HEALTH_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setModal({ open: true, editing: null })}
              className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-background"
            >
              Add resource
            </button>
          </div>
        }
      >
        <ResourceTable
          resources={filteredResources}
          showProject={!projectSlug}
          onCheck={(resource) => void handleCheck(resource)}
          onEdit={(resource) => setModal({ open: true, editing: resource })}
          onDelete={(resource) => void handleDelete(resource)}
          checkingId={checkingId}
        />
      </SectionCard>

      {!projectSlug ? (
        <>
          <IncidentPanel
            incidents={incidents}
            projects={projects}
            onChanged={() => void load()}
          />

          <SectionCard
            title="Recent notifications"
            description="Internal audit records for monitoring events. External delivery is a documented future integration."
          >
            {notifications.length === 0 ? (
              <EmptyState message="No notifications recorded." />
            ) : (
              <ul className="space-y-2">
                {notifications.map((notification) => (
                  <li
                    key={notification.id}
                    className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-sm"
                  >
                    <span className="text-foreground">{notification.title}</span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      {notification.kind} · {notification.projectSlug} ·{" "}
                      {formatRelativeTime(notification.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </>
      ) : null}

      {modal.open ? (
        <ResourceFormModal
          projectSlug={projectSlug ?? null}
          projects={projects}
          editing={modal.editing}
          onClose={() => setModal({ open: false, editing: null })}
          onSaved={() => {
            setModal({ open: false, editing: null });
            void load();
          }}
        />
      ) : null}
    </div>
  );
}
