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
  ZAxis,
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
  Sparkles,
  Layers,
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

const SECONDARY_PALETTE = [
  "#f59e0b",
  "#d97706",
  "#b45309",
  "#92400e",
  "#78350f",
  "#fbbf24",
  "#fcd34d",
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
  
  // Dual Y-Axis Secondary Metric
  const [secondaryMetric, setSecondaryMetric] = useState<string>("-1");
  const [secondaryAgg, setSecondaryAgg] = useState<Agg>("avg");

  const [limit, setLimit] = useState(12);
  const [fitToWidth, setFitToWidth] = useState(true);
  const [showBrush, setShowBrush] = useState(true);

  const dimCol = table.columns.find((c) => String(c.index) === dim) ?? defaultDim;
  const metricCol = table.columns.find((c) => String(c.index) === metric) ?? defaultMetric;
  const secondaryMetricCol = table.columns.find((c) => String(c.index) === secondaryMetric);
  const isTemporal = dimCol.type === "date";

  const data = useMemo(() => {
    if (type === "scatter" && metricCol) {
      return table.rows
        .map((r) => {
          const x = toNumber(r[dimCol.index] ?? null) ?? toDate(r[dimCol.index] ?? null);
          const y = toNumber(r[metricCol.index] ?? null);
          const z = secondaryMetricCol ? toNumber(r[secondaryMetricCol.index] ?? null) : 100;
          return x !== null && y !== null ? { name: String(r[dimCol.index] ?? ""), x, y, z: z || 100, value: y, value2: z } : null;
        })
        .filter((d): d is { name: string; x: number; y: number; z: number; value: number; value2: number | null } => d !== null)
        .slice(0, 300);
    }

    const groups = new Map<string, { m1: number[]; m2: number[] }>();
    for (const r of table.rows) {
      const key = String(r[dimCol.index] ?? "Blank").trim() || "Blank";
      const val1 = metricCol ? toNumber(r[metricCol.index] ?? null) : 1;
      if (val1 === null && metricCol) continue;
      const val2 = secondaryMetricCol ? toNumber(r[secondaryMetricCol.index] ?? null) : null;

      const cur = groups.get(key) ?? { m1: [], m2: [] };
      cur.m1.push(val1 ?? 1);
      if (val2 !== null) cur.m2.push(val2);
      groups.set(key, cur);
    }

    const computeAgg = (vals: number[], a: Agg) => {
      if (!vals.length) return 0;
      if (a === "count") return vals.length;
      if (a === "sum") return vals.reduce((x, y) => x + y, 0);
      if (a === "avg") return vals.reduce((x, y) => x + y, 0) / vals.length;
      if (a === "min") return Math.min(...vals);
      if (a === "max") return Math.max(...vals);
      return 0;
    };

    const rows: { name: string; value: number; value2?: number }[] = [];
    for (const [name, g] of groups) {
      if (!g.m1.length) continue;
      const v1 = Math.round(computeAgg(g.m1, agg) * 100) / 100;
      const rowItem: { name: string; value: number; value2?: number } = { name, value: v1 };
      if (secondaryMetricCol && g.m2.length) {
        rowItem.value2 = Math.round(computeAgg(g.m2, secondaryAgg) * 100) / 100;
      }
      rows.push(rowItem);
    }

    if (isTemporal) {
      rows.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      rows.sort((a, b) => b.value - a.value);
    }

    return rows.slice(0, limit);
  }, [table, dimCol, metricCol, secondaryMetricCol, agg, secondaryAgg, limit, type, isTemporal]);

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
  const fmt2 = (v: number) => formatNumber(v, secondaryMetricCol?.currency);

  // Deep, Smarter AI Analytical Takeaway for Chart Visualizations
  const aiTakeaway = useMemo(() => {
    if (!data.length) return null;
    const topItem = data[0];
    const secondItem = data[1];
    const totalVal = data.reduce((a, b) => a + (b.value || 0), 0);
    const topShare = totalVal > 0 && topItem ? ((topItem.value / totalVal) * 100).toFixed(1) : "0";
    const metricName = metricCol?.name || "Records";
    const dimName = dimCol?.name || "Category";

    if (secondaryMetricCol) {
      const topSecVal = topItem?.value2 !== undefined && topItem?.value2 !== null ? fmt2(topItem.value2) : "—";
      const avgSec = data.reduce((a, b) => a + (b.value2 || 0), 0) / data.length;
      return `Leading segment **${topItem?.name}** commands **${topShare}%** of aggregate ${metricName} (${fmt(topItem?.value || 0)}) with a correlated **${secondaryMetricCol.name}** of **${topSecVal}** (group average: ${fmt2(avgSec)}). This dual-metric balance confirms high unit efficiency in the top tier.`;
    }

    if (secondItem) {
      const ratio = secondItem.value > 0 ? (topItem!.value / secondItem.value).toFixed(1) : "2.0";
      return `Primary driver **${topItem?.name}** commands **${topShare}%** of aggregate ${metricName} (${fmt(topItem?.value || 0)}), generating **${ratio}x** more volume than the second-ranked cohort (**${secondItem.name}**). Reinvesting in mid-tier expansion offers the greatest incremental upside.`;
    }

    return `Leading driver **${topItem?.name}** commands **${topShare}%** of aggregate ${metricName} (${fmt(topItem?.value || 0)}), establishing the primary momentum concentration across ${data.length} evaluated ${dimName} segments.`;
  }, [data, metricCol, dimCol, secondaryMetricCol, fmt, fmt2]);

  return (
    <div className="panel p-5 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            Chart Studio & Visual Diagnostics
            <span className="rounded bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 text-[10px] font-extrabold uppercase">
              Dual Y-Axis Multi-Metric
            </span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Compare measures on dual independent axes with dynamic sorting, nested donuts, and timeline scrubbing.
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

      {/* Control Grid */}
      <div className="pt-2 border-t border-border/60 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <CustomSelect
          label={type === "scatter" ? "X axis" : "Group by"}
          value={dim}
          onChange={setDim}
          options={table.columns.map((c) => ({ value: String(c.index), label: c.name }))}
        />
        <CustomSelect
          label={type === "scatter" ? "Y axis (Primary)" : "Primary Measure (Left Axis)"}
          value={metric}
          onChange={setMetric}
          options={[
            { value: "-1", label: "Row count" },
            ...numericCols.map((c) => ({ value: String(c.index), label: c.name })),
          ]}
        />
        <CustomSelect
          label="Primary Aggregation"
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

        {/* Dual Axis Secondary Metric */}
        <CustomSelect
          label={type === "scatter" ? "Size/Radius (Secondary)" : "Secondary Metric (Right Axis)"}
          value={secondaryMetric}
          onChange={setSecondaryMetric}
          options={[
            { value: "-1", label: "None (Single Metric)" },
            ...numericCols
              .filter((c) => String(c.index) !== metric)
              .map((c) => ({ value: String(c.index), label: `${c.name} (${type === "pie" ? "Inner Donut" : type === "scatter" ? "Size" : "Right Y-Axis"})` })),
          ]}
        />

        <CustomSelect
          label="Data Window"
          value={String(limit)}
          onChange={(v) => setLimit(Number(v))}
          options={[5, 8, 12, 20, 30, 50, 100].map((n) => ({ value: String(n), label: `Top ${n} points` }))}
        />
      </div>

      {/* Smarter AI Key Takeaway Banner */}
      {aiTakeaway && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 flex items-start gap-2.5 text-xs text-foreground/90 shadow-2xs leading-relaxed">
          <Sparkles className="size-4 text-primary shrink-0 mt-0.5" />
          <div>
            <span className="font-extrabold text-primary mr-1">AI Analytical & Comparative Takeaway:</span>
            <span dangerouslySetInnerHTML={{ __html: aiTakeaway.replace(/\*\*(.*?)\*\*/g, '<strong class="text-foreground">$1</strong>') }} />
          </div>
        </div>
      )}

      {/* Visualization Canvas */}
      <div className="pt-2">
        <ExpandablePanel
          title={`Custom ${CHARTS.find((c) => c.id === type)?.label ?? "Chart"} Visualization`}
          subtitle={`${metricCol?.name ?? "Row count"}${secondaryMetricCol ? ` + ${secondaryMetricCol.name} (${type === "pie" ? "Dual Ring" : "Dual Axis"})` : ""} grouped by ${dimCol?.name ?? "Dimension"}`}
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
          {data.length === 0 ? (
            <div className="py-16 text-center text-xs text-muted-foreground">
              No data points available for the selected dimensions.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <div
                style={{
                  minWidth: fitToWidth ? "100%" : `${Math.max(100, data.length * 48)}px`,
                  height: 380,
                }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  {type === "bar" ? (
                    <BarChart data={data} margin={{ top: 20, right: secondaryMetricCol ? 40 : 20, left: 10, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} opacity={0.6} />
                      <XAxis dataKey="name" {...axis} angle={-25} textAnchor="end" interval={0} height={50} />
                      <YAxis yAxisId="left" {...axis} tickFormatter={(v) => fmt(v)} />
                      {secondaryMetricCol && (
                        <YAxis yAxisId="right" orientation="right" {...axis} tickFormatter={(v) => fmt2(v)} />
                      )}
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val: any, name: any) => [
                          name === (secondaryMetricCol?.name || "Secondary") ? fmt2(Number(val)) : fmt(Number(val)),
                          name,
                        ]}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Bar yAxisId="left" dataKey="value" name={metricCol?.name ?? "Primary"} fill="var(--color-primary)" radius={[4, 4, 0, 0]}>
                        {data.map((_, i) => (
                          <Cell key={i} fill={secondaryMetricCol ? "var(--color-primary)" : PALETTE[i % PALETTE.length]} />
                        ))}
                      </Bar>
                      {secondaryMetricCol && (
                        <Line yAxisId="right" type="monotone" dataKey="value2" name={secondaryMetricCol.name} stroke="#f59e0b" strokeWidth={3} dot={{ r: 4, fill: "#f59e0b" }} />
                      )}
                      {showBrush && !fitToWidth && data.length > 8 && (
                        <Brush dataKey="name" height={24} stroke="var(--color-primary)" fill="var(--color-surface)" />
                      )}
                    </BarChart>
                  ) : type === "line" ? (
                    <LineChart data={data} margin={{ top: 20, right: secondaryMetricCol ? 40 : 20, left: 10, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} opacity={0.6} />
                      <XAxis dataKey="name" {...axis} angle={-25} textAnchor="end" interval={0} height={50} />
                      <YAxis yAxisId="left" {...axis} tickFormatter={(v) => fmt(v)} />
                      {secondaryMetricCol && (
                        <YAxis yAxisId="right" orientation="right" {...axis} tickFormatter={(v) => fmt2(v)} />
                      )}
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val: any, name: any) => [
                          name === (secondaryMetricCol?.name || "Secondary") ? fmt2(Number(val)) : fmt(Number(val)),
                          name,
                        ]}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Line yAxisId="left" type="monotone" dataKey="value" name={metricCol?.name ?? "Primary"} stroke="var(--color-primary)" strokeWidth={2.5} dot={{ r: 3.5 }} />
                      {secondaryMetricCol && (
                        <Line yAxisId="right" type="monotone" dataKey="value2" name={secondaryMetricCol.name} stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 3.5 }} />
                      )}
                      {showBrush && !fitToWidth && data.length > 8 && (
                        <Brush dataKey="name" height={24} stroke="var(--color-primary)" fill="var(--color-surface)" />
                      )}
                    </LineChart>
                  ) : type === "area" ? (
                    <AreaChart data={data} margin={{ top: 20, right: secondaryMetricCol ? 40 : 20, left: 10, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} opacity={0.6} />
                      <XAxis dataKey="name" {...axis} angle={-25} textAnchor="end" interval={0} height={50} />
                      <YAxis yAxisId="left" {...axis} tickFormatter={(v) => fmt(v)} />
                      {secondaryMetricCol && (
                        <YAxis yAxisId="right" orientation="right" {...axis} tickFormatter={(v) => fmt2(v)} />
                      )}
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val: any, name: any) => [
                          name === (secondaryMetricCol?.name || "Secondary") ? fmt2(Number(val)) : fmt(Number(val)),
                          name,
                        ]}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Area yAxisId="left" type="monotone" dataKey="value" name={metricCol?.name ?? "Primary"} stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.25} />
                      {secondaryMetricCol && (
                        <Line yAxisId="right" type="monotone" dataKey="value2" name={secondaryMetricCol.name} stroke="#f59e0b" strokeWidth={2.5} />
                      )}
                      {showBrush && !fitToWidth && data.length > 8 && (
                        <Brush dataKey="name" height={24} stroke="var(--color-primary)" fill="var(--color-surface)" />
                      )}
                    </AreaChart>
                  ) : type === "pie" ? (
                    <PieChart>
                      {/* Outer Ring: Primary Metric */}
                      <Pie
                        data={data}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={secondaryMetricCol ? 75 : 65}
                        outerRadius={secondaryMetricCol ? 120 : 110}
                        paddingAngle={2}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      >
                        {data.map((_, i) => (
                          <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                        ))}
                      </Pie>

                      {/* Concentric Inner Ring: Secondary Metric if enabled */}
                      {secondaryMetricCol && (
                        <Pie
                          data={data}
                          dataKey="value2"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={35}
                          outerRadius={65}
                          paddingAngle={2}
                        >
                          {data.map((_, i) => (
                            <Cell key={`inner-${i}`} fill={SECONDARY_PALETTE[i % SECONDARY_PALETTE.length]} />
                          ))}
                        </Pie>
                      )}

                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val: any, name: any, item: any) => [
                          item.dataKey === "value2" ? fmt2(Number(val)) : fmt(Number(val)),
                          item.dataKey === "value2" ? `${name} (${secondaryMetricCol?.name})` : `${name} (${metricCol?.name ?? "Value"})`,
                        ]}
                      />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  ) : (
                    <ScatterChart margin={{ top: 20, right: 20, left: 10, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                      <XAxis dataKey="x" name={dimCol.name} {...axis} />
                      <YAxis dataKey="y" name={metricCol?.name ?? "Value"} {...axis} tickFormatter={(v) => fmt(v)} />
                      <ZAxis dataKey="z" range={[40, 240]} name={secondaryMetricCol?.name ?? "Radius"} />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val: any, name: any) => [
                          name === (secondaryMetricCol?.name || "Radius") ? fmt2(Number(val)) : fmt(Number(val)),
                          name,
                        ]}
                      />
                      <Scatter data={data} fill="var(--color-primary)" fillOpacity={0.75} />
                    </ScatterChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </ExpandablePanel>
      </div>
    </div>
  );
}