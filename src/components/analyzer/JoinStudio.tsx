import { useState, useMemo } from "react";
import {
  Link2,
  Download,
  Sparkles,
  Layers,
  ArrowRight,
  Database,
  CheckCircle2,
  AlertCircle,
  Table as TableIcon,
  Merge,
} from "lucide-react";
import { toast } from "sonner";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { TableProfile, ColumnProfile, Cell } from "@/lib/analyzer/types";

type JoinType = "INNER" | "LEFT" | "FULL";

export function JoinStudio({
  tables,
  onSaveJoinedTable,
}: {
  tables: TableProfile[];
  onSaveJoinedTable?: (joined: TableProfile) => void;
}) {
  const [leftTableId, setLeftTableId] = useState<string>(tables[0]?.id || "");
  const [rightTableId, setRightTableId] = useState<string>(tables[1]?.id || tables[0]?.id || "");
  const [leftColIndex, setLeftColIndex] = useState<number>(0);
  const [rightColIndex, setRightColIndex] = useState<number>(0);
  const [joinType, setJoinType] = useState<JoinType>("INNER");

  const leftTable = tables.find((t) => t.id === leftTableId) || tables[0];
  const rightTable = tables.find((t) => t.id === rightTableId) || tables[1] || tables[0];

  // Auto-detect common join keys if available
  useMemo(() => {
    if (!leftTable || !rightTable || leftTable.id === rightTable.id) return;
    for (const lc of leftTable.columns) {
      for (const rc of rightTable.columns) {
        if (lc.name.toLowerCase() === rc.name.toLowerCase()) {
          setLeftColIndex(lc.index);
          setRightColIndex(rc.index);
          return;
        }
      }
    }
  }, [leftTable, rightTable]);

  const leftCol = leftTable?.columns.find((c) => c.index === leftColIndex) || leftTable?.columns[0];
  const rightCol = rightTable?.columns.find((c) => c.index === rightColIndex) || rightTable?.columns[0];

  // Execute Join in Memory
  const joinResult = useMemo(() => {
    if (!leftTable || !rightTable || !leftCol || !rightCol) return null;

    // Index right table rows by rightCol key
    const rightMap = new Map<string, Cell[][]>();
    for (const r of rightTable.rows) {
      const k = String(r[rightCol.index] ?? "").trim().toLowerCase();
      if (k) {
        if (!rightMap.has(k)) rightMap.set(k, []);
        rightMap.get(k)!.push(r);
      }
    }

    const mergedRows: Cell[][] = [];
    const matchedRightKeys = new Set<string>();
    let matchedLeftCount = 0;

    // Build merged columns metadata
    const mergedCols: ColumnProfile[] = [
      ...leftTable.columns.map((c) => ({ ...c, name: `${leftTable.name}.${c.name}` })),
      ...rightTable.columns
        .filter((c) => c.index !== rightCol.index)
        .map((c, i) => ({
          ...c,
          index: leftTable.columns.length + i,
          name: `${rightTable.name}.${c.name}`,
        })),
    ];

    const rightColsCountWithoutKey = rightTable.columns.length - 1;

    for (const lRow of leftTable.rows) {
      const lKey = String(lRow[leftCol.index] ?? "").trim().toLowerCase();
      const matchingRightRows = rightMap.get(lKey);

      if (matchingRightRows && matchingRightRows.length > 0) {
        matchedLeftCount++;
        matchedRightKeys.add(lKey);
        for (const rRow of matchingRightRows) {
          const rightVals = rRow.filter((_, idx) => idx !== rightCol.index);
          mergedRows.push([...lRow, ...rightVals]);
        }
      } else if (joinType === "LEFT" || joinType === "FULL") {
        const blankRight: Cell[] = new Array(rightColsCountWithoutKey).fill(null);
        mergedRows.push([...lRow, ...blankRight]);
      }
    }

    // If FULL join, append unmatched right rows
    if (joinType === "FULL") {
      const blankLeft: Cell[] = new Array(leftTable.columns.length).fill(null);
      for (const rRow of rightTable.rows) {
        const rKey = String(rRow[rightCol.index] ?? "").trim().toLowerCase();
        if (!matchedRightKeys.has(rKey)) {
          const rightVals = rRow.filter((_, idx) => idx !== rightCol.index);
          mergedRows.push([...blankLeft, ...rightVals]);
        }
      }
    }

    const matchRate = Math.round((matchedLeftCount / (leftTable.rowCount || 1)) * 100);

    return {
      rows: mergedRows,
      columns: mergedCols,
      rowCount: mergedRows.length,
      matchedLeftCount,
      matchRate,
    };
  }, [leftTable, rightTable, leftCol, rightCol, joinType]);

  const exportJoinedCsv = () => {
    if (!joinResult) return;
    const headers = joinResult.columns.map((c) => `"${c.name.replace(/"/g, '""')}"`).join(",");
    const rows = joinResult.rows.map((r) =>
      r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")
    );
    const csv = [headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `joined_${leftTable?.name}_and_${rightTable?.name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Joined Table (.csv)");
  };

  const handleSaveToSession = () => {
    if (!joinResult || !onSaveJoinedTable) return;
    const newTable: TableProfile = {
      id: `joined_${Date.now()}`,
      name: `Joined: ${leftTable.name} + ${rightTable.name}`,
      docName: leftTable.docName,
      columns: joinResult.columns,
      rows: joinResult.rows,
      rowCount: joinResult.rowCount,
      completeness: 100,
      duplicateRows: 0,
    };
    onSaveJoinedTable(newTable);
    toast.success(`Added "${newTable.name}" to active session tables`);
  };

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <Merge className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Multi-Table Smart Join & Relational Studio</h2>
              <p className="text-xs text-muted-foreground">
                Client-side relational fusion (VLOOKUP / SQL Joins) between uploaded spreadsheets and documents
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={exportJoinedCsv}
              disabled={!joinResult || !joinResult.rows.length}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-all shadow-2xs disabled:opacity-40"
            >
              <Download className="size-3.5 text-primary" />
              <span>Export Joined CSV</span>
            </button>
          </div>
        </div>

        {/* Multi-Table Warning if Only 1 Table exists */}
        {tables.length < 2 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-center gap-3 text-xs text-amber-600 dark:text-amber-400">
            <AlertCircle className="size-4 shrink-0" />
            <span>
              You currently have 1 table uploaded. Ingest an additional file or spreadsheet to join multi-table datasets. You can still test joining self-referenced tables below.
            </span>
          </div>
        )}

        {/* Join Configuration Matrix */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Database className="size-3.5 text-primary" /> Left Primary Table:
            </label>
            <CustomSelect
              value={leftTableId}
              onChange={(val) => setLeftTableId(val)}
              options={tables.map((t) => ({ value: t.id, label: `${t.name} (${t.rowCount} rows)` }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <TableIcon className="size-3.5 text-primary" /> Left Join Key:
            </label>
            <CustomSelect
              value={String(leftColIndex)}
              onChange={(val) => setLeftColIndex(Number(val))}
              options={leftTable.columns.map((c) => ({
                value: String(c.index),
                label: `${c.name} (${c.type})`,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Link2 className="size-3.5 text-primary" /> Join Type:
            </label>
            <CustomSelect
              value={joinType}
              onChange={(val) => setJoinType(val as JoinType)}
              options={[
                { value: "INNER", label: "INNER JOIN (Exact matches only)" },
                { value: "LEFT", label: "LEFT JOIN (All Left + Matching Right)" },
                { value: "FULL", label: "FULL OUTER (All rows from both)" },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Database className="size-3.5 text-primary" /> Right Foreign Table:
            </label>
            <CustomSelect
              value={rightTableId}
              onChange={(val) => setRightTableId(val)}
              options={tables.map((t) => ({ value: t.id, label: `${t.name} (${t.rowCount} rows)` }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <TableIcon className="size-3.5 text-primary" /> Right Join Key:
            </label>
            <CustomSelect
              value={String(rightColIndex)}
              onChange={(val) => setRightColIndex(Number(val))}
              options={rightTable.columns.map((c) => ({
                value: String(c.index),
                label: `${c.name} (${c.type})`,
              }))}
            />
          </div>
        </div>

        {/* Match Statistics Telemetry Bar */}
        {joinResult && (
          <div className="grid gap-3 sm:grid-cols-4 pt-2">
            <div className="rounded-xl border border-border bg-surface-strong/40 p-3">
              <div className="text-[11px] text-muted-foreground">Joined Row Volume</div>
              <div className="text-lg font-bold text-foreground mt-0.5">{joinResult.rowCount.toLocaleString()} Rows</div>
            </div>
            <div className="rounded-xl border border-border bg-surface-strong/40 p-3">
              <div className="text-[11px] text-muted-foreground">Merged Dimensions</div>
              <div className="text-lg font-bold text-foreground mt-0.5">{joinResult.columns.length} Columns</div>
            </div>
            <div className="rounded-xl border border-border bg-surface-strong/40 p-3">
              <div className="text-[11px] text-muted-foreground">Key Match Rate</div>
              <div className="text-lg font-bold text-emerald-500 mt-0.5">{joinResult.matchRate}% Matched</div>
            </div>
            <div className="rounded-xl border border-border bg-surface-strong/40 p-3 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-muted-foreground">Add to Session</div>
                <div className="text-xs font-bold text-primary mt-0.5">1-Click Integration</div>
              </div>
              {onSaveJoinedTable && (
                <button
                  onClick={handleSaveToSession}
                  className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-2xs hover:brightness-110 transition-all"
                >
                  Save Table
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Merged Wide Table Preview */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Merged Unified Schema Preview (Top 10 Rows)
        </h3>

        {joinResult && joinResult.rows.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead className="bg-surface-strong/90 font-bold border-b border-border">
                <tr>
                  {joinResult.columns.map((c, i) => (
                    <th key={i} className="px-3 py-2 truncate max-w-[160px] text-muted-foreground">
                      {c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {joinResult.rows.slice(0, 10).map((r, rIdx) => (
                  <tr key={rIdx} className="even:bg-surface-strong/20 hover:bg-secondary/40">
                    {r.map((v, cIdx) => (
                      <td key={cIdx} className="px-3 py-1.5 truncate max-w-[160px]">
                        {v === null || v === undefined ? "—" : String(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-muted-foreground">
            No joined records produced from key combination.
          </div>
        )}
      </div>
    </div>
  );
}
