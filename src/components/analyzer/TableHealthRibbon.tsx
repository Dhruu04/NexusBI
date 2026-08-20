import { useState } from "react";
import { ShieldCheck, AlertCircle, Layers, CheckCircle2 } from "lucide-react";
import type { TableProfile, ColumnProfile } from "@/lib/analyzer/types";

export function TableHealthRibbon({ table }: { table: TableProfile }) {
  const [hoveredCol, setHoveredCol] = useState<ColumnProfile | null>(null);

  const totalCols = table.columns.length;
  const perfectCols = table.columns.filter((c) => c.missing === 0).length;
  const healthPercent = Math.round(table.completeness * 100);

  return (
    <div className="rounded-xl border border-border/80 bg-surface p-3 shadow-2xs space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="flex size-5 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Layers className="size-3" />
          </span>
          <span className="font-bold text-foreground">Column Health Ribbon</span>
          <span className="text-[11px] text-muted-foreground">
            ({perfectCols}/{totalCols} columns 100% complete)
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <span className="text-muted-foreground">Overall Health:</span>
            <span
              className={`font-bold ${
                healthPercent >= 95
                  ? "text-emerald-500"
                  : healthPercent >= 80
                  ? "text-amber-500"
                  : "text-rose-500"
              }`}
            >
              {healthPercent}%
            </span>
          </div>

          {table.duplicateRows > 0 && (
            <span className="flex items-center gap-1 text-[11px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-md">
              <AlertCircle className="size-3" /> {table.duplicateRows} Duplicate Rows
            </span>
          )}
        </div>
      </div>

      {/* Multi-segment Column Ribbon Bar */}
      <div className="relative flex h-3 w-full gap-0.5 overflow-hidden rounded-md bg-secondary/80 p-0.5">
        {table.columns.map((c) => {
          const fillRate = c.filled / (table.rowCount || 1);
          const colorClass =
            fillRate === 1
              ? "bg-emerald-500/85 hover:bg-emerald-400"
              : fillRate >= 0.8
              ? "bg-amber-500/85 hover:bg-amber-400"
              : "bg-rose-500/85 hover:bg-rose-400";

          return (
            <div
              key={c.index}
              onMouseEnter={() => setHoveredCol(c)}
              onMouseLeave={() => setHoveredCol(null)}
              className={`flex-1 transition-all cursor-pointer rounded-[2px] ${colorClass}`}
            />
          );
        })}
      </div>

      {/* Hovered Column Inspector Bar */}
      {hoveredCol ? (
        <div className="flex items-center justify-between rounded-lg bg-surface-strong px-2.5 py-1 text-[11px] font-medium text-foreground animate-in fade-in duration-100">
          <div className="flex items-center gap-2 truncate">
            <span className="font-bold text-primary">{hoveredCol.name}</span>
            <span className="rounded bg-secondary px-1.5 py-0.2 font-mono text-[10px] text-muted-foreground">
              {hoveredCol.type}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-muted-foreground shrink-0">
            <span>Filled: {Math.round((hoveredCol.filled / (table.rowCount || 1)) * 100)}%</span>
            <span>Unique: {hoveredCol.unique}</span>
            <span>Missing: {hoveredCol.missing}</span>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between text-[10px] text-muted-foreground px-1">
          <span>Hover any column segment to inspect its fill rate & cardinality</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-emerald-500" /> 100% Clean
            </span>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-amber-500" /> 80-99% Minor Nulls
            </span>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-rose-500" /> &lt;80% Missing
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
