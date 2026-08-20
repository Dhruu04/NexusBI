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
  Network,
  Sparkles,
  Layers,
  Calendar,
  Activity,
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
  const [networkThreshold, setNetworkThreshold] = useState(0.25);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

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

  // Deep, Smarter AI Analytical Takeaway for Correlations & Co-Variance
  const aiCorrelationTakeaway = useMemo(() => {
    if (!pairs.length) return null;
    const topPositive = pairs.filter((p) => p.r > 0).sort((a, b) => b.r - a.r)[0];
    const topInverse = pairs.filter((p) => p.r < 0).sort((a, b) => a.r - b.r)[0];

    const findings: string[] = [];

    if (topPositive) {
      const rSq = (topPositive.r ** 2 * 100).toFixed(1);
      findings.push(
        `**${topPositive.a}** and **${topPositive.b}** exhibit a ${strength(topPositive.r)} positive correlation (r = +${topPositive.r.toFixed(3)}, R² = ${rSq}%), indicating that ${rSq}% of variance in ${topPositive.b} is directly predictable from ${topPositive.a}.`
      );
    }

    if (topInverse && Math.abs(topInverse.r) >= 0.25) {
      findings.push(
        `A key inverse relationship exists between **${topInverse.a}** and **${topInverse.b}** (r = ${topInverse.r.toFixed(3)}), highlighting a potential trade-off or counter-cyclical dynamic.`
      );
    } else {
      findings.push(`Metric dimensions maintain independent variance across remaining axes, indicating balanced orthogonal behavior without collinear redundancy.`);
    }

    return findings.join(" ");
  }, [pairs]);

  // Deep, Smarter AI Analytical Takeaway for Chronological Trajectories
  const aiTrendTakeaway = useMemo(() => {
    if (!trendList.length) return null;
    const growing = trendList.filter((t) => t.direction === "up").sort((a, b) => (b.changePct || 0) - (a.changePct || 0))[0];
    const falling = trendList.filter((t) => t.direction === "down").sort((a, b) => (a.changePct || 0) - (b.changePct || 0))[0];
    const stable = trendList.filter((t) => t.direction === "flat");

    const parts: string[] = [];

    if (growing && growing.changePct !== null) {
      parts.push(`🚀 **${growing.metric}** demonstrates the strongest secular growth (+${growing.changePct.toFixed(1)}% momentum over the recorded timeline with sustained upward slope).`);
    }

    if (falling && falling.changePct !== null) {
      parts.push(`⚠️ **${falling.metric}** exhibits downward pressure (${falling.changePct.toFixed(1)}% contraction), warranting operational review.`);
    }

    if (stable.length > 0) {
      parts.push(`**${stable.map((s) => s.metric).join(", ")}** remained steady within baseline statistical variance.`);
    }

    return parts.join(" ");
  }, [trendList]);

  // Node positions for Interactive Network Graph
  const networkNodes = useMemo(() => {
    const n = cols.length;
    const radius = 130;
    const centerX = 200;
    const centerY = 160;

    return cols.map((col, idx) => {
      const angle = (idx / n) * 2 * Math.PI - Math.PI / 2;
      return {
        id: col.name,
        index: col.index,
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
        col,
      };
    });
  }, [cols]);

  const networkEdges = useMemo(() => {
    const edges: {
      source: (typeof networkNodes)[0];
      target: (typeof networkNodes)[0];
      r: number;
      pairIdx: number;
    }[] = [];

    pairs.forEach((p, idx) => {
      if (Math.abs(p.r) >= networkThreshold) {
        const s = networkNodes.find((n) => n.id === p.a);
        const t = networkNodes.find((n) => n.id === p.b);
        if (s && t) {
          edges.push({ source: s, target: t, r: p.r, pairIdx: idx });
        }
      }
    });
    return edges;
  }, [pairs, networkNodes, networkThreshold]);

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
      {/* 1. Correlation Matrix & Force Network Graph Panel */}
      <div className="panel p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <GitCompareArrows className="size-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                Correlation Matrix & Interactive Network Graph
                <span className="rounded bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                  Pearson r
                </span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Statistical co-variance and linear regression across {cols.length} numeric dimensions.
              </p>
            </div>
          </div>
        </div>

        {/* Smarter AI Correlation Takeaway */}
        {aiCorrelationTakeaway && (
          <div className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 flex items-start gap-2.5 text-xs text-foreground/90 shadow-2xs leading-relaxed">
            <Sparkles className="size-4 text-primary shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold text-primary mr-1">AI Co-Variance & Predictability Takeaway:</span>
              <span dangerouslySetInnerHTML={{ __html: aiCorrelationTakeaway.replace(/\*\*(.*?)\*\*/g, '<strong class="text-foreground">$1</strong>') }} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Heatmap Table */}
          <div className="lg:col-span-7 overflow-x-auto rounded-xl border border-border/80 p-1">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr>
                  <th className="p-2 text-left text-muted-foreground"></th>
                  {cols.map((c) => (
                    <th key={c.index} className="p-2 text-center font-bold text-foreground">
                      <span className="block max-w-[100px] truncate" title={c.name}>
                        {c.name}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cols.map((rowCol, rIdx) => (
                  <tr key={rowCol.index}>
                    <th className="p-2 text-left font-bold text-foreground">
                      <span className="block max-w-[120px] truncate" title={rowCol.name}>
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
                          className={`p-2 text-center num font-semibold border border-border/40 cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all ${
                            isDiag ? "text-muted-foreground" : "text-foreground"
                          }`}
                          onClick={() => {
                            const pIdx = pairs.findIndex(
                              (p) => (p.a === rowCol.name && p.b === colCol.name) || (p.a === colCol.name && p.b === rowCol.name)
                            );
                            if (pIdx >= 0) setPairIdx(pIdx);
                          }}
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

          {/* Interactive Node Network Graph */}
          <div className="lg:col-span-5 rounded-2xl border border-border bg-surface-strong/40 p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Network className="size-3.5 text-primary" />
                <span>Correlation Network Graph</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <span>Threshold |r| ≥</span>
                <select
                  value={networkThreshold}
                  onChange={(e) => setNetworkThreshold(parseFloat(e.target.value))}
                  className="rounded border border-border bg-surface px-1.5 py-0.5 text-xs font-bold text-foreground"
                >
                  <option value="0.10">0.10</option>
                  <option value="0.25">0.25</option>
                  <option value="0.40">0.40</option>
                  <option value="0.60">0.60</option>
                </select>
              </div>
            </div>

            {/* SVG Force Network Canvas */}
            <div className="relative w-full h-[320px] flex items-center justify-center">
              <svg viewBox="0 0 400 320" className="w-full h-full select-none">
                {/* Edges */}
                {networkEdges.map((e, idx) => {
                  const isPos = e.r >= 0;
                  const isHovered = hoveredNode === e.source.id || hoveredNode === e.target.id;
                  const isSelected = activePair && ((activePair.a === e.source.id && activePair.b === e.target.id) || (activePair.a === e.target.id && activePair.b === e.source.id));
                  const strokeWidth = Math.max(1.5, Math.abs(e.r) * 4.5);

                  return (
                    <line
                      key={idx}
                      x1={e.source.x}
                      y1={e.source.y}
                      x2={e.target.x}
                      y2={e.target.y}
                      stroke={isSelected ? "#3b82f6" : isPos ? "#10b981" : "#f43f5e"}
                      strokeWidth={isSelected ? strokeWidth + 2 : strokeWidth}
                      strokeOpacity={isSelected ? 1 : isHovered ? 0.9 : 0.45}
                      strokeDasharray={isPos ? undefined : "4 3"}
                      className="cursor-pointer hover:stroke-primary transition-all"
                      onClick={() => setPairIdx(e.pairIdx)}
                    >
                      <title>{`${e.source.id} ↔ ${e.target.id}: r = ${e.r.toFixed(3)}`}</title>
                    </line>
                  );
                })}

                {/* Nodes */}
                {networkNodes.map((n) => {
                  const isHovered = hoveredNode === n.id;
                  const isPairActive = activePair && (activePair.a === n.id || activePair.b === n.id);

                  return (
                    <g
                      key={n.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredNode(n.id)}
                      onMouseLeave={() => setHoveredNode(null)}
                      onClick={() => {
                        const matchPairIdx = pairs.findIndex((p) => p.a === n.id || p.b === n.id);
                        if (matchPairIdx >= 0) setPairIdx(matchPairIdx);
                      }}
                    >
                      <circle
                        cx={n.x}
                        cy={n.y}
                        r={isPairActive || isHovered ? 18 : 14}
                        fill={isPairActive ? "var(--color-primary)" : "var(--color-surface)"}
                        stroke={isPairActive ? "#ffffff" : "var(--color-border)"}
                        strokeWidth={isPairActive ? 2.5 : 1.5}
                        className="transition-all shadow-md"
                      />
                      <text
                        x={n.x}
                        y={n.y + 4}
                        textAnchor="middle"
                        fill={isPairActive ? "#ffffff" : "var(--color-foreground)"}
                        fontSize={10}
                        fontWeight="bold"
                        pointerEvents="none"
                      >
                        {n.id.slice(0, 3).toUpperCase()}
                      </text>
                      <text
                        x={n.x}
                        y={n.y > 160 ? n.y + 22 : n.y - 18}
                        textAnchor="middle"
                        fill="var(--color-muted-foreground)"
                        fontSize={9}
                        fontWeight="600"
                        pointerEvents="none"
                      >
                        {n.id.length > 12 ? `${n.id.slice(0, 10)}...` : n.id}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <p className="text-[10px] text-center text-muted-foreground">
              Click any node or connection line to isolate the scatter regression pair.
            </p>
          </div>
        </div>

        {/* Scatter & Linear Regression Fit */}
        {activePair && (
          <div className="pt-4 border-t border-border/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  Linear Regression Fit: {activePair.a} vs {activePair.b}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Pearson r = <span className="font-bold text-foreground">{activePair.r.toFixed(3)}</span> ({strength(activePair.r)})
                  {reg && (
                    <> · Model: <span className="font-mono text-primary font-bold">y = {reg.slope.toFixed(3)}x + {reg.intercept.toFixed(2)}</span> (R² = {(activePair.r ** 2).toFixed(3)})</>
                  )}
                </p>
              </div>

              {pairs.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-medium">Selected Pair:</span>
                  <select
                    value={pairIdx}
                    onChange={(e) => setPairIdx(Number(e.target.value))}
                    className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-foreground shadow-2xs"
                  >
                    {pairs.map((p, idx) => (
                      <option key={`${p.a}-${p.b}`} value={idx}>
                        {p.a} × {p.b} (r = {p.r.toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="h-64 w-full">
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
          </div>
        )}
      </div>

      {/* 2. FULL INTERACTIVE TRENDS OVER TIME & CHRONOLOGICAL TRAJECTORIES WITH ZOOM & TIMELINE SCRUBBING */}
      {trendList.length > 0 && (
        <ExpandablePanel
          title="Trends Over Time & Chronological Trajectories"
          subtitle={`Aggregated from ${trendList[0]?.dateColumn}. Switch between clean monthly totals and granular points, with interactive zoom and timeline scrubbing.`}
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
            <div className="space-y-4">
              {/* Smarter AI Trend Takeaway */}
              {aiTrendTakeaway && (
                <div className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 flex items-start gap-2.5 text-xs text-foreground/90 shadow-2xs leading-relaxed">
                  <Sparkles className="size-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <span className="font-extrabold text-primary mr-1">AI Chronological Momentum & Trajectory Intelligence:</span>
                    <span dangerouslySetInnerHTML={{ __html: aiTrendTakeaway.replace(/\*\*(.*?)\*\*/g, '<strong class="text-foreground">$1</strong>') }} />
                  </div>
                </div>
              )}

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
                                stroke="var(--color-primary)"
                                strokeWidth={granularity === "granular" ? 1.8 : 3}
                                dot={granularity === "granular" ? { r: 2, fill: "var(--color-primary)" } : { r: 4, fill: "var(--color-primary)" }}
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
            </div>
          )}
        </ExpandablePanel>
      )}
    </div>
  );
}
