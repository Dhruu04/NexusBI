import { useState, useMemo } from "react";
import {
  Calculator,
  Plus,
  Sparkles,
  Download,
  CheckCircle2,
  AlertCircle,
  Layers,
  ArrowRight,
  Eye,
  Sliders,
} from "lucide-react";
import { toast } from "sonner";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { TableProfile, ColumnProfile, Cell } from "@/lib/analyzer/types";
import { toNumber } from "@/lib/analyzer/analyze";

type FormulaMode = "arithmetic" | "scale" | "concat" | "conditional";
type ArithOp = "add" | "sub" | "mul" | "div";

export function CalculatedColumnStudio({
  table,
  onAddCalculatedColumn,
}: {
  table: TableProfile;
  onAddCalculatedColumn?: (newTable: TableProfile) => void;
}) {
  const [colName, setColName] = useState<string>("Calculated_Metric");
  const [mode, setMode] = useState<FormulaMode>("arithmetic");
  
  const [leftColIndex, setLeftColIndex] = useState<number>(0);
  const [rightColIndex, setRightColIndex] = useState<number>(table.columns.length > 1 ? 1 : 0);
  const [arithOp, setArithOp] = useState<ArithOp>("sub");
  const [scaleMultiplier, setScaleMultiplier] = useState<number>(1.2);
  const [thresholdVal, setThresholdVal] = useState<number>(100);
  const [ifHighLabel, setIfHighLabel] = useState<string>("High Priority");
  const [ifLowLabel, setIfLowLabel] = useState<string>("Standard");

  const leftCol = table.columns.find((c) => c.index === leftColIndex) || table.columns[0];
  const rightCol = table.columns.find((c) => c.index === rightColIndex) || table.columns[0];

  // Compute calculated values
  const computedValues: Cell[] = useMemo(() => {
    return table.rows.map((row) => {
      const vLeft = row[leftCol.index];
      const vRight = row[rightCol.index];

      if (mode === "arithmetic") {
        const n1 = toNumber(vLeft);
        const n2 = toNumber(vRight);
        if (n1 === null || n2 === null) return null;
        if (arithOp === "add") return Math.round((n1 + n2) * 100) / 100;
        if (arithOp === "sub") return Math.round((n1 - n2) * 100) / 100;
        if (arithOp === "mul") return Math.round((n1 * n2) * 100) / 100;
        if (arithOp === "div") return n2 !== 0 ? Math.round((n1 / n2) * 100) / 100 : null;
      } else if (mode === "scale") {
        const n1 = toNumber(vLeft);
        if (n1 === null) return null;
        return Math.round(n1 * scaleMultiplier * 100) / 100;
      } else if (mode === "concat") {
        const s1 = String(vLeft ?? "").trim();
        const s2 = String(vRight ?? "").trim();
        return `${s1} ${s2}`.trim();
      } else if (mode === "conditional") {
        const n1 = toNumber(vLeft);
        if (n1 === null) return ifLowLabel;
        return n1 >= thresholdVal ? ifHighLabel : ifLowLabel;
      }
      return null;
    });
  }, [table, leftCol, rightCol, mode, arithOp, scaleMultiplier, thresholdVal, ifHighLabel, ifLowLabel]);

  const handleApply = () => {
    if (!colName.trim()) {
      toast.error("Please provide a column name");
      return;
    }

    const isNumeric = mode === "arithmetic" || mode === "scale";
    const numValues = computedValues.map((v) => (typeof v === "number" ? v : 0));
    const filledCount = computedValues.filter((v) => v !== null && v !== "").length;

    const newColumn: ColumnProfile = {
      name: colName.trim(),
      index: table.columns.length,
      type: isNumeric ? "number" : "text",
      filled: filledCount,
      missing: table.rowCount - filledCount,
      unique: new Set(computedValues.map(String)).size,
      values: computedValues,
      stats: isNumeric
        ? {
            count: numValues.length,
            sum: numValues.reduce((a, b) => a + b, 0),
            mean: numValues.length ? numValues.reduce((a, b) => a + b, 0) / numValues.length : 0,
            median: numValues[Math.floor(numValues.length / 2)] || 0,
            min: Math.min(...numValues),
            max: Math.max(...numValues),
            stddev: 1,
            p25: Math.min(...numValues),
            p75: Math.max(...numValues),
            negatives: numValues.filter((v) => v < 0).length,
            outliers: [],
          }
        : undefined,
      top: [],
    };

    const newRows: Cell[][] = table.rows.map((row, idx) => [...row, computedValues[idx]]);

    const updatedTable: TableProfile = {
      ...table,
      columns: [...table.columns, newColumn],
      rows: newRows,
      rowCount: newRows.length,
    };

    if (onAddCalculatedColumn) {
      onAddCalculatedColumn(updatedTable);
    }
    toast.success(`Calculated column "${colName}" appended to active dataset`);
  };

  const exportWithCalcCsv = () => {
    const headers = [...table.columns.map((c) => c.name), colName].map((n) => `"${n.replace(/"/g, '""')}"`).join(",");
    const rows = table.rows.map((r, i) =>
      [...r, computedValues[i]].map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")
    );
    const csv = [headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${table.name}_with_${colName}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded CSV with calculated column");
  };

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <Calculator className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Calculated Column & Expression Studio</h2>
              <p className="text-xs text-muted-foreground">
                Build custom arithmetic formulas, scaling multipliers, and conditional categories in memory
              </p>
            </div>
          </div>

          <button
            onClick={exportWithCalcCsv}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-all shadow-2xs"
          >
            <Download className="size-3.5 text-primary" />
            <span>Export CSV</span>
          </button>
        </div>

        {/* Input Configuration */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground">New Column Name:</label>
            <input
              type="text"
              value={colName}
              onChange={(e) => setColName(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface-strong/60 px-3 py-1.5 text-xs text-foreground focus:border-primary focus:outline-hidden font-bold"
              placeholder="e.g. Net_Profit_Margin"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground">Formula Category:</label>
            <CustomSelect
              value={mode}
              onChange={(val) => setMode(val as FormulaMode)}
              options={[
                { value: "arithmetic", label: "Arithmetic ([A] ± [B])" },
                { value: "scale", label: "Multiply by Constant ([A] × N)" },
                { value: "concat", label: "String Concatenation ([A] + [B])" },
                { value: "conditional", label: "Conditional (IF [A] >= N)" },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground">Primary Field [A]:</label>
            <CustomSelect
              value={String(leftColIndex)}
              onChange={(val) => setLeftColIndex(Number(val))}
              options={table.columns.map((c) => ({
                value: String(c.index),
                label: `${c.name} (${c.type})`,
              }))}
            />
          </div>

          {mode === "arithmetic" && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground">Operation & Field [B]:</label>
              <div className="flex items-center gap-1.5">
                <CustomSelect
                  value={arithOp}
                  onChange={(val) => setArithOp(val as ArithOp)}
                  options={[
                    { value: "add", label: "+" },
                    { value: "sub", label: "−" },
                    { value: "mul", label: "×" },
                    { value: "div", label: "÷" },
                  ]}
                />
                <CustomSelect
                  value={String(rightColIndex)}
                  onChange={(val) => setRightColIndex(Number(val))}
                  options={table.columns.map((c) => ({
                    value: String(c.index),
                    label: `${c.name}`,
                  }))}
                />
              </div>
            </div>
          )}

          {mode === "scale" && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground">Multiplier Value (N):</label>
              <input
                type="number"
                step="0.05"
                value={scaleMultiplier}
                onChange={(e) => setScaleMultiplier(Number(e.target.value))}
                className="w-full rounded-lg border border-border bg-surface-strong/60 px-3 py-1.5 text-xs text-foreground focus:border-primary focus:outline-hidden font-mono"
              />
            </div>
          )}

          {mode === "conditional" && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground">Threshold Value (&gt;=):</label>
              <input
                type="number"
                value={thresholdVal}
                onChange={(e) => setThresholdVal(Number(e.target.value))}
                className="w-full rounded-lg border border-border bg-surface-strong/60 px-3 py-1.5 text-xs text-foreground focus:border-primary focus:outline-hidden font-mono"
              />
            </div>
          )}
        </div>
      </div>

      {/* Live Preview & Apply */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Eye className="size-4 text-primary" />
            <span>Calculated Output Preview (First 10 Rows):</span>
          </div>

          <button
            onClick={handleApply}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground shadow-2xs hover:brightness-110 transition-all"
          >
            <Plus className="size-3.5" />
            <span>Append Column to Active Dataset</span>
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs border-collapse font-mono">
            <thead className="bg-surface-strong/90 font-bold border-b border-border">
              <tr>
                <th className="px-3 py-2 text-muted-foreground">#</th>
                <th className="px-3 py-2 text-muted-foreground">[A] {leftCol.name}</th>
                {mode === "arithmetic" && <th className="px-3 py-2 text-muted-foreground">[B] {rightCol.name}</th>}
                <th className="px-3 py-2 text-primary font-extrabold bg-primary/5">
                  [Result] {colName}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {table.rows.slice(0, 10).map((row, idx) => (
                <tr key={idx} className="even:bg-surface-strong/20 hover:bg-secondary/40">
                  <td className="px-3 py-1.5 text-muted-foreground/60">{idx + 1}</td>
                  <td className="px-3 py-1.5 text-muted-foreground">{String(row[leftCol.index] ?? "—")}</td>
                  {mode === "arithmetic" && (
                    <td className="px-3 py-1.5 text-muted-foreground">{String(row[rightCol.index] ?? "—")}</td>
                  )}
                  <td className="px-3 py-1.5 font-bold text-primary bg-primary/5">
                    {computedValues[idx] !== null ? String(computedValues[idx]) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
