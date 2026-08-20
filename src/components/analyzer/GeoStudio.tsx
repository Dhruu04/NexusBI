import { useState, useMemo } from "react";
import {
  Globe,
  MapPin,
  TrendingUp,
  Download,
  BarChart3,
  Layers,
  Compass,
  PieChart as PieIcon,
  Flag,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { toast } from "sonner";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { TableProfile } from "@/lib/analyzer/types";
import { formatNumber, toNumber } from "@/lib/analyzer/analyze";

const PALETTE = ["#2563eb", "#0ea5e9", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#6366f1"];

export function GeoStudio({ table }: { table: TableProfile }) {
  // Auto-detect Geo Column
  const geoColumns = useMemo(() => {
    const geoKeywords = ["country", "state", "city", "region", "territory", "location", "zip", "postal", "province", "geo", "zone", "market"];
    const matched = table.columns.filter((c) => {
      const nameLower = c.name.toLowerCase();
      return (
        c.type === "text" &&
        c.unique > 1 &&
        c.unique < 250 &&
        geoKeywords.some((k) => nameLower.includes(k))
      );
    });

    if (matched.length > 0) return matched;
    // Fallback to text columns with moderate uniqueness
    return table.columns.filter((c) => c.type === "text" && c.unique > 1 && c.unique < 100);
  }, [table]);

  const numericCols = useMemo(() => table.columns.filter((c) => c.stats !== null), [table]);

  const [geoColIndex, setGeoColIndex] = useState<number>(() => geoColumns[0]?.index ?? 0);
  const [valColIndex, setValColIndex] = useState<number>(() => numericCols[0]?.index ?? 0);

  const geoCol = table.columns.find((c) => c.index === geoColIndex) || table.columns[0];
  const valCol = table.columns.find((c) => c.index === valColIndex) || table.columns[0];

  // Aggregate Geographic Distribution
  const geoStats = useMemo(() => {
    if (!geoCol) return null;

    const counts: Record<string, { count: number; sum: number }> = {};
    let grandSum = 0;
    let grandCount = 0;

    for (const r of table.rows) {
      const loc = String(r[geoCol.index] ?? "(Unknown)").trim() || "(Unknown)";
      const val = toNumber(r[valCol?.index ?? 0]) || 0;

      if (!counts[loc]) counts[loc] = { count: 0, sum: 0 };
      counts[loc].count += 1;
      counts[loc].sum += val;
      grandSum += val;
      grandCount += 1;
    }

    const items = Object.entries(counts)
      .map(([region, stat]) => ({
        region,
        count: stat.count,
        sum: stat.sum,
        avg: stat.count > 0 ? stat.sum / stat.count : 0,
        sharePct: grandSum > 0 ? Math.round((stat.sum / grandSum) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.sum - a.sum);

    const topRegionsChart = items.slice(0, 10).map((it) => ({
      name: it.region,
      value: Math.round(it.sum),
      count: it.count,
    }));

    return {
      items,
      topRegionsChart,
      grandSum,
      grandCount,
      uniqueLocations: items.length,
    };
  }, [table, geoCol, valCol]);

  const exportGeoCsv = () => {
    if (!geoStats) return;
    const headers = [geoCol.name, "Total Value", "Average Value", "Record Count", "Share of Total (%)"].join(",");
    const rows = geoStats.items.map((it) =>
      [`"${it.region.replace(/"/g, '""')}"`, it.sum, Math.round(it.avg * 100) / 100, it.count, `${it.sharePct}%`].join(",")
    );
    const csv = [headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `geo_analysis_${geoCol.name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported Regional Analysis (.csv)");
  };

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <Globe className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Geospatial & Regional Intelligence Studio</h2>
              <p className="text-xs text-muted-foreground">
                Automatic location field extraction, territorial concentration, and regional performance benchmarks
              </p>
            </div>
          </div>

          <button
            onClick={exportGeoCsv}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-all shadow-2xs"
          >
            <Download className="size-3.5 text-primary" />
            <span>Export Regional CSV</span>
          </button>
        </div>

        {/* Dropdown Selectors */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <MapPin className="size-3.5 text-primary" /> Geographic Dimension Column:
            </label>
            <CustomSelect
              value={String(geoColIndex)}
              onChange={(val) => setGeoColIndex(Number(val))}
              options={geoColumns.map((c) => ({
                value: String(c.index),
                label: `${c.name} (${c.unique} locations)`,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <TrendingUp className="size-3.5 text-primary" /> Value / Revenue Measure:
            </label>
            <CustomSelect
              value={String(valColIndex)}
              onChange={(val) => setValColIndex(Number(val))}
              options={table.columns.map((c) => ({
                value: String(c.index),
                label: `${c.name} (${c.type})`,
              }))}
            />
          </div>
        </div>
      </div>

      {/* Visual Regional Analytics Cards */}
      {geoStats && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Top Regions Bar Chart */}
          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <BarChart3 className="size-3.5 text-primary" /> Top 10 Territories by {valCol.name}
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={geoStats.topRegionsChart} margin={{ top: 10, right: 10, left: 10, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#888888" opacity={0.2} />
                  <XAxis dataKey="name" stroke="#888888" fontSize={10} interval={0} angle={-15} textAnchor="end" />
                  <YAxis stroke="#888888" fontSize={10} tickFormatter={(v) => formatNumber(v)} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {geoStats.topRegionsChart.map((_, i) => (
                      <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Regional Market Share Donut Chart */}
          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <PieIcon className="size-3.5 text-primary" /> Territorial Market Concentration Share
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={geoStats.topRegionsChart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={45}
                    paddingAngle={3}
                  >
                    {geoStats.topRegionsChart.map((_, i) => (
                      <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Regional Performance Matrix Table */}
      {geoStats && (
        <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Geographic Performance Matrix ({geoStats.uniqueLocations} Unique Locations)
            </h3>
            <span className="text-[10px] font-mono text-muted-foreground">
              Total Volume: {formatNumber(geoStats.grandSum, valCol.currency)}
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border max-h-96 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead className="sticky top-0 bg-surface-strong/90 font-bold border-b border-border shadow-2xs">
                <tr>
                  <th className="px-3.5 py-2">Territory / Location</th>
                  <th className="px-3.5 py-2 text-right">Total Value</th>
                  <th className="px-3.5 py-2 text-right">Average / Record</th>
                  <th className="px-3.5 py-2 text-right">Volume</th>
                  <th className="px-3.5 py-2 text-right">Share of Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {geoStats.items.map((it, idx) => (
                  <tr key={idx} className="even:bg-surface-strong/20 hover:bg-secondary/40">
                    <td className="px-3.5 py-2 font-bold text-foreground flex items-center gap-1.5">
                      <Flag className="size-3 text-primary" />
                      <span>{it.region}</span>
                    </td>
                    <td className="px-3.5 py-2 text-right font-bold text-primary">
                      {formatNumber(it.sum, valCol.currency)}
                    </td>
                    <td className="px-3.5 py-2 text-right text-muted-foreground">
                      {formatNumber(it.avg, valCol.currency)}
                    </td>
                    <td className="px-3.5 py-2 text-right text-muted-foreground">
                      {it.count.toLocaleString()}
                    </td>
                    <td className="px-3.5 py-2 text-right font-bold text-foreground">
                      {it.sharePct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
