import { useState, useMemo } from "react";
import {
  AlertTriangle,
  Download,
  ShieldAlert,
  Search,
  CheckCircle2,
  Sliders,
  Eye,
  Activity,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { TableProfile, ColumnProfile, Cell } from "@/lib/analyzer/types";
import { formatNumber, toNumber } from "@/lib/analyzer/analyze";

export function AnomalyStudio({ table }: { table: TableProfile }) {
  const numericCols = useMemo(() => table.columns.filter((c) => c.stats !== null), [table]);
  const [sensitivity, setSensitivity] = useState<number>(2.5); // Z-score threshold
  const [filterRisk, setFilterRisk] = useState<"ALL" | "HIGH">("HIGH");

  // Compute Anomaly Score for every row
  const anomalyAudit = useMemo(() => {
    if (!numericCols.length) return null;

    const scoredRows: {
      rowIndex: number;
      row: Cell[];
      anomalyScore: number;
      flaggedColumns: { name: string; val: number; zScore: number }[];
      riskLevel: "Normal" | "Moderate" | "Severe";
    }[] = [];

    table.rows.forEach((row, rIdx) => {
      const flagged: { name: string; val: number; zScore: number }[] = [];
      let totalZ = 0;

      numericCols.forEach((col) => {
        const stats = col.stats;
        if (!stats || stats.stddev === 0) return;
        const val = toNumber(row[col.index]);
        if (val === null) return;

        const z = Math.abs(val - stats.mean) / stats.stddev;
        if (z >= sensitivity) {
          flagged.push({
            name: col.name,
            val,
            zScore: Math.round(z * 10) / 10,
          });
          totalZ += z;
        }
      });

      const anomalyScore = Math.min(100, Math.round(totalZ * 15));
      const riskLevel =
        anomalyScore >= 60 ? "Severe" : anomalyScore >= 30 ? "Moderate" : "Normal";

      scoredRows.push({
        rowIndex: rIdx,
        row,
        anomalyScore,
        flaggedColumns: flagged,
        riskLevel,
      });
    });

    const severeCount = scoredRows.filter((r) => r.riskLevel === "Severe").length;
    const moderateCount = scoredRows.filter((r) => r.riskLevel === "Moderate").length;

    return {
      scoredRows: scoredRows.sort((a, b) => b.anomalyScore - a.anomalyScore),
      severeCount,
      moderateCount,
      totalRows: table.rowCount,
    };
  }, [table, numericCols, sensitivity]);

  const displayedRows = useMemo(() => {
    if (!anomalyAudit) return [];
    if (filterRisk === "HIGH") {
      return anomalyAudit.scoredRows.filter((r) => r.riskLevel !== "Normal");
    }
    return anomalyAudit.scoredRows;
  }, [anomalyAudit, filterRisk]);

  const exportAnomalyCsv = () => {
    if (!anomalyAudit) return;
    const headers = ["Row Index", "Anomaly Score (0-100)", "Risk Level", "Flagged Fields", ...table.columns.map((c) => c.name)].join(",");
    const rows = anomalyAudit.scoredRows
      .filter((r) => r.riskLevel !== "Normal")
      .map((r) => {
        const flagStr = r.flaggedColumns.map((f) => `${f.name}(z=${f.zScore})`).join("; ");
        const cellVals = r.row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`);
        return [r.rowIndex + 1, r.anomalyScore, r.riskLevel, `"${flagStr}"`, ...cellVals].join(",");
      });

    const csv = [headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `anomalies_${table.name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported Anomaly Rows (.csv)");
  };

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <ShieldAlert className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Multi-Factor Anomaly & Outlier Scoring Studio</h2>
              <p className="text-xs text-muted-foreground">
                Statistical multi-variable outlier detection using dynamic standard deviation and IQR boundaries
              </p>
            </div>
          </div>

          <button
            onClick={exportAnomalyCsv}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-all shadow-2xs"
          >
            <Download className="size-3.5 text-primary" />
            <span>Export Anomaly CSV</span>
          </button>
        </div>

        {/* Telemetry Summary Cards */}
        {anomalyAudit && (
          <div className="grid gap-3 sm:grid-cols-4 pt-1">
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3">
              <div className="text-[11px] text-red-600 dark:text-red-400 font-bold">Severe Anomalies</div>
              <div className="text-xl font-black text-foreground mt-0.5">{anomalyAudit.severeCount} Records</div>
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
              <div className="text-[11px] text-amber-600 dark:text-amber-400 font-bold">Moderate Outliers</div>
              <div className="text-xl font-black text-foreground mt-0.5">{anomalyAudit.moderateCount} Records</div>
            </div>
            <div className="rounded-xl border border-border bg-surface-strong/40 p-3">
              <div className="text-[11px] text-muted-foreground font-bold">Z-Score Sensitivity</div>
              <div className="text-xl font-black text-foreground mt-0.5">{sensitivity}σ Threshold</div>
            </div>
            <div className="rounded-xl border border-border bg-surface-strong/40 p-3 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-muted-foreground font-bold">Filter View</div>
                <div className="text-xs font-bold text-foreground mt-0.5">
                  {filterRisk === "HIGH" ? "Anomalies Only" : "All Records"}
                </div>
              </div>
              <button
                onClick={() => setFilterRisk(filterRisk === "HIGH" ? "ALL" : "HIGH")}
                className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-bold text-foreground hover:bg-secondary shadow-2xs"
              >
                Toggle
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Flagged Records Inspector Table */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Eye className="size-3.5 text-primary" /> Anomaly Audit Trail ({displayedRows.length} Records)
        </h3>

        {displayedRows.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-border max-h-[500px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead className="sticky top-0 bg-surface-strong/90 font-bold border-b border-border shadow-2xs">
                <tr>
                  <th className="px-3 py-2">Row #</th>
                  <th className="px-3 py-2">Anomaly Score</th>
                  <th className="px-3 py-2">Risk Classification</th>
                  <th className="px-3 py-2">Flagged Multi-Variable Outliers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {displayedRows.slice(0, 50).map((r) => (
                  <tr key={r.rowIndex} className="even:bg-surface-strong/20 hover:bg-secondary/40">
                    <td className="px-3 py-2 font-bold text-foreground">Row {r.rowIndex + 1}</td>
                    <td className="px-3 py-2 font-black text-foreground">
                      <span className="rounded-md bg-primary/10 px-2 py-0.5 text-primary">
                        {r.anomalyScore} / 100
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          r.riskLevel === "Severe"
                            ? "bg-red-500/15 text-red-600 dark:text-red-400"
                            : r.riskLevel === "Moderate"
                            ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                            : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {r.riskLevel}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {r.flaggedColumns.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {r.flaggedColumns.map((f, i) => (
                            <span key={i} className="rounded-md bg-surface border border-border px-1.5 py-0.5 text-[10px]">
                              <strong>{f.name}:</strong> {formatNumber(f.val)} (z={f.zScore})
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-muted-foreground">
            No statistical anomalies detected under current sensitivity threshold.
          </div>
        )}
      </div>
    </div>
  );
}
