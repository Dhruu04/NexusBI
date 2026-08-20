import { useState, useMemo } from "react";
import {
  Table as TableIcon,
  Download,
  Filter,
  Layers,
  ArrowUpDown,
  Search,
  Sparkles,
  Calculator,
  Grid,
} from "lucide-react";
import { toast } from "sonner";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { TableProfile } from "@/lib/analyzer/types";
import { formatNumber, toNumber } from "@/lib/analyzer/analyze";

type AggType = "SUM" | "AVG" | "COUNT" | "MIN" | "MAX";

export function PivotStudio({ table }: { table: TableProfile }) {
  const categoricalCols = useMemo(
    () => table.columns.filter((c) => c.type === "text" || c.type === "date" || c.unique < 100),
    [table]
  );
  const numericCols = useMemo(() => table.columns.filter((c) => c.stats !== null), [table]);

  const [rowColIndex, setRowColIndex] = useState<number>(() => {
    return categoricalCols[0]?.index ?? 0;
  });
  const [colColIndex, setColColIndex] = useState<number | null>(() => {
    return categoricalCols.length > 1 ? categoricalCols[1]?.index : null;
  });
  const [valColIndex, setValColIndex] = useState<number>(() => {
    return numericCols[0]?.index ?? 0;
  });
  const [agg, setAgg] = useState<AggType>("SUM");
  const [search, setSearch] = useState("");

  const rowCol = table.columns.find((c) => c.index === rowColIndex) || table.columns[0];
  const colCol = colColIndex !== null ? table.columns.find((c) => c.index === colColIndex) : null;
  const valCol = table.columns.find((c) => c.index === valColIndex) || table.columns[0];

  // Compute Pivot Matrix
  const pivotData = useMemo(() => {
    if (!rowCol) return null;

    const rowKeysSet = new Set<string>();
    const colKeysSet = new Set<string>();
    const matrix: Record<string, Record<string, number[]>> = {};

    for (const r of table.rows) {
      const rKey = String(r[rowCol.index] ?? "(Blank)").trim() || "(Blank)";
      const cKey = colCol ? String(r[colCol.index] ?? "(Blank)").trim() || "(Blank)" : "Total Value";
      const val = toNumber(r[valCol?.index ?? 0]);

      rowKeysSet.add(rKey);
      colKeysSet.add(cKey);

      if (!matrix[rKey]) matrix[rKey] = {};
      if (!matrix[rKey][cKey]) matrix[rKey][cKey] = [];
      if (val !== null) {
        matrix[rKey][cKey].push(val);
      }
    }

    const rowKeys = Array.from(rowKeysSet).sort();
    const colKeys = Array.from(colKeysSet).sort();

    // Calculate aggregated value for each cell
    const calcAgg = (vals: number[] | undefined) => {
      if (!vals || vals.length === 0) return null;
      if (agg === "COUNT") return vals.length;
      if (agg === "SUM") return vals.reduce((a, b) => a + b, 0);
      if (agg === "AVG") return vals.reduce((a, b) => a + b, 0) / vals.length;
      if (agg === "MIN") return Math.min(...vals);
      if (agg === "MAX") return Math.max(...vals);
      return 0;
    };

    const rowsAgg: {
      key: string;
      cells: Record<string, number | null>;
      rowTotal: number;
    }[] = [];

    const colTotals: Record<string, number[]> = {};
    let grandTotalValues: number[] = [];

    for (const rk of rowKeys) {
      const cells: Record<string, number | null> = {};
      let rValues: number[] = [];

      for (const ck of colKeys) {
        const rawVals = matrix[rk]?.[ck] || [];
        cells[ck] = calcAgg(rawVals);
        if (rawVals.length > 0) {
          rValues.push(...rawVals);
          if (!colTotals[ck]) colTotals[ck] = [];
          colTotals[ck].push(...rawVals);
          grandTotalValues.push(...rawVals);
        }
      }

      const rowTotalVal = calcAgg(rValues) ?? 0;
      rowsAgg.push({
        key: rk,
        cells,
        rowTotal: rowTotalVal,
      });
    }

    const calculatedColTotals: Record<string, number | null> = {};
    for (const ck of colKeys) {
      calculatedColTotals[ck] = calcAgg(colTotals[ck]);
    }
    const grandTotal = calcAgg(grandTotalValues) ?? 0;

    return {
      rowKeys,
      colKeys,
      rows: rowsAgg,
      colTotals: calculatedColTotals,
      grandTotal,
    };
  }, [table, rowCol, colCol, valCol, agg]);

  const filteredRows = useMemo(() => {
    if (!pivotData) return [];
    if (!search.trim()) return pivotData.rows;
    const q = search.toLowerCase();
    return pivotData.rows.filter((r) => r.key.toLowerCase().includes(q));
  }, [pivotData, search]);

  const exportPivotCsv = () => {
    if (!pivotData) return;
    const headers = [rowCol.name, ...pivotData.colKeys, "Grand Total"].join(",");
    const rows = pivotData.rows.map((r) => {
      const cellVals = pivotData.colKeys.map((ck) => r.cells[ck] ?? "");
      return [`"${r.key.replace(/"/g, '""')}"`, ...cellVals, r.rowTotal].join(",");
    });
    const colTotalRow = [
      "Total",
      ...pivotData.colKeys.map((ck) => pivotData.colTotals[ck] ?? ""),
      pivotData.grandTotal,
    ].join(",");

    const csv = [headers, ...rows, colTotalRow].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pivot_${rowCol.name}_by_${colCol?.name || "total"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported Pivot Table to CSV");
  };

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <Grid className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Dynamic Pivot & Cross-Tabulation Studio</h2>
              <p className="text-xs text-muted-foreground">
                Multi-dimensional client-side matrix aggregation with live sub-totals and row calculations
              </p>
            </div>
          </div>

          <button
            onClick={exportPivotCsv}
            disabled={!pivotData || !pivotData.rows.length}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-all shadow-2xs disabled:opacity-40"
          >
            <Download className="size-3.5 text-primary" />
            <span>Export Matrix CSV</span>
          </button>
        </div>

        {/* Dropdown Selectors */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <TableIcon className="size-3.5 text-primary" /> Row Dimension:
            </label>
            <CustomSelect
              value={String(rowColIndex)}
              onChange={(val) => setRowColIndex(Number(val))}
              options={table.columns.map((c) => ({
                value: String(c.index),
                label: `${c.name} (${c.type})`,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Layers className="size-3.5 text-primary" /> Column Dimension:
            </label>
            <CustomSelect
              value={colColIndex === null ? "none" : String(colColIndex)}
              onChange={(val) => setColColIndex(val === "none" ? null : Number(val))}
              options={[
                { value: "none", label: "(None / Flat Aggregation)" },
                ...categoricalCols
                  .filter((c) => c.index !== rowColIndex)
                  .map((c) => ({
                    value: String(c.index),
                    label: `${c.name} (${c.type})`,
                  })),
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Calculator className="size-3.5 text-primary" /> Value Measure:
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

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <ArrowUpDown className="size-3.5 text-primary" /> Aggregation Function:
            </label>
            <CustomSelect
              value={agg}
              onChange={(val) => setAgg(val as AggType)}
              options={[
                { value: "SUM", label: "SUM (Total Sum)" },
                { value: "AVG", label: "AVG (Average Mean)" },
                { value: "COUNT", label: "COUNT (Row Volume)" },
                { value: "MIN", label: "MIN (Minimum Value)" },
                { value: "MAX", label: "MAX (Maximum Value)" },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Pivot Table Grid Container */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <span>Aggregated Matrix:</span>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
              {filteredRows.length} Rows × {(pivotData?.colKeys.length || 0) + 1} Columns
            </span>
          </div>

          {/* Search Row Filter */}
          <div className="relative w-48 sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter row dimensions..."
              className="w-full rounded-lg border border-border bg-surface-strong/60 py-1.5 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-hidden"
            />
          </div>
        </div>

        {pivotData && filteredRows.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-border max-h-[600px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead className="sticky top-0 z-20 bg-surface-strong/95 backdrop-blur-xs font-bold border-b border-border shadow-2xs">
                <tr>
                  <th className="sticky left-0 z-30 bg-surface-strong/95 px-3.5 py-2.5 text-foreground">
                    {rowCol.name}
                  </th>
                  {pivotData.colKeys.map((ck) => (
                    <th key={ck} className="px-3.5 py-2.5 text-right text-muted-foreground min-w-[100px]">
                      {ck}
                    </th>
                  ))}
                  <th className="px-3.5 py-2.5 text-right text-primary bg-primary/5 min-w-[110px]">
                    Row Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredRows.map((r, rIdx) => (
                  <tr key={r.key} className="even:bg-surface-strong/20 hover:bg-secondary/40 transition-colors">
                    <td className="sticky left-0 z-10 bg-surface px-3.5 py-2 font-bold text-foreground truncate max-w-[200px] shadow-2xs">
                      {r.key}
                    </td>
                    {pivotData.colKeys.map((ck) => {
                      const val = r.cells[ck];
                      return (
                        <td key={ck} className="px-3.5 py-2 text-right">
                          {val !== null ? (
                            <span className="text-foreground">
                              {formatNumber(val, valCol.currency)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/40">—</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-3.5 py-2 text-right font-bold text-primary bg-primary/5">
                      {formatNumber(r.rowTotal, valCol.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="sticky bottom-0 z-20 bg-surface-strong/95 backdrop-blur-xs font-bold border-t-2 border-primary/30 text-foreground">
                <tr>
                  <td className="sticky left-0 z-30 bg-surface-strong/95 px-3.5 py-2.5 font-extrabold text-foreground">
                    Grand Total ({agg})
                  </td>
                  {pivotData.colKeys.map((ck) => (
                    <td key={ck} className="px-3.5 py-2.5 text-right font-bold text-foreground">
                      {pivotData.colTotals[ck] !== null
                        ? formatNumber(pivotData.colTotals[ck]!, valCol.currency)
                        : "—"}
                    </td>
                  ))}
                  <td className="px-3.5 py-2.5 text-right font-black text-primary bg-primary/10">
                    {formatNumber(pivotData.grandTotal, valCol.currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-muted-foreground">
            No matrix results matching filter.
          </div>
        )}
      </div>
    </div>
  );
}
