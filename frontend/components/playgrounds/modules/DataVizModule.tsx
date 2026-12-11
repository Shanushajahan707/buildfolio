"use client";

import { useMemo } from "react";
import type {
  PlaygroundChartConfig,
  PlaygroundDataVizConfig,
  PublicPlaygroundModule,
} from "@/types/playground";
import { useModuleState } from "@/lib/playgrounds/use-module-state";
import { moduleButtonCls, moduleInputCls, modulePanelCls } from "./shared";

interface VizState {
  filters: Record<string, string>;
}

function isVizState(value: unknown): value is VizState {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.filters === "object" && record.filters !== null;
}

function initialVizState(): VizState {
  return { filters: {} };
}

type Row = Record<string, string | number>;

function numeric(value: string | number | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function aggregate(
  rows: Row[],
  chart: PlaygroundChartConfig,
): { label: string; value: number }[] {
  const groups = new Map<string, number[]>();
  for (const row of rows) {
    const label = String(row[chart.x] ?? "");
    const entry = groups.get(label) ?? [];
    entry.push(numeric(row[chart.y]));
    groups.set(label, entry);
  }
  const mode = chart.aggregation ?? "sum";
  const result: { label: string; value: number }[] = [];
  for (const [label, values] of groups) {
    let value = 0;
    switch (mode) {
      case "avg":
        value = values.reduce((a, b) => a + b, 0) / values.length;
        break;
      case "count":
        value = values.length;
        break;
      case "min":
        value = Math.min(...values);
        break;
      case "max":
        value = Math.max(...values);
        break;
      default:
        value = values.reduce((a, b) => a + b, 0);
    }
    result.push({ label, value });
  }
  result.sort((a, b) => a.label.localeCompare(b.label));
  return result;
}

const CHART_COLORS = [
  "#2dd4bf",
  "#818cf8",
  "#f59e0b",
  "#f472b6",
  "#34d399",
  "#f87171",
  "#a78bfa",
  "#facc15",
];

function ChartSvg({
  chart,
  data,
}: {
  chart: PlaygroundChartConfig;
  data: { label: string; value: number }[];
}) {
  const width = 560;
  const height = 220;
  const pad = { top: 12, right: 12, bottom: 28, left: 44 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  if (data.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted">
        No data matches the current filters.
      </p>
    );
  }

  const max = Math.max(...data.map((d) => Math.abs(d.value)), 1);
  const y = (value: number) => pad.top + innerH - (value / max) * innerH;

  if (chart.chartType === "pie") {
    const total = data.reduce((sum, d) => sum + Math.max(0, d.value), 0);
    const radius = Math.min(innerW, innerH) / 2 - 8;
    const cx = pad.left + innerW / 2;
    const cy = pad.top + innerH / 2;
    const sweeps = data.map((d) =>
      total > 0 ? (Math.max(0, d.value) / total) * Math.PI * 2 : 0,
    );
    const starts = sweeps.map(
      (_, index) =>
        -Math.PI / 2 + sweeps.slice(0, index).reduce((sum, s) => sum + s, 0),
    );
    const slices = data.map((d, index) => {
      const fraction = total > 0 ? Math.max(0, d.value) / total : 0;
      const sweep = sweeps[index] ?? 0;
      const start = starts[index] ?? -Math.PI / 2;
      const end = start + sweep;
      const largeArc = sweep > Math.PI ? 1 : 0;
      const x1 = cx + radius * Math.cos(start);
      const y1 = cy + radius * Math.sin(start);
      const x2 = cx + radius * Math.cos(end);
      const y2 = cy + radius * Math.sin(end);
      const path =
        fraction >= 1
          ? `M ${cx} ${cy} m -${radius} 0 a ${radius} ${radius} 0 1 1 ${radius * 2} 0 a ${radius} ${radius} 0 1 1 -${radius * 2} 0`
          : `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
      return (
        <path
          key={d.label}
          d={path}
          fill={CHART_COLORS[index % CHART_COLORS.length]}
          opacity={0.85}
        >
          <title>{`${d.label}: ${d.value}`}</title>
        </path>
      );
    });
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        role="img"
        aria-label={`${chart.title} pie chart`}
      >
        {slices}
        {data.map((d, index) => (
          <g key={d.label} transform={`translate(${pad.left + 8 + index * 90}, ${height - 18})`}>
            <rect
              width={10}
              height={10}
              rx={2}
              fill={CHART_COLORS[index % CHART_COLORS.length]}
            />
            <text x={14} y={9} fontSize={10} fill="currentColor" opacity={0.7}>
              {d.label.length > 12 ? `${d.label.slice(0, 11)}…` : d.label}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  const slot = innerW / data.length;
  const barWidth = Math.min(slot * 0.7, chart.chartType === "line" || chart.chartType === "area" ? 0 : slot * 0.7);
  const points = data.map((d, index) => ({
    x: pad.left + slot * index + slot / 2,
    y: y(d.value),
    ...d,
  }));
  const linePath = points
    .map((p, index) => `${index === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");
  const areaPath =
    chart.chartType === "area" && points.length > 0
      ? `${linePath} L ${points[points.length - 1]!.x} ${pad.top + innerH} L ${points[0]!.x} ${pad.top + innerH} Z`
      : null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full"
      role="img"
      aria-label={`${chart.title} chart`}
    >
      {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
        const value = max * fraction;
        const yy = pad.top + innerH - fraction * innerH;
        return (
          <g key={fraction}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={yy}
              y2={yy}
              stroke="currentColor"
              strokeOpacity={0.08}
            />
            <text
              x={pad.left - 6}
              y={yy + 3}
              textAnchor="end"
              fontSize={9}
              fill="currentColor"
              opacity={0.5}
            >
              {Math.abs(value) >= 1000
                ? `${(value / 1000).toFixed(1)}k`
                : value.toFixed(value % 1 === 0 ? 0 : 1)}
            </text>
          </g>
        );
      })}
      {chart.chartType === "bar" ? (
        data.map((d, index) => {
          const barH = Math.abs(y(d.value) - (pad.top + innerH));
          const negative = d.value < 0;
          return (
            <rect
              key={d.label}
              x={pad.left + slot * index + (slot - barWidth) / 2}
              y={negative ? pad.top + innerH : y(d.value)}
              width={barWidth}
              height={Math.max(barH, 1)}
              rx={3}
              fill={CHART_COLORS[index % CHART_COLORS.length]}
              opacity={0.85}
            >
              <title>{`${d.label}: ${d.value}`}</title>
            </rect>
          );
        })
      ) : (
        <>
          {areaPath ? (
            <path d={areaPath} fill={CHART_COLORS[0]} opacity={0.15} />
          ) : null}
          <path
            d={linePath}
            fill="none"
            stroke={CHART_COLORS[0]}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {points.map((p) => (
            <circle key={p.label} cx={p.x} cy={p.y} r={3} fill={CHART_COLORS[0]}>
              <title>{`${p.label}: ${p.value}`}</title>
            </circle>
          ))}
        </>
      )}
      {data.map((d, index) => (
        <text
          key={d.label}
          x={pad.left + slot * index + slot / 2}
          y={height - 10}
          textAnchor="middle"
          fontSize={9}
          fill="currentColor"
          opacity={0.6}
        >
          {d.label.length > 10 ? `${d.label.slice(0, 9)}…` : d.label}
        </text>
      ))}
    </svg>
  );
}

export function DataVizModule({
  projectSlug,
  playgroundSlug,
  module,
  onInteraction,
}: {
  projectSlug: string;
  playgroundSlug: string;
  module: PublicPlaygroundModule;
  onInteraction?: (category: string) => void;
}) {
  const config = module.config as PlaygroundDataVizConfig;
  const [state, setState, reset] = useModuleState<VizState>(
    projectSlug,
    playgroundSlug,
    module.id,
    initialVizState,
    isVizState,
  );

  const filterColumns = config.columns.filter(
    (column) => column.type === "string" || column.type === "date",
  );

  const filterOptions = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const column of filterColumns) {
      const values = new Set<string>();
      for (const row of config.rows) {
        const value = row[column.key];
        if (value !== undefined) values.add(String(value));
      }
      map.set(column.key, [...values].sort());
    }
    return map;
  }, [config.rows, filterColumns]);

  const filteredRows = useMemo(
    () =>
      config.rows.filter((row) =>
        filterColumns.every((column) => {
          const selected = state.filters[column.key];
          if (!selected) return true;
          return String(row[column.key] ?? "") === selected;
        }),
      ),
    [config.rows, filterColumns, state.filters],
  );

  const hasActiveFilters = Object.values(state.filters).some(Boolean);

  return (
    <div className="space-y-6">
      {filterColumns.length > 0 ? (
        <div className={modulePanelCls}>
          <div className="flex flex-wrap items-end gap-3">
            {filterColumns.map((column) => (
              <label key={column.key} className="text-sm">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                  {column.label}
                </span>
                <select
                  value={state.filters[column.key] ?? ""}
                  onChange={(event) => {
                    setState((prev) => ({
                      filters: {
                        ...prev.filters,
                        [column.key]: event.target.value,
                      },
                    }));
                    onInteraction?.("filter_changed");
                  }}
                  className={`${moduleInputCls} w-auto min-w-40`}
                >
                  <option value="">All {column.label.toLowerCase()}</option>
                  {(filterOptions.get(column.key) ?? []).map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setState({ filters: {} });
                  onInteraction?.("filters_reset");
                }}
                className={`${moduleButtonCls} text-xs`}
              >
                Clear filters
              </button>
            ) : null}
            <button
              type="button"
              onClick={reset}
              className={`${moduleButtonCls} ml-auto text-xs`}
            >
              Reset demo
            </button>
          </div>
        </div>
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={reset}
            className={`${moduleButtonCls} text-xs`}
          >
            Reset demo
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {config.charts.map((chart) => {
          const data = aggregate(filteredRows, chart);
          return (
            <figure key={chart.id} className={modulePanelCls}>
              <figcaption>
                <h4 className="text-sm font-medium text-foreground">
                  {chart.title}
                </h4>
                {chart.description ? (
                  <p className="mt-1 text-xs leading-5 text-muted">
                    {chart.description}
                  </p>
                ) : null}
              </figcaption>
              <div className="mt-4">
                <ChartSvg chart={chart} data={data} />
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                {data.length} groups ·{" "}
                {chart.aggregation ?? "sum"} of {chart.y}
              </p>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
