import { useState, useMemo } from "react";
import {
  Calendar,
  Download,
  Users,
  TrendingDown,
  Sparkles,
  Layers,
  LineChart as LineChartIcon,
  Table as TableIcon,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { toast } from "sonner";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { TableProfile } from "@/lib/analyzer/types";

export function CohortRetentionStudio({ table }: { table: TableProfile }) {
  const dateColumns = useMemo(
    () => table.columns.filter((c) => c.type === "date" || c.name.toLowerCase().includes("date")),
    [table]
  );
  const idColumns = useMemo(
    () => table.columns.filter((c) => c.type === "text" || c.type === "number"),
    [table]
  );

  const [dateColIndex, setDateColIndex] = useState<number>(() => dateColumns[0]?.index ?? 0);
  const [idColIndex, setIdColIndex] = useState<number>(() => idColumns[0]?.index ?? 0);

  const dateCol = useMemo(() => {
    const found = table.columns.find((c) => c.index === dateColIndex);
    return found && (found.type === "date" || found.name.toLowerCase().includes("date"))
      ? found
      : dateColumns[0] || table.columns[0];
  }, [table, dateColIndex, dateColumns]);

  const idCol = useMemo(() => {
    const found = table.columns.find((c) => c.index === idColIndex);
    return found || idColumns[0] || table.columns[0];
  }, [table, idColIndex, idColumns]);

  // Calculate Triangular Cohort Retention Matrix
  const cohortMatrix = useMemo(() => {
    if (!dateCol || !idCol) return null;

    // Group activity by customer & month
    const customerCohorts = new Map<string, string>();
    const customerActiveMonths = new Map<string, Set<string>>();
    const allMonthsSet = new Set<string>();

    for (const r of table.rows) {
      const rawDate = String(r[dateCol.index] ?? "");
      const cid = String(r[idCol.index] ?? "").trim();
      if (!cid || !rawDate) continue;

      // Extract YYYY-MM
      const d = new Date(rawDate);
      const mKey = isNaN(d.getTime())
        ? rawDate.slice(0, 7)
        : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

      if (mKey.length >= 7) {
        allMonthsSet.add(mKey);
        if (!customerCohorts.has(cid) || mKey < customerCohorts.get(cid)!) {
          customerCohorts.set(cid, mKey);
        }
        if (!customerActiveMonths.has(cid)) customerActiveMonths.set(cid, new Set());
        customerActiveMonths.get(cid)!.add(mKey);
      }
    }

    const sortedMonths = Array.from(allMonthsSet).sort().slice(0, 8);
    if (!sortedMonths.length) return null;

    // Build Cohort Buckets
    const cohorts: {
      cohort: string;
      size: number;
      retentionPct: (number | null)[];
    }[] = [];

    sortedMonths.forEach((cMonth, cIdx) => {
      const cohortCustomers = Array.from(customerCohorts.entries())
        .filter(([_, firstM]) => firstM === cMonth)
        .map(([cid]) => cid);

      const size = cohortCustomers.length || 1;
      const retentionPct: (number | null)[] = [];

      for (let offset = 0; offset <= 6; offset++) {
        const targetMIdx = cIdx + offset;
        if (targetMIdx >= sortedMonths.length) {
          retentionPct.push(null);
          continue;
        }
        const targetMonth = sortedMonths[targetMIdx];
        const activeCount = cohortCustomers.filter((cid) =>
          customerActiveMonths.get(cid)?.has(targetMonth)
        ).length;

        retentionPct.push(Math.round((activeCount / size) * 100));
      }

      cohorts.push({
        cohort: cMonth,
        size,
        retentionPct,
      });
    });

    // Chart Lines Data
    const chartLinesData = [0, 1, 2, 3, 4, 5, 6].map((m) => {
      const point: Record<string, number | string | null> = { month: `M+${m}` };
      cohorts.forEach((c) => {
        point[c.cohort] = c.retentionPct[m] ?? null;
      });
      return point;
    });

    return {
      cohorts,
      chartLinesData,
      sortedMonths,
    };
  }, [table, dateCol, idCol]);

  const getHeatBg = (pct: number | null) => {
    if (pct === null) return "bg-transparent";
    if (pct >= 80) return "bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 font-extrabold";
    if (pct >= 50) return "bg-primary/20 text-primary font-bold";
    if (pct >= 25) return "bg-primary/10 text-primary font-medium";
    if (pct > 0) return "bg-amber-500/15 text-amber-600 dark:text-amber-400";
    return "bg-slate-500/10 text-muted-foreground";
  };

  const exportCohortCsv = () => {
    if (!cohortMatrix) return;
    const headers = ["Cohort Month", "Cohort Size", "M0 (%)", "M1 (%)", "M2 (%)", "M3 (%)", "M4 (%)", "M5 (%)", "M6 (%)"].join(",");
    const rows = cohortMatrix.cohorts.map((c) =>
      [c.cohort, c.size, ...c.retentionPct.map((v) => (v !== null ? `${v}%` : ""))].join(",")
    );
    const csv = [headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cohort_retention_${table.name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported Cohort Matrix (.csv)");
  };

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <Calendar className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Cohort Retention & Churn Decay Studio</h2>
              <p className="text-xs text-muted-foreground">
                Triangular monthly retention matrices, decay rate curves, and customer retention velocity
              </p>
            </div>
          </div>

          <button
            onClick={exportCohortCsv}
            disabled={!cohortMatrix}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-all shadow-2xs disabled:opacity-40"
          >
            <Download className="size-3.5 text-primary" />
            <span>Export Cohort CSV</span>
          </button>
        </div>

        {/* Dropdown Selectors */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Calendar className="size-3.5 text-primary" /> Date / Timestamp Field:
            </label>
            <CustomSelect
              value={String(dateColIndex)}
              onChange={(val) => setDateColIndex(Number(val))}
              options={table.columns.map((c) => ({
                value: String(c.index),
                label: `${c.name} (${c.type})`,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Users className="size-3.5 text-primary" /> Customer / Entity ID Field:
            </label>
            <CustomSelect
              value={String(idColIndex)}
              onChange={(val) => setIdColIndex(Number(val))}
              options={table.columns.map((c) => ({
                value: String(c.index),
                label: `${c.name} (${c.unique} unique)`,
              }))}
            />
          </div>
        </div>
      </div>

      {/* Triangular Retention Heatmap Table */}
      {cohortMatrix && cohortMatrix.cohorts.length > 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Monthly Triangular Cohort Retention Matrix (% Retained)
          </h3>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead className="bg-surface-strong/90 font-bold border-b border-border">
                <tr>
                  <th className="px-3 py-2 text-foreground">Cohort</th>
                  <th className="px-3 py-2 text-muted-foreground text-right">Size</th>
                  <th className="px-3 py-2 text-center text-primary">M0</th>
                  <th className="px-3 py-2 text-center">M1</th>
                  <th className="px-3 py-2 text-center">M2</th>
                  <th className="px-3 py-2 text-center">M3</th>
                  <th className="px-3 py-2 text-center">M4</th>
                  <th className="px-3 py-2 text-center">M5</th>
                  <th className="px-3 py-2 text-center">M6</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {cohortMatrix.cohorts.map((c, i) => (
                  <tr key={i} className="even:bg-surface-strong/20 hover:bg-secondary/40">
                    <td className="px-3 py-2 font-bold text-foreground">{c.cohort}</td>
                    <td className="px-3 py-2 text-right font-mono text-muted-foreground">{c.size}</td>
                    {c.retentionPct.map((pct, pIdx) => (
                      <td key={pIdx} className={`px-3 py-2 text-center ${getHeatBg(pct)}`}>
                        {pct !== null ? `${pct}%` : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center text-xs text-muted-foreground">
          Ingest a transaction dataset with customer IDs and date timestamps to compute cohort retention.
        </div>
      )}
    </div>
  );
}
