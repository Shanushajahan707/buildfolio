import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  delta,
  hint,
}: {
  label: string;
  value: string;
  delta?: { changePercent: number | null } | null;
  hint?: string;
}) {
  const change = delta?.changePercent;
  return (
    <div className="rounded-2xl border border-border bg-surface/70 p-5">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">{label}</p>
      <p className="mt-2 font-display text-3xl text-foreground">{value}</p>
      <div className="mt-1 flex items-center gap-2 text-xs">
        {change !== null && change !== undefined ? (
          <span
            className={
              change > 0
                ? "text-emerald-400"
                : change < 0
                  ? "text-rose-400"
                  : "text-muted"
            }
          >
            {change > 0 ? "+" : ""}
            {change.toFixed(1)}%
          </span>
        ) : (
          <span className="text-muted">no prior data</span>
        )}
        {hint ? <span className="text-muted">{hint}</span> : null}
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface/70 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl text-foreground">{title}</h2>
          {description ? (
            <p className="mt-1 text-sm text-muted">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
      {message}
    </p>
  );
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  return rest > 0 ? `${minutes}m ${rest}s` : `${minutes}m`;
}

export interface ChartPoint {
  label: string;
  value: number;
  secondary?: number;
}

export function DailyTrafficChart({ points }: { points: ChartPoint[] }) {
  if (points.length === 0) {
    return <EmptyState message="No traffic recorded in this range yet." />;
  }
  const max = Math.max(...points.map((point) => point.value), 1);
  const width = 720;
  const height = 180;
  const barWidth = Math.max(2, Math.floor(width / points.length) - 2);

  return (
    <figure>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full"
        role="img"
        aria-label={`Daily page views for ${points.length} days, peak ${formatNumber(max)}`}
        preserveAspectRatio="none"
      >
        {points.map((point, index) => {
          const barHeight = Math.max(1, (point.value / max) * (height - 8));
          const x = index * (width / points.length);
          return (
            <rect
              key={point.label}
              x={x}
              y={height - barHeight}
              width={barWidth}
              height={barHeight}
              rx={1}
              className="fill-accent/70"
            >
              <title>{`${point.label}: ${formatNumber(point.value)} page views${
                point.secondary !== undefined
                  ? `, ${formatNumber(point.secondary)} sessions`
                  : ""
              }`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex justify-between font-mono text-[10px] uppercase tracking-wider text-muted">
        <span>{points[0]?.label}</span>
        <span>{points[points.length - 1]?.label}</span>
      </figcaption>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-muted hover:text-foreground">
          View as table
        </summary>
        <div className="mt-2 max-h-48 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-1 pr-4 font-medium">Date</th>
                <th className="py-1 pr-4 font-medium">Page views</th>
                <th className="py-1 font-medium">Sessions</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.label} className="border-b border-border/50">
                  <td className="py-1 pr-4">{point.label}</td>
                  <td className="py-1 pr-4">{formatNumber(point.value)}</td>
                  <td className="py-1">
                    {point.secondary !== undefined
                      ? formatNumber(point.secondary)
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

export function DistributionBars({
  items,
  labelFor,
}: {
  items: Array<{ key: string; value: number }>;
  labelFor?: (key: string) => string;
}) {
  if (items.length === 0) {
    return <EmptyState message="No data in this range." />;
  }
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-foreground">
              {labelFor ? labelFor(item.key) : item.key}
            </span>
            <span className="shrink-0 font-mono text-xs text-muted">
              {formatNumber(item.value)}
            </span>
          </div>
          <div
            className="mt-1 h-1.5 overflow-hidden rounded-full bg-background"
            role="presentation"
          >
            <div
              className="h-full rounded-full bg-accent/70"
              style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DataTable({
  head,
  rows,
}: {
  head: string[];
  rows: Array<Array<ReactNode>>;
}) {
  if (rows.length === 0) {
    return <EmptyState message="No data in this range." />;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-wider text-muted">
            {head.map((cell) => (
              <th key={cell} className="py-2 pr-4 font-medium last:pr-0">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className="border-b border-border/50 last:border-0"
            >
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="py-2 pr-4 align-top last:pr-0">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
