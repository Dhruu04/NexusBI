import { useState, useMemo } from "react";
import {
  Filter,
  TrendingDown,
  TrendingUp,
  Download,
  BarChart3,
  Layers,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { TableProfile } from "@/lib/analyzer/types";
import { formatNumber, toNumber } from "@/lib/analyzer/analyze";

export function FunnelStudio({ table }: { table: TableProfile }) {
  const stageColumns = useMemo(() => {
    const stageKeywords = ["stage", "status", "step", "phase", "state", "pipeline", "outcome", "tier"];
    const matched = table.columns.filter((c) => {
      const nameLower = c.name.toLowerCase();
      return (
        c.type === "text" &&
        c.unique > 1 &&
        c.unique < 30 &&
        stageKeywords.some((k) => nameLower.includes(k))
      );
    });
    if (matched.length > 0) return matched;
    return table.columns.filter((c) => c.type === "text" && c.unique > 1 && c.unique < 20);
  }, [table]);

  const numericCols = useMemo(() => table.columns.filter((c) => c.stats !== null), [table]);

  const [stageColIndex, setStageColIndex] = useState<number>(() => stageColumns[0]?.index ?? 0);
  const [valColIndex, setValColIndex] = useState<number | null>(() => numericCols[0]?.index ?? null);

  const stageCol = table.columns.find((c) => c.index === stageColIndex) || table.columns[0];
  const valCol = valColIndex !== null ? table.columns.find((c) => c.index === valColIndex) : null;

  // Aggregate Funnel Stages
  const funnelStages = useMemo(() => {
    if (!stageCol) return [];

    const counts: Record<string, { count: number; sum: number }> = {};

    for (const r of table.rows) {
      const stage = String(r[stageCol.index] ?? "Unspecified").trim() || "Unspecified";
      const val = valCol ? toNumber(r[valCol.index]) || 0 : 1;

      if (!counts[stage]) counts[stage] = { count: 0, sum: 0 };
      counts[stage].count += 1;
      counts[stage].sum += val;
    }

    const items = Object.entries(counts)
      .map(([stage, stat]) => ({
        stage,
        count: stat.count,
        sum: stat.sum,
      }))
      .sort((a, b) => b.count - a.count);

    if (!items.length) return [];

    const topVolume = items[0].count;

    return items.map((item, idx) => {
      const prevCount = idx > 0 ? items[idx - 1].count : item.count;
      const stepConversion = Math.round((item.count / (prevCount || 1)) * 100);
      const overallConversion = Math.round((item.count / (topVolume || 1)) * 100);
      const dropOffCount = prevCount - item.count;

      return {
        ...item,
        stepConversion,
        overallConversion,
        dropOffCount: Math.max(0, dropOffCount),
      };
    });
  }, [table, stageCol, valCol]);

  const exportFunnelCsv = () => {
    const headers = ["Stage", "Record Volume", "Value Amount", "Step Conversion (%)", "Overall Conversion (%)", "Drop-Off Loss"].join(",");
    const rows = funnelStages.map((s) =>
      [`"${s.stage.replace(/"/g, '""')}"`, s.count, s.sum, `${s.stepConversion}%`, `${s.overallConversion}%`, s.dropOffCount].join(",")
    );
    const csv = [headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `funnel_velocity_${stageCol.name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported Funnel Velocity (.csv)");
  };

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <Filter className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Pipeline & Funnel Conversion Velocity Studio</h2>
              <p className="text-xs text-muted-foreground">
                Sequential stage-by-stage drop-off tracking, conversion velocity, and pipeline bottleneck diagnostics
              </p>
            </div>
          </div>

          <button
            onClick={exportFunnelCsv}
            disabled={!funnelStages.length}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-all shadow-2xs disabled:opacity-40"
          >
            <Download className="size-3.5 text-primary" />
            <span>Export Funnel CSV</span>
          </button>
        </div>

        {/* Dropdown Selectors */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Layers className="size-3.5 text-primary" /> Funnel Stage / Status Column:
            </label>
            <CustomSelect
              value={String(stageColIndex)}
              onChange={(val) => setStageColIndex(Number(val))}
              options={stageColumns.map((c) => ({
                value: String(c.index),
                label: `${c.name} (${c.unique} stages)`,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <BarChart3 className="size-3.5 text-primary" /> Value Measure (Optional):
            </label>
            <CustomSelect
              value={valColIndex === null ? "none" : String(valColIndex)}
              onChange={(val) => setValColIndex(val === "none" ? null : Number(val))}
              options={[
                { value: "none", label: "(Count Records Only)" },
                ...numericCols.map((c) => ({
                  value: String(c.index),
                  label: `${c.name} (${c.type})`,
                })),
              ]}
            />
          </div>
        </div>
      </div>

      {/* Visual Funnel Waterfall Stages */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Sequential Stage Conversion Waterfall
        </h3>

        <div className="space-y-3">
          {funnelStages.map((stage, idx) => {
            const widthPct = Math.max(15, stage.overallConversion);
            return (
              <div key={idx} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between text-xs font-bold gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-black">
                      {idx + 1}
                    </span>
                    <span className="text-foreground">{stage.stage}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[11px]">
                    <span className="text-foreground font-bold">{stage.count.toLocaleString()} records</span>
                    {valCol && (
                      <span className="text-primary font-semibold">{formatNumber(stage.sum, valCol.currency)}</span>
                    )}
                    <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-emerald-500 font-bold">
                      {stage.overallConversion}% of Top
                    </span>
                    {idx > 0 && stage.dropOffCount > 0 && (
                      <span className="rounded-md bg-amber-500/10 px-2 py-0.5 text-amber-500 font-bold">
                        −{stage.dropOffCount.toLocaleString()} Drop-off
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress Visual Bar */}
                <div className="h-6 w-full rounded-xl bg-surface-strong/60 overflow-hidden border border-border p-0.5">
                  <div
                    className="h-full rounded-lg bg-gradient-to-r from-primary via-cyan-500 to-indigo-500 transition-all duration-500 flex items-center justify-end pr-2 text-[10px] font-black text-white"
                    style={{ width: `${widthPct}%` }}
                  >
                    {stage.stepConversion}% step
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
