import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
  Legend,
  Brush,
} from "recharts";
import {
  GitCompareArrows,
  TrendingDown,
  TrendingUp,
  Minus,
  ZoomIn,
  Maximize2,
  SlidersHorizontal,
} from "lucide-react";
import { formatNumber } from "@/lib/analyzer/analyze";
import { correlations, regression, scatterPoints, trends } from "@/lib/analyzer/relations";
import type { TableProfile } from "@/lib/analyzer/types";
import { ExpandablePanel } from "@/components/ui/ExpandablePanel";

function strength(r: number) {
  const a = Math.abs(r);
  if (a >= 0.8) return "very strong";
  if (a >= 0.6) return "strong";
  if (a >= 0.4) return "moderate";
  if (a >= 0.2) return "weak";
  return "negligible";
}

function cellStyle(r: number | null) {
  if (r === null) return { background: "var(--color-surface-strong)" };
  const a = Math.min(1, Math.abs(r));
  const color = r >= 0 ? "var(--color-chart-1)" : "var(--color-warning)";
  return { background: `color-mix(in oklab, ${color} ${Math.round(a * 70)}%, transparent)` };
}

export function Relationships({ table }: { table: TableProfile }) {
  const [pairIdx, setPairIdx] = useState(0);
  const [granularity, setGranularity] = useState<"monthly" | "granular">("monthly");
  const [showBrush, setShowBrush] = useState(true);
  const [fitToWidth, setFitToWidth] = useState(true);

  const { cols, matrix, pairs } = useMemo(() => correlations(table), [table]);
  const activePair = pairs[pairIdx] ?? pairs[0];
  const pts = useMemo(
    () => (activePair ? scatterPoints(table, activePair.ai, activePair.bi) : []),
    [table, activePair],
  );
  const reg = useMemo(
    () => (pts.length >= 2 ? regression(pts) : null),
    [pts],
  );

  const trendList = useMemo(() => trends(table), [table]);

  if (cols.length < 2) {
    return (
      <div className="panel p-6 text-sm text-muted-foreground">
        Need at least 2 numeric columns to compute correlations and linear regressions.
      </div>
    );
  }

  const tooltipStyle = {
    backgroundColor: "var(--color-surface)",
    borderColor: "var(--color-border)",
    borderRadius: "10px",
    fontSize: "12px",
    color: "var(--color-foreground)",
    boxShadow: "0 10px 25px -5px rgba(0,0,0,0.3)",
  };

  const axis = {
    stroke: "var(--color-muted-foreground)",
    fontSize: 11,
    tickLine: false,
  };

  return (
    <div className="space-y-6">
      <div className="panel p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <GitCompareArrows className="size-4" />
          </span>
          <h2 className="text-base font-bold">Correlation Matrix & Scatter Regression</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="p-2 text-left text-muted-foreground"></th>
                {cols.map((c) => (
                  <th key={c.index} className="p-2 text-center font-medium text-foreground">
                    <span className="block max-w-[120px] truncate" title={c.name}>
                      {c.name}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cols.map((rowCol, rIdx) => (
                <tr key={rowCol.index}>
                  <th className="p-2 text-left font-medium text-foreground">
                    <span className="block max-w-[140px] truncate" title={rowCol.name}>
                      {rowCol.name}
                    </span>
                  </th>
                  {cols.map((colCol, cIdx) => {
                    const r = matrix[rIdx]?.[cIdx] ?? null;
                    const isDiag = rIdx === cIdx;
                    return (
                      <td
                        key={colCol.index}
                        style={cellStyle(r)}
                        className={`p-2 text-center num font-medium border border-border/40 ${
                          isDiag ? "text-muted-foreground" : "text-foreground"
                        }`}
                        title={
                          r !== null
                            ? `${rowCol.name} vs ${colCol.name}: r = ${r.toFixed(3)} (${strength(r)})`
                            : "—"
                        }
                      >
                        {r !== null ? r.toFixed(2) : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {activePair && (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div>
                <h3 className="text-sm font-semibold">
                  Scatter & Fit: {activePair.a} vs {activePair.b}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Pearson r = <span className="num font-semibold text-foreground">{activePair.r.toFixed(3)}</span> (
                  {strength(activePair.r)})
                  {reg && (
                    <>
                      {" "}· Line: <span className="num text-foreground">y = {reg.slope.toFixed(3)}x + {reg.intercept.toFixed(2)}</span>
                    </>
                  )}
                </p>
              </div>

              {pairs.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Pair:</span>
                  <select
                    value={pairIdx}
                    onChange={(e) => setPairIdx(Number(e.target.value))}
                    className="rounded-md border border-border bg-surface px-2 py-1 text-xs"
                  >
                    {pairs.map((p, idx) => (
                      <option key={`${p.a}-${p.b}`} value={idx}>
                        {p.a} × {p.b} (r={p.r.toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ left: 12, right: 12, top: 10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                  <XAxis
                    type="number"
                    dataKey="x"
                    name={activePair.a}
                    unit=""
                    {...axis}
                    label={{
                      value: activePair.a,
                      position: "bottom",
                      offset: 0,
                      fill: "var(--color-muted-foreground)",
                      fontSize: 11,
                    }}
                  />
                  <YAxis
                    type="number"
                    dataKey="y"
                    name={activePair.b}
                    unit=""
                    {...axis}
                    label={{
                      value: activePair.b,
                      angle: -90,
                      position: "left",
                      offset: 0,
                      fill: "var(--color-muted-foreground)",
                      fontSize: 11,
                    }}
                  />
                  <ZAxis range={[25, 25]} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    cursor={{ strokeDasharray: "3 3" }}
                    formatter={(v: number, name: string) => [v.toLocaleString(), name]}
                  />
                  <Scatter
                    name={`${activePair.a} vs ${activePair.b}`}
                    data={pts}
                    fill="var(--color-primary)"
                    opacity={0.7}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>

            {pairs.length > 1 && (
              <div className="mt-4 border-t border-border pt-3">
                <p className="text-xs font-semibold text-muted-foreground">Strongest Relationships</p>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {pairs.slice(0, 6).map((p, idx) => (
                    <li key={`${p.a}-${p.b}`}>
                      <button
                        onClick={() => setPairIdx(idx)}
                        className={`w-full rounded-md border p-2 text-left text-xs transition-colors ${
                          idx === pairIdx
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:bg-secondary text-foreground"
                        }`}
                      >
                        <span className="block truncate font-medium">
                          {p.a} · {p.b}
                        </span>
                        <span className="num text-muted-foreground">
                          r {p.r.toFixed(2)} — {strength(p.r)}
                          {p.r < 0 ? " inverse" : ""} link
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      {/* TRENDS OVER TIME WITH INTERACTIVE ZOOM & TIMELINE BRUSH */}
      {trendList.length > 0 && (
        <ExpandablePanel
          title="Trends Over Time & Chronological Trajectories"
          subtitle={`Aggregated from ${trendList[0]?.dateColumn}. Switch between clean monthly totals and granular all-transaction points, with interactive zoom and timeline scrubbing.`}
          actionButtons={
            <div className="flex flex-wrap items-center gap-2">
              {/* Zoom & View Width Mode */}
              <div className="flex items-center gap-1 rounded-lg border border-border bg-surface p-1">
                <button
                  onClick={() => setFitToWidth(true)}
                  className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold transition-all ${
                    fitToWidth
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  title="Fit whole chart in 1 single view"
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
                  title="Zoom into granular expanded width"
                >
                  <ZoomIn className="size-3" />
                  <span>Expanded Zoom</span>
                </button>
              </div>

              {/* Timeline Brush Toggle */}
              <button
                onClick={() => setShowBrush(!showBrush)}
                className={`flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-bold transition-all ${
                  showBrush
                    ? "bg-primary/10 text-primary border-primary/30"
                    : "bg-surface text-muted-foreground hover:text-foreground"
                }`}
                title="Toggle interactive timeline range scrubber"
              >
                <SlidersHorizontal className="size-3" />
                <span>Timeline Slider</span>
              </button>

              {/* Granularity Toggle */}
              <div className="flex items-center gap-1 rounded-lg border border-border bg-surface p-1">
                <button
                  onClick={() => setGranularity("monthly")}
                  className={`rounded px-2.5 py-1 text-xs font-bold transition-colors ${
                    granularity === "monthly"
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Monthly Totals
                </button>
                <button
                  onClick={() => setGranularity("granular")}
                  className={`rounded px-2.5 py-1 text-xs font-bold transition-colors ${
                    granularity === "granular"
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All Transactions
                </button>
              </div>
            </div>
          }
        >
          {(isExpanded) => (
            <div className={`grid gap-6 ${isExpanded ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1 lg:grid-cols-2"}`}>
              {trendList.map((t) => {
                const activePoints = granularity === "granular" ? t.granularPoints : t.points;
                const Icon =
                  t.direction === "up" ? TrendingUp : t.direction === "down" ? TrendingDown : Minus;
                const chartHeight = isExpanded ? 520 : (showBrush ? 400 : 350);
                const dynamicMinWidth = fitToWidth ? "100%" : `${Math.max(700, activePoints.length * (granularity === "granular" ? 32 : 55))}px`;

                return (
                  <div key={t.metric} className="rounded-2xl border border-border bg-surface-strong p-4 space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                      <div>
                        <p className="text-sm font-bold text-foreground">{t.metric}</p>
                        <p className="text-xs text-muted-foreground">
                          {activePoints.length} chronological points · {fitToWidth ? "Full Overview Mode" : "Scattered Zoom Mode"}
                        </p>
                      </div>
                      <span className={`num flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                        t.direction === "up"
                          ? "bg-success/10 text-success border border-success/20"
                          : t.direction === "down"
                            ? "bg-warning/10 text-warning border border-warning/20"
                            : "bg-secondary text-muted-foreground"
                      }`}>
                        <Icon className="size-3.5" />
                        {t.changePct === null ? "Stable" : `${t.changePct > 0 ? "+" : ""}${t.changePct.toFixed(1)}%`}
                      </span>
                    </div>

                    <div className="w-full overflow-x-auto no-scrollbar pb-1" style={{ height: `${chartHeight}px` }}>
                      <div style={{ width: dynamicMinWidth, height: "100%" }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={activePoints} margin={{ left: 10, right: 24, top: 15, bottom: showBrush ? 10 : 25 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} opacity={0.6} />
                            <XAxis dataKey="label" {...axis} height={36} />
                            <YAxis {...axis} width={75} tickFormatter={(v: number) => formatNumber(v)} />
                            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [formatNumber(v), t.metric]} />
                            <Legend verticalAlign="top" height={32} />
                            <Line
                              type="monotone"
                              name={t.metric}
                              dataKey="value"
                              stroke="var(--color-chart-1)"
                              strokeWidth={granularity === "granular" ? 1.8 : 3}
                              dot={granularity === "granular" ? { r: 2, fill: "var(--color-chart-1)" } : { r: 4, fill: "var(--color-chart-1)" }}
                              activeDot={{ r: 6 }}
                            />
                            {showBrush && activePoints.length > 5 && (
                              <Brush
                                dataKey="label"
                                height={28}
                                stroke="var(--color-primary)"
                                fill="var(--color-surface)"
                                travellerWidth={10}
                              />
                            )}
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ExpandablePanel>
      )}
    </div>
  );
}
