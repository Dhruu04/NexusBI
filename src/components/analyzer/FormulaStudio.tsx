import { useState, useMemo, useEffect } from "react";
import {
  Code2,
  Copy,
  Check,
  FileSpreadsheet,
  Database,
  Terminal,
  Sparkles,
  Play,
  Download,
  RotateCcw,
  Clock,
  Layers,
  CheckCircle2,
  AlertCircle,
  Table as TableIcon,
  ChevronRight,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import type { TableProfile, Analysis } from "@/lib/analyzer/types";
import { generateDynamicFormulas } from "@/lib/analyzer/enterpriseAnalytics";
import { executeClientSql, type SqlQueryResult } from "@/lib/analyzer/sqlEngine";
import { fmtMoney } from "@/lib/analyzer/business";

export function FormulaStudio({
  table,
  analysis,
}: {
  table: TableProfile;
  analysis?: Analysis;
}) {
  const [activeTab, setActiveTab] = useState<"sql_terminal" | "code_generator">("sql_terminal");
  const [selectedCategory, setSelectedCategory] = useState<"All" | "Excel & Sheets" | "SQL Query" | "Python Pandas">("All");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  // SQL Terminal State
  const sanitizedTableName = useMemo(() => {
    return table.name.toLowerCase().replace(/[^a-z0-9]/g, "_").replace(/^_+|_+$/g, "") || "active_table";
  }, [table.name]);

  const defaultQuery = useMemo(() => {
    const numCol = table.columns.find((c) => c.type === "number")?.name || table.columns[1]?.name || "amount";
    const catCol = table.columns.find((c) => c.type === "text")?.name || table.columns[0]?.name || "category";
    return `SELECT 
  ${catCol},
  COUNT(*) AS total_records,
  SUM(${numCol}) AS total_value,
  AVG(${numCol}) AS avg_value
FROM ${sanitizedTableName}
GROUP BY ${catCol}
ORDER BY total_value DESC
LIMIT 20;`;
  }, [sanitizedTableName, table.columns]);

  const [sqlQuery, setSqlQuery] = useState(defaultQuery);
  const [queryResult, setQueryResult] = useState<SqlQueryResult | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  // Update query when table changes
  useEffect(() => {
    setSqlQuery(defaultQuery);
    setQueryResult(null);
  }, [defaultQuery]);

  const allTables = useMemo(() => {
    return analysis?.tables?.length ? analysis.tables : [table];
  }, [analysis, table]);

  // Execute SQL
  const handleExecuteSql = () => {
    setIsExecuting(true);
    setTimeout(() => {
      try {
        const res = executeClientSql(sqlQuery, allTables);
        setQueryResult(res);
        if (res.error) {
          toast.error("SQL Execution Error", { description: res.error });
        } else {
          toast.success(`Query executed in ${res.executionMs}ms (${res.rowCount} rows)`);
        }
      } catch (err) {
        toast.error("Execution failed", { description: String(err) });
      } finally {
        setIsExecuting(false);
      }
    }, 30);
  };

  // Preset Template Queries
  const PRESET_QUERIES = useMemo(() => {
    const numCol = table.columns.find((c) => c.type === "number")?.name || "amount";
    const catCol = table.columns.find((c) => c.type === "text")?.name || "category";
    const dateCol = table.columns.find((c) => c.type === "date")?.name;

    const list = [
      {
        name: "Group & Aggregate by Category",
        query: `SELECT \n  ${catCol},\n  COUNT(*) AS record_count,\n  SUM(${numCol}) AS total_value,\n  AVG(${numCol}) AS average_val\nFROM ${sanitizedTableName}\nGROUP BY ${catCol}\nORDER BY total_value DESC;`,
      },
      {
        name: "Top 15 High-Value Transactions",
        query: `SELECT *\nFROM ${sanitizedTableName}\nORDER BY ${numCol} DESC\nLIMIT 15;`,
      },
      {
        name: "Threshold Filter (> Average Value)",
        query: `SELECT *\nFROM ${sanitizedTableName}\nWHERE ${numCol} > ${Math.round(table.columns.find((c) => c.name === numCol)?.stats?.mean || 1000)}\nORDER BY ${numCol} DESC;`,
      },
    ];

    if (dateCol) {
      list.push({
        name: "Chronological Sequence Query",
        query: `SELECT \n  ${dateCol},\n  ${catCol},\n  ${numCol}\nFROM ${sanitizedTableName}\nORDER BY ${dateCol} ASC\nLIMIT 50;`,
      });
    }

    if (allTables.length > 1) {
      const secondTable = allTables.find((t) => t.name !== table.name)!;
      const secondClean = secondTable.name.toLowerCase().replace(/[^a-z0-9]/g, "_");
      list.push({
        name: `Cross-Table JOIN (${sanitizedTableName} + ${secondClean})`,
        query: `SELECT \n  a.${catCol},\n  a.${numCol},\n  b.*\nFROM ${sanitizedTableName} AS a\nLEFT JOIN ${secondClean} AS b ON a.${catCol} = b.${secondTable.columns[0]?.name || "id"}\nLIMIT 25;`,
      });
    }

    return list;
  }, [allTables, sanitizedTableName, table]);

  // Export Results as CSV
  const handleExportCsv = () => {
    if (!queryResult || !queryResult.rows.length) return;
    const header = queryResult.columns.map((c) => `"${c.replace(/"/g, '""')}"`).join(",");
    const body = queryResult.rows
      .map((r) => r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sql_query_${sanitizedTableName}_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Query results exported to CSV");
  };

  // Code Generator Formulas
  const formulas = useMemo(() => generateDynamicFormulas(table), [table]);
  const filteredFormulas = useMemo(() => {
    if (selectedCategory === "All") return formulas;
    return formulas.filter((f) => f.category === selectedCategory);
  }, [formulas, selectedCategory]);

  const handleCopy = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIdx(idx);
    toast.success("Code copied to clipboard");
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="panel p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Database className="size-5" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
                SQL Query Engine & Formula Studio
                <span className="rounded-md bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                  In-Memory SQL
                </span>
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Run ANSI SQL queries (SELECT, GROUP BY, JOIN, HAVING) directly on table <span className="font-semibold text-foreground">{table.name}</span> in-browser with zero latency.
              </p>
            </div>
          </div>
        </div>

        {/* View Switcher Pills */}
        <div className="flex items-center gap-1 rounded-xl border border-border bg-surface-strong p-1 shadow-2xs">
          <button
            onClick={() => setActiveTab("sql_terminal")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
              activeTab === "sql_terminal"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            <Terminal className="size-3.5" />
            <span>Interactive SQL Terminal</span>
          </button>
          <button
            onClick={() => setActiveTab("code_generator")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
              activeTab === "code_generator"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            <Code2 className="size-3.5" />
            <span>Formula Generator</span>
          </button>
        </div>
      </div>

      {activeTab === "sql_terminal" ? (
        <div className="space-y-6">
          {/* Main Terminal Editor Box */}
          <div className="panel p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/60 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Terminal className="size-4 text-primary" />
                <span>SQL Query Editor</span>
                <span className="text-[11px] font-normal text-muted-foreground font-mono">
                  (Table: <span className="text-primary font-semibold">{sanitizedTableName}</span> · {table.rowCount.toLocaleString()} rows)
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSqlQuery(defaultQuery)}
                  className="flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
                  title="Reset to default query"
                >
                  <RotateCcw className="size-3.5" />
                  <span>Reset</span>
                </button>

                <button
                  onClick={handleExecuteSql}
                  disabled={isExecuting}
                  className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-xs font-extrabold text-primary-foreground shadow-lift hover:brightness-110 active:scale-95 transition-all disabled:opacity-50"
                >
                  <Play className="size-3.5 fill-current" />
                  <span>{isExecuting ? "Executing..." : "Run SQL Query (Ctrl+Enter)"}</span>
                </button>
              </div>
            </div>

            {/* Query Codearea */}
            <div className="relative rounded-xl border border-border/80 bg-neutral-950 font-mono text-xs shadow-inner">
              <textarea
                value={sqlQuery}
                onChange={(e) => setSqlQuery(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    handleExecuteSql();
                  }
                }}
                rows={7}
                placeholder="SELECT column_name, SUM(amount) FROM table_name GROUP BY column_name..."
                className="w-full bg-transparent p-4 text-emerald-400 focus:outline-none focus:ring-1 focus:ring-primary/50 resize-y leading-relaxed"
                spellCheck={false}
              />
            </div>

            {/* Quick Template Queries Bar */}
            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                <Sparkles className="size-3 text-primary" /> Ready-to-Run Query Templates:
              </p>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {PRESET_QUERIES.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => {
                      setSqlQuery(preset.query);
                      toast.info(`Loaded query: ${preset.name}`);
                    }}
                    className="shrink-0 flex items-center gap-1.5 rounded-lg border border-border/70 bg-surface px-2.5 py-1.5 text-xs font-semibold text-foreground hover:border-primary/50 hover:bg-primary/5 transition-all"
                  >
                    <ChevronRight className="size-3 text-primary" />
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Query Results Viewport */}
          {queryResult && (
            <div className="panel p-5 space-y-4 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/60 pb-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
                    <TableIcon className="size-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Query Execution Output</h3>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-2">
                      <span className="flex items-center gap-1 text-emerald-500 font-bold">
                        <Clock className="size-3" /> {queryResult.executionMs}ms
                      </span>
                      <span>·</span>
                      <span>{queryResult.rowCount.toLocaleString()} rows returned</span>
                      <span>·</span>
                      <span>{queryResult.columns.length} columns</span>
                    </p>
                  </div>
                </div>

                {queryResult.rows.length > 0 && (
                  <button
                    onClick={handleExportCsv}
                    className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-bold text-foreground hover:bg-secondary hover:border-primary/40 transition-all shadow-2xs"
                  >
                    <Download className="size-3.5" />
                    <span>Export Results (.csv)</span>
                  </button>
                )}
              </div>

              {queryResult.error ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive flex items-center gap-2.5">
                  <AlertCircle className="size-4 shrink-0" />
                  <div>
                    <p className="font-bold">SQL Error Encountered:</p>
                    <p className="font-mono mt-0.5">{queryResult.error}</p>
                  </div>
                </div>
              ) : queryResult.rows.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  Query executed successfully, but 0 matching records were returned.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border/80 max-h-96">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 bg-surface-strong border-b border-border text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground z-10">
                      <tr>
                        <th className="px-3 py-2.5 border-r border-border/40 w-12 text-center">#</th>
                        {queryResult.columns.map((col) => (
                          <th key={col} className="px-3 py-2.5 font-bold text-foreground">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40 bg-surface">
                      {queryResult.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-primary/5 transition-colors">
                          <td className="px-3 py-2 text-center text-muted-foreground font-mono text-[10px] border-r border-border/40">
                            {rIdx + 1}
                          </td>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 text-foreground font-mono truncate max-w-xs">
                              {cell !== null && cell !== undefined ? String(cell) : <span className="text-muted-foreground italic">NULL</span>}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Formula Generator Tab */
        <div className="space-y-6">
          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "All" as const, label: "All Formats", icon: Sparkles },
              { id: "Excel & Sheets" as const, label: "Excel & Sheets", icon: FileSpreadsheet },
              { id: "SQL Query" as const, label: "SQL Queries", icon: Database },
              { id: "Python Pandas" as const, label: "Python Pandas", icon: Terminal },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setSelectedCategory(id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  selectedCategory === id
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "border border-border/70 bg-surface text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFormulas.map((f, idx) => (
              <div key={idx} className="panel p-5 space-y-3 flex flex-col justify-between hover:border-primary/40 transition-all">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                      {f.category}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">{f.title}</span>
                  </div>
                  <h3 className="text-sm font-bold text-foreground">{f.explanation}</h3>
                </div>

                <div className="relative rounded-xl border border-border/80 bg-neutral-950 p-3 font-mono text-xs text-emerald-400 overflow-x-auto shadow-inner">
                  <code>{f.formula}</code>
                </div>

                <div className="flex items-center justify-end pt-1">
                  <button
                    onClick={() => handleCopy(f.formula, idx)}
                    className="flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-secondary shadow-2xs transition-all"
                  >
                    {copiedIdx === idx ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
                    <span>{copiedIdx === idx ? "Copied" : "Copy Code"}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
