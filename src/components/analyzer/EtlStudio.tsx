import { useState, useMemo } from "react";
import {
  Wand2,
  Sparkles,
  Download,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sliders,
  Scissors,
  Layers,
  ArrowRight,
  Filter,
  Eye,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { TableProfile, ColumnProfile, Cell } from "@/lib/analyzer/types";
import { formatNumber, toNumber } from "@/lib/analyzer/analyze";

type TransformAction =
  | "fill_mean"
  | "fill_zero"
  | "fill_forward"
  | "trim_whitespace"
  | "uppercase"
  | "lowercase"
  | "titlecase"
  | "deduplicate";

export function EtlStudio({
  table,
  onApplyTable,
}: {
  table: TableProfile;
  onApplyTable?: (newTable: TableProfile) => void;
}) {
  const [selectedColIndex, setSelectedColIndex] = useState<number>(0);
  const [activeActions, setActiveActions] = useState<TransformAction[]>([]);
  const [previewRowsCount, setPreviewRowsCount] = useState<number>(10);

  const selectedCol = table.columns.find((c) => c.index === selectedColIndex) || table.columns[0];

  // Perform active transformations
  const transformedResult = useMemo(() => {
    let currentRows: Cell[][] = table.rows.map((r) => [...r]);
    const currentCols: ColumnProfile[] = table.columns.map((c) => ({ ...c }));

    for (const act of activeActions) {
      if (act === "fill_mean") {
        const numCol = selectedCol;
        if (numCol && numCol.stats) {
          const meanVal = Math.round(numCol.stats.mean * 100) / 100;
          currentRows = currentRows.map((r) => {
            const v = r[numCol.index];
            if (v === null || v === undefined || v === "" || isNaN(Number(v))) {
              const newR = [...r];
              newR[numCol.index] = meanVal;
              return newR;
            }
            return r;
          });
        }
      } else if (act === "fill_zero") {
        const colIdx = selectedCol.index;
        currentRows = currentRows.map((r) => {
          const v = r[colIdx];
          if (v === null || v === undefined || v === "") {
            const newR = [...r];
            newR[colIdx] = 0;
            return newR;
          }
          return r;
        });
      } else if (act === "fill_forward") {
        const colIdx = selectedCol.index;
        let lastKnownVal: Cell = null;
        currentRows = currentRows.map((r) => {
          const v = r[colIdx];
          if (v !== null && v !== undefined && v !== "") {
            lastKnownVal = v;
            return r;
          }
          if (lastKnownVal !== null) {
            const newR = [...r];
            newR[colIdx] = lastKnownVal;
            return newR;
          }
          return r;
        });
      } else if (act === "trim_whitespace") {
        const colIdx = selectedCol.index;
        currentRows = currentRows.map((r) => {
          const v = r[colIdx];
          if (typeof v === "string") {
            const newR = [...r];
            newR[colIdx] = v.trim().replace(/\s+/g, " ");
            return newR;
          }
          return r;
        });
      } else if (act === "uppercase") {
        const colIdx = selectedCol.index;
        currentRows = currentRows.map((r) => {
          const v = r[colIdx];
          if (typeof v === "string") {
            const newR = [...r];
            newR[colIdx] = v.toUpperCase();
            return newR;
          }
          return r;
        });
      } else if (act === "lowercase") {
        const colIdx = selectedCol.index;
        currentRows = currentRows.map((r) => {
          const v = r[colIdx];
          if (typeof v === "string") {
            const newR = [...r];
            newR[colIdx] = v.toLowerCase();
            return newR;
          }
          return r;
        });
      } else if (act === "titlecase") {
        const colIdx = selectedCol.index;
        currentRows = currentRows.map((r) => {
          const v = r[colIdx];
          if (typeof v === "string") {
            const newR = [...r];
            newR[colIdx] = v
              .toLowerCase()
              .split(" ")
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(" ");
            return newR;
          }
          return r;
        });
      } else if (act === "deduplicate") {
        const seen = new Set<string>();
        const uniqueRows: Cell[][] = [];
        for (const r of currentRows) {
          const key = JSON.stringify(r);
          if (!seen.has(key)) {
            seen.add(key);
            uniqueRows.push(r);
          }
        }
        currentRows = uniqueRows;
      }
    }

    return {
      rows: currentRows,
      columns: currentCols,
      rowCount: currentRows.length,
      removedDuplicates: table.rows.length - currentRows.length,
    };
  }, [table, selectedCol, activeActions]);

  const toggleAction = (act: TransformAction) => {
    if (activeActions.includes(act)) {
      setActiveActions(activeActions.filter((a) => a !== act));
      toast.info(`Removed transformation`);
    } else {
      setActiveActions([...activeActions, act]);
      toast.success(`Applied transformation`);
    }
  };

  const exportCleanedCsv = () => {
    const headers = transformedResult.columns.map((c) => `"${c.name.replace(/"/g, '""')}"`).join(",");
    const rows = transformedResult.rows.map((r) =>
      r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")
    );
    const csv = [headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${table.name}_cleaned_etl.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Cleaned Dataset (.csv)");
  };

  const handleApplyToSession = () => {
    if (!onApplyTable) {
      toast.info("Transformed table ready for export");
      return;
    }
    const newTable: TableProfile = {
      ...table,
      id: `${table.id}_clean_${Date.now()}`,
      name: `${table.name} (Cleaned)`,
      rows: transformedResult.rows,
      rowCount: transformedResult.rowCount,
    };
    onApplyTable(newTable);
    toast.success(`Created "${newTable.name}" in active session tables`);
  };

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <Wand2 className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Smart ETL & Data Transformation Wizard</h2>
              <p className="text-xs text-muted-foreground">
                1-click missing value imputation, string normalizer, casing, and row deduplication
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveActions([])}
              disabled={!activeActions.length}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-all shadow-2xs disabled:opacity-40"
            >
              <RefreshCw className="size-3.5" />
              <span>Reset Rules</span>
            </button>

            <button
              onClick={exportCleanedCsv}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-all shadow-2xs"
            >
              <Download className="size-3.5 text-primary" />
              <span>Export Clean CSV</span>
            </button>
          </div>
        </div>

        {/* Column Target Selector */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Sliders className="size-3.5 text-primary" /> Target Transform Column:
            </label>
            <CustomSelect
              value={String(selectedColIndex)}
              onChange={(val) => setSelectedColIndex(Number(val))}
              options={table.columns.map((c) => ({
                value: String(c.index),
                label: `${c.name} (${c.type}) · ${c.missing} blanks`,
              }))}
            />
          </div>
        </div>

        {/* Transformation Recipes */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Available Transformation Recipes (Click to Toggle)
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                id: "fill_mean" as TransformAction,
                title: "Impute with Mean Avg",
                desc: "Replaces empty/null cells with computed column mean",
                disabled: selectedCol.type !== "number",
              },
              {
                id: "fill_zero" as TransformAction,
                title: "Impute with Zero (0)",
                desc: "Fills missing values with numeric 0",
                disabled: false,
              },
              {
                id: "fill_forward" as TransformAction,
                title: "Forward Fill (Carry Over)",
                desc: "Fills empty cells with the preceding row value",
                disabled: false,
              },
              {
                id: "trim_whitespace" as TransformAction,
                title: "Trim Whitespace",
                desc: "Cleans leading/trailing whitespace & redundant tabs",
                disabled: false,
              },
              {
                id: "titlecase" as TransformAction,
                title: "Convert to Title Case",
                desc: "Standardizes capitalization (e.g. John Doe)",
                disabled: selectedCol.type !== "text",
              },
              {
                id: "uppercase" as TransformAction,
                title: "Convert to UPPERCASE",
                desc: "Capitalizes all string characters",
                disabled: selectedCol.type !== "text",
              },
              {
                id: "lowercase" as TransformAction,
                title: "Convert to lowercase",
                desc: "Lowercases all string characters",
                disabled: selectedCol.type !== "text",
              },
              {
                id: "deduplicate" as TransformAction,
                title: "Remove Duplicate Rows",
                desc: "Purges identical duplicate records across table",
                disabled: false,
              },
            ].map((recipe) => {
              const active = activeActions.includes(recipe.id);
              return (
                <button
                  key={recipe.id}
                  disabled={recipe.disabled}
                  onClick={() => toggleAction(recipe.id)}
                  className={`text-left rounded-xl p-3.5 border transition-all disabled:opacity-40 ${
                    active
                      ? "border-primary bg-primary/10 shadow-2xs ring-1 ring-primary/30"
                      : "border-border bg-surface hover:bg-secondary/60"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className={active ? "text-primary" : "text-foreground"}>{recipe.title}</span>
                    {active ? <CheckCircle2 className="size-4 text-primary" /> : <Plus className="size-4 text-muted-foreground" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
                    {recipe.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Diff Preview Table */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Eye className="size-4 text-primary" />
            <span>Live Transformation Diff Preview (First {previewRowsCount} Rows):</span>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
              {activeActions.length} Active Rules
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onApplyTable && (
              <button
                onClick={handleApplyToSession}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-2xs hover:brightness-110 transition-all"
              >
                <Sparkles className="size-3.5" />
                <span>Save as Active Dataset</span>
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs border-collapse font-mono">
            <thead className="bg-surface-strong/90 font-bold border-b border-border">
              <tr>
                <th className="px-3 py-2 text-muted-foreground">#</th>
                <th className="px-3 py-2 text-muted-foreground border-r border-border/60">
                  Original: {selectedCol.name}
                </th>
                <th className="px-3 py-2 text-primary font-extrabold bg-primary/5">
                  Transformed: {selectedCol.name}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {table.rows.slice(0, previewRowsCount).map((origRow, rIdx) => {
                const origVal = origRow[selectedCol.index];
                const transVal = transformedResult.rows[rIdx]?.[selectedCol.index];
                const hasChanged = String(origVal) !== String(transVal);

                return (
                  <tr key={rIdx} className={hasChanged ? "bg-primary/5 font-bold" : "even:bg-surface-strong/20"}>
                    <td className="px-3 py-1.5 text-muted-foreground/60">{rIdx + 1}</td>
                    <td className="px-3 py-1.5 border-r border-border/60 text-muted-foreground">
                      {origVal === null || origVal === undefined ? "(Blank)" : String(origVal)}
                    </td>
                    <td className="px-3 py-1.5 text-foreground bg-primary/5">
                      <span className={hasChanged ? "text-primary font-bold" : ""}>
                        {transVal === null || transVal === undefined ? "(Blank)" : String(transVal)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
