import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Area,
  AreaChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  Brush,
} from "recharts";
import {
  BarChart3,
  LineChart as LineIcon,
  PieChart as PieIcon,
  ScatterChart as ScatterIcon,
  AreaChart as AreaIcon,
  ZoomIn,
  Maximize2,
  SlidersHorizontal,
} from "lucide-react";
import { formatNumber, toDate, toNumber } from "@/lib/analyzer/analyze";
import type { TableProfile } from "@/lib/analyzer/types";
import { ExpandablePanel } from "@/components/ui/ExpandablePanel";
import { CustomSelect } from "@/components/ui/CustomSelect";

let persistentChartType: ChartType = "bar";

type ChartType = "bar" | "line" | "area" | "pie" | "scatter";
type Agg = "sum" | "avg" | "count" | "min" | "max";

const CHARTS: { id: ChartType; label: string; icon: typeof BarChart3 }[] = [
  { id: "bar", label: "Bar", icon: BarChart3 },
  { id: "line", label: "Line", icon: LineIcon },
  { id: "area", label: "Area", icon: AreaIcon },
  { id: "pie", label: "Donut", icon: PieIcon },
  { id: "scatter", label: "Scatter", icon: ScatterIcon },
];

const PALETTE = [
  "var(--color-primary)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
  "oklch(0.65 0.14 200)",
  "oklch(0.7 0.14 70)",
  "oklch(0.55 0.18 28)",
];

export function ChartStudio({ table }: { table: TableProfile }) {
  const numericCols = table.columns.filter((c) => c.type === "number");
  const dimCols = table.columns.filter((c) => c.type !== "number");
  const defaultDim = (dimCols[0] ?? table.columns[0])!;
  const defaultMetric = numericCols[0];

  const [type, setTypeState] = useState<ChartType>(() => persistentChartType);
  const setType = (t: ChartType) => {
    persistentChartType = t;
    setTypeState(t);
  };

  const [dim, setDim] = useState(String(defaultDim.index));
  const [metric, setMetric] = useState(String(defaultMetric?.index ?? -1));
  const [agg, setAgg] = useState<Agg>("sum");
  const [limit, setLimit] = useState(12);
  const [fitToWidth, setFitToWidth] = useState(true);
  const [showBrush, setShowBrush] = useState(true);

  const dimCol = table.columns.find((c) => String(c.index) === dim) ?? defaultDim;
  const metricCol = table.columns.find((c) => String(c.index) === metric) ?? defaultMetric;
  const isTemporal = dimCol.type === "date";

  const data = useMemo(() => {
    if (type === "scatter" && metricCol) {
      return table.rows
        .map((r) => {
          const x = toNumber(r[dimCol.index] ?? null) ?? toDate(r[dimCol.index] ?? null);
          const y = toNumber(r[metricCol.index] ?? null);
          return x !== null && y !== null ? { name: String(r[dimCol.index] ?? ""), x, y } : null;
        })
        .filter((d): d is { name: string; x: number; y: number } => d !== null)
        .slice(0, 300);
    }

    const groups = new Map<string, number[]>();
    for (const r of table.rows) {
      const key = String(r[dimCol.index] ?? "Blank").trim() || "Blank";
      const val = metricCol ? toNumber(r[metricCol.index] ?? null) : 1;
      if (val === null && metricCol) continue;
      const list = groups.get(key) ?? [];
      list.push(val ?? 1);
      groups.set(key, list);
    }

    const rows: { name: string; value: number }[] = [];
    for (const [name, vals] of groups) {
      if (!vals.length) continue;
      let v = 0;
      if (agg === "count") v = vals.length;
      else if (agg === "sum") v = vals.reduce((a, b) => a + b, 0);
      else if (agg === "avg") v = vals.reduce((a, b) => a + b, 0) / vals.length;
      else if (agg === "min") v = Math.min(...vals);
      else if (agg === "max") v = Math.max(...vals);
      rows.push({ name, value: Math.round(v * 100) / 100 });
    }

    if (isTemporal) {
      rows.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      rows.sort((a, b) => b.value - a.value);
    }

    return rows.slice(0, limit);
  }, [table, dimCol, metricCol, agg, limit, type, isTemporal]);

  const axis = {
    stroke: "var(--color-muted-foreground)",
    fontSize: 11,
    tickLine: false,
    axisLine: false,
  } as const;

  const tooltipStyle = {
    background: "var(--color-surface)",
    border: "1px solid var(--color-border)",
    borderRadius: "0.5rem",
    fontSize: 12,
    color: "var(--color-foreground)",
    boxShadow: "0 10px 25px -5px rgba(0,0,0,0.3)",
  };

  const fmt = (v: number) => formatNumber(v, metricCol?.currency);

  return (
    <div className="panel p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Chart Studio</h2>
          <p className="text-sm text-muted-foreground">
            Pick any dimension, measure and aggregation with interactive zoom and timeline scrubbing.
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {CHARTS.map((c) => {
            const Icon = c.icon;
            const on = type === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setType(c.id)}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                  on
                    ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                    : "border-border bg-surface-strong hover:bg-secondary text-foreground"
                }`}
              >
                <Icon className="size-3.5" /> {c.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-border/60 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pb-2">
        <CustomSelect
          label={type === "scatter" ? "X axis" : "Group by"}
          value={dim}
          onChange={setDim}
          options={table.columns.map((c) => ({ value: String(c.index), label: c.name }))}
        />
        <CustomSelect
          label={type === "scatter" ? "Y axis" : "Measure"}
          value={metric}
          onChange={setMetric}
          options={[
            { value: "-1", label: "Row count" },
            ...numericCols.map((c) => ({ value: String(c.index), label: c.name })),
          ]}
        />
        <CustomSelect
          label="Aggregation"
          value={agg}
          onChange={(v) => setAgg(v as Agg)}
          options={[
            { value: "sum", label: "Sum" },
            { value: "avg", label: "Average" },
            { value: "count", label: "Count" },
            { value: "min", label: "Minimum" },
            { value: "max", label: "Maximum" },
          ]}
        />
        <CustomSelect
          label="Data Window"
          value={String(limit)}
          onChange={(v) => setLimit(Number(v))}
          options={[5, 8, 12, 20, 30, 50, 100].map((n) => ({ value: String(n), label: `Top ${n} points` }))}
        />
      </div>

      <div className="mt-6 pt-2">
        <ExpandablePanel
          title={`Custom ${CHARTS.find((c) => c.id === type)?.label ?? "Chart"} Visualization`}
          subtitle={`${metricCol?.name ?? "Row count"} grouped by ${dimCol?.name ?? "Dimension"} (${agg.toUpperCase()})`}
          actionButtons={
            <div className="flex items-center gap-2">
              {(type === "bar" || type === "line" || type === "area") && (
                <>
                  <div className="flex items-center gap-1 rounded-lg border border-border bg-surface p-1">
                    <button
                      onClick={() => setFitToWidth(true)}
                      className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold transition-all ${
                        fitToWidth
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                      title="Fit entire chart in 1 view without horizontal scroll"
                    >
                      <Maximize2 className="size-3" />
                      <span>Fit All (100%)</span>
                    </button>
                    <button
                      onClick={() => setFitToWidth(false)}
                      className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold transition-all ${
                        !fitToWidth
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                      title="Expanded zoom view"
                    >
                      <ZoomIn className="size-3" />
                      <span>Expanded Zoom</span>
                    </button>
                  </div>

                  <button
                    onClick={() => setShowBrush(!showBrush)}
                    className={`flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-bold transition-all ${
                      showBrush
                        ? "bg-primary/10 text-primary border-primary/30"
                        : "bg-surface text-muted-foreground hover:text-foreground"
                    }`}
                    title="Toggle timeline range slider"
                  >
                    <SlidersHorizontal className="size-3" />
                    <span>Timeline Slider</span>
                  </button>
                </>
              )}
            </div>
          }
        >
          {(isExpanded) => {
            const count = Array.isArray(data) ? data.length : 0;
            const chartHeight = isExpanded ? 580 : 420;
            const dynamicMinWidth = fitToWidth ? "100%" : `${Math.max(650, count * 45)}px`;

            return (
              <div
                className="w-full overflow-x-auto no-scrollbar pb-2"
                style={{ height: `${chartHeight}px` }}
              >
                <div
                  style={{
                    width: dynamicMinWidth,
                    height: "100%",
                  }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    {type === "bar" ? (
                      <BarChart data={data as { name: string; value: number }[]} margin={{ left: 8, right: 16, top: 10, bottom: showBrush ? 10 : 25 }}>
                        <defs>
                          <linearGradient id="nexusChartBarGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.9} />
                            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.4} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} opacity={0.6} />
                        <XAxis dataKey="name" {...axis} interval={0} angle={-25} textAnchor="end" height={60} />
                        <YAxis {...axis} tickFormatter={fmt} width={75} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [fmt(v), metricCol?.name ?? "Value"]} />
                        <Legend verticalAlign="top" height={32} />
                        <Bar name={metricCol?.name ?? "Value"} dataKey="value" radius={[6, 6, 0, 0]} fill="url(#nexusChartBarGrad)" />
                        {showBrush && count > 5 && (
                          <Brush
                            dataKey="name"
                            height={28}
                            stroke="var(--color-primary)"
                            fill="var(--color-surface)"
                            travellerWidth={10}
                          />
                        )}
                      </BarChart>
                    ) : type === "line" ? (
                      <LineChart data={data as { name: string; value: number }[]} margin={{ left: 8, right: 16, top: 10, bottom: showBrush ? 10 : 25 }}>
                        <defs>
                          <filter id="nexusLineGlow" x="-20%" y="-20%" width="140%" height="140%">
                            <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="var(--color-primary)" floodOpacity="0.4" />
                          </filter>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} opacity={0.6} />
                        <XAxis dataKey="name" {...axis} height={45} />
                        <YAxis {...axis} tickFormatter={fmt} width={75} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [fmt(v), metricCol?.name ?? "Value"]} />
                        <Legend verticalAlign="top" height={32} />
                        <Line
                          type="monotone"
                          name={metricCol?.name ?? "Value"}
                          dataKey="value"
                          stroke="var(--color-primary)"
                          strokeWidth={3}
                          style={{ filter: "url(#nexusLineGlow)" }}
                          dot={{ r: 3.5, fill: "var(--color-primary)", strokeWidth: 2, stroke: "#fff" }}
                        />
                        {showBrush && count > 5 && (
                          <Brush
                            dataKey="name"
                            height={28}
                            stroke="var(--color-primary)"
                            fill="var(--color-surface)"
                            travellerWidth={10}
                          />
                        )}
                      </LineChart>
                    ) : type === "area" ? (
                      <AreaChart data={data as { name: string; value: number }[]} margin={{ left: 8, right: 16, top: 10, bottom: showBrush ? 10 : 25 }}>
                        <defs>
                          <linearGradient id="nexusAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.45} />
                            <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.02} />
                          </linearGradient>
                          <filter id="nexusAreaGlow" x="-20%" y="-20%" width="140%" height="140%">
                            <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="var(--color-primary)" floodOpacity="0.35" />
                          </filter>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} opacity={0.6} />
                        <XAxis dataKey="name" {...axis} height={45} />
                        <YAxis {...axis} tickFormatter={fmt} width={75} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [fmt(v), metricCol?.name ?? "Value"]} />
                        <Legend verticalAlign="top" height={32} />
                        <Area
                          type="monotone"
                          name={metricCol?.name ?? "Value"}
                          dataKey="value"
                          stroke="var(--color-primary)"
                          fill="url(#nexusAreaGrad)"
                          strokeWidth={2.5}
                          style={{ filter: "url(#nexusAreaGlow)" }}
                        />
                        {showBrush && count > 5 && (
                          <Brush
                            dataKey="name"
                            height={28}
                            stroke="var(--color-primary)"
                            fill="var(--color-surface)"
                            travellerWidth={10}
                          />
                        )}
                      </AreaChart>
                    ) : type === "pie" ? (
                      <PieChart>
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => fmt(v)} />
                        <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                        <Pie
                          data={data as { name: string; value: number }[]}
                          dataKey="value"
                          nameKey="name"
                          innerRadius="45%"
                          outerRadius="75%"
                          paddingAngle={2}
                        >
                          {(data as { name: string }[]).map((_, i) => (
                            <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    ) : (
                      <ScatterChart margin={{ left: 8, right: 16, top: 10, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                        <XAxis dataKey="x" type="number" {...axis} tickFormatter={(v: number) => formatNumber(v)} />
                        <YAxis dataKey="y" type="number" {...axis} tickFormatter={fmt} width={75} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => fmt(v)} />
                        <Legend verticalAlign="top" height={36} />
                        <Scatter name={metricCol?.name ?? "Points"} data={data as { x: number; y: number }[]} fill="var(--color-primary)" />
                      </ScatterChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>
            );
          }}
        </ExpandablePanel>
      </div>

      {!data.length && (
        <p className="mt-2 text-center text-sm text-muted-foreground">
          No plottable values for this combination — try another column.
        </p>
      )}
    </div>
  );
}