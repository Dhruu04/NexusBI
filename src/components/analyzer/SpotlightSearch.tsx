import { useState, useMemo, useDeferredValue, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Search,
  X,
  Sparkles,
  Rows3,
  Layers,
  Copy,
  Check,
  ChevronRight,
  Sliders,
  DollarSign,
  Briefcase,
  BarChart3,
  Compass,
  ArrowRight,
  TrendingUp,
  Download,
  Calculator,
  Sigma,
  Zap,
  Activity,
  Presentation,
  Mic,
  Printer,
  TableProperties,
  GitPullRequest,
  Users,
  SlidersHorizontal,
  Wand2,
  PlusSquare,
  Network,
  ShieldAlert,
  Code2,
  ShieldCheck,
  Globe,
  Database,
  ArrowUpRight,
  Bot,
} from "lucide-react";
import { toast } from "sonner";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { MarkdownRenderer } from "@/components/ui/MarkdownRenderer";
import type { Analysis, TableProfile, ColumnProfile } from "@/lib/analyzer/types";
import { toNumber } from "@/lib/analyzer/analyze";
import { fmtMoney } from "@/lib/analyzer/business";
import { synthesizeOfflineAnswer } from "@/lib/ai/groq";

export interface SearchHit {
  table: string;
  docName: string;
  rowIndex: number;
  column: string;
  value: string;
  row: string[];
  columns: string[];
}

// Math Expression Evaluator (Safe client-side math evaluator)
function evaluateMathExpression(expr: string): { result: number; expression: string } | null {
  const cleaned = expr.trim().toLowerCase();
  
  // Handle "X% of Y" pattern
  const pctOfMatch = cleaned.match(/^(\d+(\.\d+)?)\s*%\s*(?:of)\s*(\d+(\.\d+)?)$/);
  if (pctOfMatch) {
    const pct = parseFloat(pctOfMatch[1]!);
    const base = parseFloat(pctOfMatch[3]!);
    return { result: (pct / 100) * base, expression: `${pct}% of ${base.toLocaleString()}` };
  }

  // Only allow valid math characters: digits, decimal, operators, parens, spaces
  if (!/^[\d\s\+\-\*\/\^\(\)\.\%]+$/.test(cleaned)) return null;
  // Must contain at least one arithmetic operator
  if (!/[\+\-\*\/\^]/.test(cleaned)) return null;

  try {
    const sanitized = cleaned.replace(/\^/g, "**");
    const fn = new Function(`"use strict"; return (${sanitized});`);
    const val = fn();
    if (typeof val === "number" && !isNaN(val) && isFinite(val)) {
      return { result: val, expression: expr.trim() };
    }
  } catch {
    return null;
  }
  return null;
}

// Smart Semantic Field Finder
function findBestNumericColumn(table: TableProfile, hint?: string): ColumnProfile | null {
  const numeric = table.columns.filter((c) => c.type === "number" && c.stats !== null);
  if (!numeric.length) return null;

  if (hint) {
    const h = hint.toLowerCase();
    const match = numeric.find((c) => c.name.toLowerCase().includes(h));
    if (match) return match;
  }

  const priorityKeywords = ["revenue", "sales", "amount", "cost", "profit", "arr", "mrr", "spend", "value", "price", "fee", "gross", "total"];
  const excludeKeywords = ["id", "code", "zip", "year", "month", "day", "index", "phone", "rating", "score"];

  const matched = numeric.find((c) => {
    const n = c.name.toLowerCase();
    return (
      priorityKeywords.some((pk) => n.includes(pk)) &&
      !excludeKeywords.some((ek) => n === ek || n.startsWith(ek + "_") || n.endsWith("_" + ek))
    );
  });

  return matched || numeric[0] || null;
}

function highlightMulti(value: string, query: string) {
  if (!query.trim()) return value;
  const tokens = query.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return value;

  const lowerVal = value.toLowerCase();
  for (const t of tokens) {
    const i = lowerVal.indexOf(t.toLowerCase());
    if (i >= 0) {
      return (
        <>
          {value.slice(0, i)}
          <mark className="rounded bg-primary/25 px-1 py-0.5 text-foreground font-bold">
            {value.slice(i, i + t.length)}
          </mark>
          {value.slice(i + t.length)}
        </>
      );
    }
  }
  return value;
}

export function SpotlightSearch({
  analysis,
  onNavigateTab,
  isOpen: externalIsOpen,
  onOpenChange,
}: {
  analysis: Analysis | null;
  onNavigateTab?: (tabId: string) => void;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;
  const setIsOpen = (val: boolean | ((prev: boolean) => boolean)) => {
    const nextVal = typeof val === "function" ? val(isOpen) : val;
    setInternalIsOpen(nextVal);
    onOpenChange?.(nextVal);
  };

  const [query, setQuery] = useState("");
  const [selectedTable, setSelectedTable] = useState<string>("all");
  const [activeFilter, setActiveFilter] = useState<"all" | "records" | "columns" | "nav" | "calcs" | "ai">("all");
  const [selectedHit, setSelectedHit] = useState<SearchHit | null>(null);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const deferred = useDeferredValue(query);

  // Global Keyboard listener for Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape" && isOpen) {
        if (selectedHit) {
          setSelectedHit(null);
        } else {
          setIsOpen(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedHit]);

  // Lock background body scroll when search is open
  useEffect(() => {
    if (isOpen) {
      const origOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = origOverflow;
      };
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setSelectedHit(null);
    }
  }, [isOpen]);

  // Active table reference
  const currentTableObj = useMemo(() => {
    if (!analysis?.tables.length) return null;
    if (selectedTable === "all") return analysis.tables[0]!;
    return analysis.tables.find((t) => t.name === selectedTable) || analysis.tables[0]!;
  }, [analysis, selectedTable]);

  // 1. Math Calculation Skill
  const mathCalc = useMemo(() => {
    if (!deferred.trim()) return null;
    return evaluateMathExpression(deferred);
  }, [deferred]);

  // 2. On-The-Fly Aggregation & Natural Language Query Skill
  const smartAggregation = useMemo(() => {
    if (!currentTableObj || !deferred.trim()) return null;
    const q = deferred.trim().toLowerCase();

    const aggMatch = q.match(/^(sum|total|avg|average|mean|max|maximum|min|minimum|count|median)\s+([a-zA-Z0-9_\s\$]+)/i);
    if (!aggMatch) return null;

    const op = aggMatch[1]!.toLowerCase();
    const targetColHint = aggMatch[2]!.trim().toLowerCase();

    const targetCol = findBestNumericColumn(currentTableObj, targetColHint);
    if (!targetCol) return null;

    const values = currentTableObj.rows
      .map((r) => toNumber(r[targetCol.index]))
      .filter((v): v is number => v !== null);

    if (!values.length) return null;

    let computed = 0;
    let label = "Calculation";

    if (op === "sum" || op === "total") {
      computed = values.reduce((a, b) => a + b, 0);
      label = `Total Sum of ${targetCol.name}`;
    } else if (op === "avg" || op === "average" || op === "mean") {
      computed = values.reduce((a, b) => a + b, 0) / values.length;
      label = `Average (Mean) of ${targetCol.name}`;
    } else if (op === "max" || op === "maximum") {
      computed = Math.max(...values);
      label = `Maximum Peak in ${targetCol.name}`;
    } else if (op === "min" || op === "minimum") {
      computed = Math.min(...values);
      label = `Minimum Floor in ${targetCol.name}`;
    } else if (op === "count") {
      computed = values.length;
      label = `Non-Null Record Count for ${targetCol.name}`;
    } else if (op === "median") {
      const sorted = [...values].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      computed = sorted.length % 2 !== 0 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
      label = `Median (P50) of ${targetCol.name}`;
    }

    return {
      operation: op.toUpperCase(),
      column: targetCol.name,
      table: currentTableObj.name,
      result: computed,
      label,
      sampleSize: values.length,
      isCurrency: targetCol.currency,
    };
  }, [currentTableObj, deferred]);

  // 3. AI Question & Analytics Intelligence Skill
  const aiAnswer = useMemo(() => {
    if (!analysis || !deferred.trim()) return null;
    const q = deferred.trim().toLowerCase();

    const isQuestion =
      q.endsWith("?") ||
      /^(what|who|which|how|why|is|are|can|tell|summarize|explain|show|give|find|calculate|analyze|growth|opportunity|risk|kpi|overview|financial|revenue|margin|retention|churn)/i.test(q);

    if (!isQuestion) return null;

    const answerMarkdown = synthesizeOfflineAnswer(deferred.trim(), analysis, currentTableObj);
    return {
      query: deferred.trim(),
      answer: answerMarkdown,
    };
  }, [analysis, currentTableObj, deferred]);

  // 4. Multi-Keyword and Numeric Comparison Search Engine
  const recordHits = useMemo(() => {
    if (!analysis || !deferred.trim()) return [];
    const q = deferred.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);

    // Numeric comparison e.g. "> 5000"
    const numOpMatch = q.match(/^([><]=?)\s*(\d+(\.\d+)?)/);
    const numOp = numOpMatch ? numOpMatch[1] : null;
    const numTarget = numOpMatch ? parseFloat(numOpMatch[2]!) : null;

    // Key-value filter e.g. "country: Germany"
    const colFilterMatch = q.match(/^([a-zA-Z_]+)\s*:\s*(.+)/);
    const colFilterKey = colFilterMatch ? colFilterMatch[1]!.toLowerCase() : null;
    const colFilterVal = colFilterMatch ? colFilterMatch[2]!.trim().toLowerCase() : null;

    const hits: SearchHit[] = [];
    const tablesToSearch =
      selectedTable === "all"
        ? analysis.tables
        : analysis.tables.filter((t) => t.name === selectedTable);

    for (const t of tablesToSearch) {
      const names = t.columns.map((c) => c.name);
      for (let r = 0; r < t.rows.length && hits.length < 250; r++) {
        const row = t.rows[r]!;
        const rowStrings = row.map((v) => (v === null || v === undefined ? "" : String(v)));
        const rowText = rowStrings.join(" ").toLowerCase();

        let matched = false;
        let matchedCol = names[0] ?? "Column 1";
        let matchedVal = rowStrings[0] ?? "";

        if (colFilterKey && colFilterVal) {
          const colIdx = t.columns.findIndex((c) => c.name.toLowerCase().includes(colFilterKey));
          if (colIdx >= 0) {
            const cellVal = rowStrings[colIdx] ?? "";
            if (cellVal.toLowerCase().includes(colFilterVal)) {
              matched = true;
              matchedCol = names[colIdx] ?? "Column";
              matchedVal = cellVal;
            }
          }
        } else if (numOp && numTarget !== null) {
          for (let c = 0; c < row.length; c++) {
            const num = toNumber(row[c]);
            if (num !== null) {
              if (
                (numOp === ">" && num > numTarget) ||
                (numOp === ">=" && num >= numTarget) ||
                (numOp === "<" && num < numTarget) ||
                (numOp === "<=" && num <= numTarget)
              ) {
                matched = true;
                matchedCol = names[c] ?? `Column ${c + 1}`;
                matchedVal = String(num);
                break;
              }
            }
          }
        } else {
          matched = tokens.every((tok) => rowText.includes(tok));
          if (matched) {
            for (let c = 0; c < rowStrings.length; c++) {
              if (rowStrings[c].toLowerCase().includes(tokens[0] || "")) {
                matchedCol = names[c] ?? `Column ${c + 1}`;
                matchedVal = rowStrings[c];
                break;
              }
            }
          }
        }

        if (matched) {
          hits.push({
            table: t.name,
            docName: t.docName,
            rowIndex: r + 1,
            column: matchedCol,
            value: matchedVal,
            row: rowStrings,
            columns: names,
          });
        }
      }
    }
    return hits;
  }, [analysis, deferred, selectedTable]);

  // 4. Column/Field Search Hits
  const columnHits = useMemo(() => {
    if (!analysis || !deferred.trim()) return [];
    const q = deferred.toLowerCase();
    const results: { tableName: string; colName: string; type: string; count: number }[] = [];
    const tablesToSearch =
      selectedTable === "all"
        ? analysis.tables
        : analysis.tables.filter((t) => t.name === selectedTable);

    for (const t of tablesToSearch) {
      for (const c of t.columns) {
        if (c.name.toLowerCase().includes(q)) {
          results.push({
            tableName: t.name,
            colName: c.name,
            type: c.type,
            count: c.unique,
          });
        }
      }
    }
    return results;
  }, [analysis, deferred, selectedTable]);

  // 5. Complete 22-Studio Navigation Shortcuts
  const navShortcuts = useMemo(() => {
    const allStudios = [
      { id: "overview", label: "Executive Overview", category: "Executive & AI", desc: "Top metrics, heartbeat radar, and health diagnostics", icon: Sparkles, hotkey: "1" },
      { id: "cockpit", label: "Executive Cockpit", category: "Executive & AI", desc: "Custom KPI pin-board and boardroom control hub", icon: Layers, hotkey: "0" },
      { id: "slides", label: "Slide Deck Studio", category: "Executive & AI", desc: "16:9 widescreen presentation deck with PDF export", icon: Presentation, hotkey: "5" },
      { id: "audio", label: "Voice AI Briefing", category: "Executive & AI", desc: "Spoken executive audio summary and voice briefing", icon: Mic, hotkey: "6" },
      { id: "dossier", label: "PDF Dossier Report", category: "Executive & AI", desc: "Print-ready executive analytical dossier", icon: Printer, hotkey: "9" },
      { id: "ai", label: "AI Co-Pilot", category: "Executive & AI", desc: "Natural language analytical assistant and strategic advice", icon: Sparkles, hotkey: "A" },
      { id: "financial", label: "Financials & Unit Economics", category: "Business & Growth", desc: "Runway, ARR/MRR, burn rate, and gross margins", icon: DollarSign, hotkey: "4" },
      { id: "funnel", label: "Funnel Velocity", category: "Business & Growth", desc: "Multi-stage pipeline waterfall and cycle velocity", icon: GitPullRequest, hotkey: "8" },
      { id: "business", label: "RFM Cohorts", category: "Business & Growth", desc: "Customer behavioral segmentation and Pareto 80/20", icon: Users, hotkey: "B" },
      { id: "strategy", label: "SWOT Strategy", category: "Business & Growth", desc: "Strategic SWOT matrix and organizational priorities", icon: Compass, hotkey: "S" },
      { id: "predictive", label: "Forecast Trajectory", category: "Business & Growth", desc: "Predictive linear regression and Monte Carlo paths", icon: TrendingUp, hotkey: "P" },
      { id: "scenario", label: "What-If Simulator", category: "Business & Growth", desc: "Price elasticity, churn sensitivity, and simulation", icon: SlidersHorizontal, hotkey: "M" },
      { id: "geo", label: "Geospatial Intelligence", category: "Business & Growth", desc: "Global regional concentration and territory mapping", icon: Globe, hotkey: "G" },
      { id: "operations", label: "Operations Bottlenecks", category: "Business & Growth", desc: "Cycle-times, fulfillment lead time, and attribution", icon: Briefcase, hotkey: "O" },
      { id: "charts", label: "Chart Studio", category: "Visuals & Data Grid", desc: "Interactive Bar, Line, Area, Scatter, and Pie charts", icon: BarChart3, hotkey: "2" },
      { id: "tables", label: "Data Records Grid", category: "Visuals & Data Grid", desc: "Raw table explorer, column profiling, and sorting", icon: Rows3, hotkey: "3" },
      { id: "pivot", label: "Pivot Matrix", category: "Visuals & Data Grid", desc: "Multi-dimensional cross-tabulation and aggregations", icon: TableProperties, hotkey: "7" },
      { id: "distributions", label: "Distributions", category: "Visuals & Data Grid", desc: "Histogram skewness, std dev, IQR, and kurtosis", icon: Activity, hotkey: "D" },
      { id: "relations", label: "Correlations", category: "Visuals & Data Grid", desc: "Bivariate Pearson matrix and scatter regressions", icon: Sparkles, hotkey: "R" },
      { id: "etl", label: "ETL Cleanser", category: "Data Ops & Quality", desc: "Smart imputation, deduplication, and normalizer", icon: Wand2, hotkey: "E" },
      { id: "calculated", label: "Calculated Columns", category: "Data Ops & Quality", desc: "Custom arithmetic expressions and formulas", icon: PlusSquare, hotkey: "C" },
      { id: "join", label: "Table Joiner", category: "Data Ops & Quality", desc: "Multi-table relational inner and outer joins", icon: Network, hotkey: "J" },
      { id: "anomalies", label: "Anomaly Audit", category: "Data Ops & Quality", desc: "Multi-factor statistical outlier identification", icon: ShieldAlert, hotkey: "N" },
      { id: "formulas", label: "Formulas & SQL", category: "Data Ops & Quality", desc: "Automated Excel formulas, DAX measures, and ANSI SQL", icon: Code2, hotkey: "F" },
      { id: "quality", label: "Data Hygiene", category: "Data Ops & Quality", desc: "Completeness scoring and data quality audit", icon: ShieldCheck, hotkey: "Q" },
    ];

    if (!deferred.trim()) return allStudios;
    const q = deferred.toLowerCase();
    return allStudios.filter((s) => s.label.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.category.toLowerCase().includes(q));
  }, [deferred]);

  // 6. Smart Contextual KPI Summary (Calculates accurate primary measure!)
  const summary = useMemo(() => {
    if (!analysis?.tables.length || !recordHits.length) return null;

    const firstHitTable = analysis.tables.find((t) => t.name === recordHits[0]?.table) || analysis.tables[0]!;
    const primaryMetricCol = findBestNumericColumn(firstHitTable);

    let totalMetricVal = 0;
    let metricCount = 0;
    const entityCounts = new Map<string, number>();

    for (const h of recordHits) {
      if (primaryMetricCol) {
        const colIdx = h.columns.indexOf(primaryMetricCol.name);
        if (colIdx >= 0) {
          const num = toNumber(h.row[colIdx]);
          if (num !== null) {
            totalMetricVal += num;
            metricCount++;
          }
        }
      }

      const entityVal = h.row[1] || h.row[0] || "";
      if (entityVal) {
        entityCounts.set(entityVal, (entityCounts.get(entityVal) || 0) + 1);
      }
    }

    let topEntity = "—";
    let topEntityCount = 0;
    for (const [ent, count] of entityCounts) {
      if (count > topEntityCount) {
        topEntity = ent;
        topEntityCount = count;
      }
    }

    const totalDatasetRows = analysis.tables.reduce((sum, t) => sum + t.rowCount, 0);
    const matchSharePct = totalDatasetRows > 0 ? (recordHits.length / totalDatasetRows) * 100 : 0;

    return {
      matchCount: recordHits.length,
      matchSharePct,
      primaryMetricName: primaryMetricCol?.name || "Matched Measure",
      totalMetricVal,
      avgMetricVal: metricCount > 0 ? Math.round(totalMetricVal / metricCount) : 0,
      isCurrency: primaryMetricCol?.currency ?? true,
      topEntity,
      topEntityShare: recordHits.length > 0 ? Math.round((topEntityCount / recordHits.length) * 100) : 0,
    };
  }, [analysis, recordHits]);

  const copyRecordJson = (hit: SearchHit) => {
    const recordObj: Record<string, unknown> = {};
    hit.columns.forEach((col, idx) => {
      recordObj[col] = hit.row[idx] ?? null;
    });
    navigator.clipboard.writeText(JSON.stringify(recordObj, null, 2));
    setCopied(true);
    toast.success("Record copied as JSON");
    setTimeout(() => setCopied(false), 2000);
  };

  const exportMatchedCsv = () => {
    if (!recordHits.length) return;
    const headers = recordHits[0].columns.join(",");
    const rows = recordHits.map((h) => h.row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","));
    const csvContent = [headers, ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Nexus_Search_Export_${query.trim().replace(/[^a-zA-Z0-9]/g, "_") || "records"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${recordHits.length} matched records to CSV`);
  };

  return (
    <>
      {/* Header Search Bar Trigger */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 rounded-xl border border-border/80 bg-surface-strong/60 hover:bg-surface-strong px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground shadow-2xs hover:border-primary/40 transition-all w-36 sm:w-56 md:w-64 lg:w-72 justify-between"
        title="Spotlight Search & Dynamic Calculations (Ctrl + K)"
      >
        <div className="flex items-center gap-2 truncate">
          <Search className="size-3.5 text-primary shrink-0" />
          <span className="truncate text-[11px]">Search & calculate...</span>
        </div>
        <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-secondary/80 px-1.5 py-0.2 font-mono text-[9px] font-bold text-muted-foreground">
          ⌘K
        </kbd>
      </button>

      {/* Fullscreen Search & Calculation Modal using createPortal to escape all stacking contexts */}
      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-99999 flex items-start justify-center pt-8 sm:pt-14 p-3 sm:p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-150"
            onClick={() => setIsOpen(false)}
          >
            <div
              className="w-full max-w-4xl rounded-3xl border border-border/90 bg-surface text-foreground shadow-2xl overflow-hidden flex flex-col h-[85vh] max-h-[780px] animate-in zoom-in-95 duration-200 ring-1 ring-white/10 dark:ring-white/5"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top Search Input Bar */}
              <div className="flex items-center gap-3 border-b border-border/80 px-4 sm:px-5 py-3.5 bg-surface-strong/40">
                <Search className="size-5 text-primary shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type anything to search, calculate ('150 * 24'), or aggregate ('sum revenue', 'avg deal')..."
                  className="w-full bg-transparent text-sm font-semibold text-foreground placeholder:text-muted-foreground/70 focus:outline-hidden"
                />
                {query && (
                  <button
                    onClick={() => setQuery("")}
                    className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                  >
                    <X className="size-4" />
                  </button>
                )}
                <kbd
                  onClick={() => setIsOpen(false)}
                  className="cursor-pointer hidden sm:inline-flex items-center rounded border border-border bg-secondary/80 hover:bg-secondary px-2 py-0.5 font-mono text-[10px] font-bold text-muted-foreground"
                >
                  ESC
                </kbd>
              </div>

              {/* Filter Strip & Scope Dropdown */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-4 sm:px-5 py-2 bg-surface text-xs">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {[
                    { id: "all", label: `All (${recordHits.length + columnHits.length + navShortcuts.length + (mathCalc ? 1 : 0) + (smartAggregation ? 1 : 0) + (aiAnswer ? 1 : 0)})` },
                    ...(aiAnswer ? [{ id: "ai", label: "AI Answer" }] : []),
                    { id: "records", label: `Records (${recordHits.length})` },
                    { id: "calcs", label: `Calculations (${(mathCalc ? 1 : 0) + (smartAggregation ? 1 : 0)})` },
                    { id: "columns", label: `Fields (${columnHits.length})` },
                    { id: "nav", label: `Studios (${navShortcuts.length})` },
                  ].map(({ id, label }) => (
                    <button
                      key={id}
                      onClick={() => setActiveFilter(id as typeof activeFilter)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                        activeFilter === id
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {analysis && analysis.tables.length > 1 && (
                  <div className="w-40 shrink-0">
                    <CustomSelect
                      value={selectedTable}
                      onChange={setSelectedTable}
                      options={[
                        { value: "all", label: `All Tables (${analysis.tables.length})` },
                        ...analysis.tables.map((t) => ({ value: t.name, label: t.name })),
                      ]}
                    />
                  </div>
                )}
              </div>

              {/* Interactive Preset Search Chips */}
              <div className="px-4 sm:px-5 py-2 border-b border-border/40 bg-surface-strong/20 flex items-center gap-1.5 flex-wrap text-xs text-muted-foreground">
                <span className="text-[11px] font-bold flex items-center gap-1">
                  <Sparkles className="size-3 text-primary" /> Suggestions:
                </span>
                {[
                  "what is our revenue?",
                  "who is top rep?",
                  "explain retention",
                  "sum revenue",
                  "avg deal",
                  "> 50000",
                  "Closed Won",
                  "250 * 12",
                ].map((chip) => (
                  <button
                    key={chip}
                    onClick={() => setQuery(chip)}
                    className="rounded-md border border-border/60 bg-surface px-2 py-0.5 text-[11px] font-medium text-foreground hover:border-primary/40 hover:bg-primary/5 transition-all"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* DYNAMIC SMART KPI SUMMARY BAR (When query matches records) */}
              {summary && summary.matchCount > 0 && (
                <div className="px-4 sm:px-5 py-3 border-b border-border/80 bg-primary/5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left animate-in fade-in duration-150">
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Matched Volume</p>
                    <p className="text-sm font-extrabold text-foreground">
                      {summary.matchCount.toLocaleString()} <span className="text-[11px] font-normal text-muted-foreground">({summary.matchSharePct.toFixed(1)}%)</span>
                    </p>
                  </div>

                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate" title={summary.primaryMetricName}>
                      Total {summary.primaryMetricName}
                    </p>
                    <p className="text-sm font-extrabold text-primary">
                      {summary.isCurrency ? fmtMoney(summary.totalMetricVal, "$") : summary.totalMetricVal.toLocaleString()}
                    </p>
                  </div>

                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Average / Ticket</p>
                    <p className="text-sm font-extrabold text-foreground">
                      {summary.isCurrency ? fmtMoney(summary.avgMetricVal, "$") : summary.avgMetricVal.toLocaleString()}
                    </p>
                  </div>

                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Top Contribution</p>
                    <p className="text-sm font-extrabold text-foreground truncate" title={summary.topEntity}>
                      {summary.topEntity} <span className="text-[10px] text-muted-foreground">({summary.topEntityShare}%)</span>
                    </p>
                  </div>
                </div>
              )}

              {/* Scrollable Results & Discovery Hub */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {/* 1. AI Strategic Intelligence Direct Answer Card */}
                {(activeFilter === "all" || activeFilter === "ai") && aiAnswer && (
                  <div className="rounded-2xl border border-primary/40 bg-primary/5 p-4.5 space-y-3 shadow-md animate-in fade-in duration-200">
                    <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-2xs">
                          <Bot className="size-4.5" />
                        </span>
                        <div>
                          <h4 className="text-xs font-extrabold text-foreground flex items-center gap-1.5">
                            Nexus AI Direct Answer
                            <span className="rounded bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.2 text-[9px] font-bold uppercase">
                              Instant Insight
                            </span>
                          </h4>
                          <p className="text-[10px] text-muted-foreground">{currentTableObj?.name || "Active Dataset"}</p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(aiAnswer.answer);
                          toast.success("AI Answer copied to clipboard");
                        }}
                        className="flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-bold text-muted-foreground hover:text-foreground shadow-2xs"
                      >
                        <Copy className="size-3" />
                        <span>Copy</span>
                      </button>
                    </div>

                    <div className="text-xs text-foreground/90 leading-relaxed max-h-56 overflow-y-auto pr-1">
                      <MarkdownRenderer content={aiAnswer.answer} />
                    </div>

                    <div className="pt-2.5 border-t border-border/60 flex items-center justify-between">
                      <span className="text-[10px] text-muted-foreground">Need deeper multi-turn reasoning or live models?</span>
                      <button
                        onClick={() => {
                          onNavigateTab?.("ai");
                          setIsOpen(false);
                        }}
                        className="flex items-center gap-1 text-xs font-extrabold text-primary hover:underline group"
                      >
                        <span>Ask AI Co-Pilot for Deep Strategy</span>
                        <ArrowRight className="size-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. Instant Math Calculation Card */}
                {(activeFilter === "all" || activeFilter === "calcs") && mathCalc && (
                  <div className="rounded-2xl border border-primary/40 bg-primary/10 p-4 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-2xs">
                        <Calculator className="size-5" />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-primary/20 text-primary px-1.5 py-0.2 text-[10px] font-bold uppercase">
                            Math Calculation
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">{mathCalc.expression}</span>
                        </div>
                        <p className="text-xl font-black text-foreground mt-0.5 font-mono">
                          = {mathCalc.result.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(String(mathCalc.result));
                        toast.success("Calculation result copied");
                      }}
                      className="flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-bold text-foreground hover:bg-secondary"
                    >
                      <Copy className="size-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                )}

                {/* 2. Instant Natural Language Aggregation Calculation Card */}
                {(activeFilter === "all" || activeFilter === "calcs") && smartAggregation && (
                  <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-2xs">
                        <Sigma className="size-5" />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.2 text-[10px] font-bold uppercase">
                            {smartAggregation.operation} Formula
                          </span>
                          <span className="text-xs text-muted-foreground">{smartAggregation.table} · {smartAggregation.sampleSize} rows</span>
                        </div>
                        <p className="text-lg font-black text-foreground mt-0.5">
                          {smartAggregation.label}:{" "}
                          <span className="text-emerald-600 dark:text-emerald-400 font-mono">
                            {smartAggregation.isCurrency
                              ? fmtMoney(smartAggregation.result, "$")
                              : smartAggregation.result.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </span>
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(String(smartAggregation.result));
                        toast.success("Formula value copied");
                      }}
                      className="flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-bold text-foreground hover:bg-secondary"
                    >
                      <Copy className="size-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                )}

                {/* 3. Empty State Discovery Hub (When query is empty, show rich overview!) */}
                {!query.trim() && currentTableObj && (
                  <div className="space-y-4 animate-in fade-in duration-200">
                    {/* Live Dataset Telemetry Quick Bar */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="rounded-xl border border-border/80 bg-surface p-3 space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">Active Table</p>
                        <p className="text-sm font-extrabold text-foreground truncate">{currentTableObj.name}</p>
                      </div>
                      <div className="rounded-xl border border-border/80 bg-surface p-3 space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">Total Rows</p>
                        <p className="text-sm font-extrabold text-primary font-mono">{currentTableObj.rowCount.toLocaleString()}</p>
                      </div>
                      <div className="rounded-xl border border-border/80 bg-surface p-3 space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">Columns</p>
                        <p className="text-sm font-extrabold text-foreground font-mono">{currentTableObj.columns.length} fields</p>
                      </div>
                      <div className="rounded-xl border border-border/80 bg-surface p-3 space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">Total Tables</p>
                        <p className="text-sm font-extrabold text-foreground font-mono">{analysis?.tables.length || 1} available</p>
                      </div>
                    </div>

                    {/* Quick Action Commands */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Quick Calculations & Actions
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: "Sum Revenue", q: "sum revenue", icon: DollarSign, color: "text-emerald-500" },
                          { label: "Average Deal", q: "avg deal", icon: Sigma, color: "text-blue-500" },
                          { label: "High Value (> 50k)", q: "> 50000", icon: TrendingUp, color: "text-amber-500" },
                          { label: "Closed Deals", q: "Closed Won", icon: Check, color: "text-primary" },
                        ].map((act) => {
                          const Icon = act.icon;
                          return (
                            <button
                              key={act.label}
                              onClick={() => setQuery(act.q)}
                              className="flex items-center gap-2 rounded-xl border border-border/80 bg-surface p-2.5 text-left transition-all hover:border-primary/40 hover:bg-secondary group"
                            >
                              <Icon className={`size-4 ${act.color}`} />
                              <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                                {act.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Preview of Active Table Records */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                          Sample Records ({currentTableObj.name})
                        </p>
                        <span className="text-[10px] text-muted-foreground">Click any record to inspect</span>
                      </div>
                      <div className="space-y-1.5">
                        {currentTableObj.rows.slice(0, 5).map((r, rIdx) => {
                          const rowStrings = r.map((v) => (v === null || v === undefined ? "" : String(v)));
                          const hitObj: SearchHit = {
                            table: currentTableObj.name,
                            docName: currentTableObj.docName,
                            rowIndex: rIdx + 1,
                            column: currentTableObj.columns[0]?.name || "Col",
                            value: rowStrings[0] || "",
                            row: rowStrings,
                            columns: currentTableObj.columns.map((c) => c.name),
                          };
                          return (
                            <div
                              key={rIdx}
                              onClick={() => setSelectedHit(hitObj)}
                              className="cursor-pointer rounded-xl border border-border/80 bg-surface p-2.5 hover:border-primary/40 hover:bg-secondary/70 transition-all flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1 truncate">
                                {currentTableObj.columns.slice(0, 4).map((col, cIdx) => (
                                  <div key={col.name} className="truncate">
                                    <span className="text-[10px] text-muted-foreground block">{col.name}</span>
                                    <span className="font-semibold text-foreground truncate block">{rowStrings[cIdx] || "—"}</span>
                                  </div>
                                ))}
                              </div>
                              <span className="text-[10px] font-bold text-primary shrink-0 flex items-center">
                                Inspect <ChevronRight className="size-3" />
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. Navigation Studio Jump Cards */}
                {(activeFilter === "all" || activeFilter === "nav") && navShortcuts.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Studio Workstations ({navShortcuts.length})
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {navShortcuts.map((s) => {
                        const Icon = s.icon;
                        return (
                          <button
                            key={s.id}
                            onClick={() => {
                              onNavigateTab?.(s.id);
                              setIsOpen(false);
                            }}
                            className="flex items-center justify-between rounded-xl border border-border/80 bg-surface p-2.5 text-left transition-all hover:border-primary/40 hover:bg-secondary group"
                          >
                            <div className="flex items-center gap-2.5 truncate">
                              <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:scale-105 transition-transform shrink-0">
                                <Icon className="size-3.5" />
                              </span>
                              <div className="truncate">
                                <p className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                                  {s.label}
                                </p>
                                <p className="text-[10px] text-muted-foreground truncate">
                                  {s.desc}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {s.hotkey && (
                                <kbd className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-secondary text-muted-foreground border border-border">
                                  {s.hotkey}
                                </kbd>
                              )}
                              <ArrowRight className="size-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 5. Column Fields Search Results */}
                {(activeFilter === "all" || activeFilter === "columns") && columnHits.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Matching Schema Fields ({columnHits.length})
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {columnHits.map((col, idx) => (
                        <div
                          key={`${col.tableName}-${col.colName}-${idx}`}
                          className="flex items-center justify-between rounded-xl border border-border/80 bg-surface p-2.5 text-xs"
                        >
                          <div>
                            <p className="font-bold text-foreground">{col.colName}</p>
                            <p className="text-[10px] text-muted-foreground">{col.tableName}</p>
                          </div>
                          <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-mono font-semibold text-muted-foreground uppercase">
                            {col.type} · {col.count} unique
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 6. Matched Records Results */}
                {(activeFilter === "all" || activeFilter === "records") && recordHits.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between border-b border-border/60 pb-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Matching Records ({recordHits.length})
                      </p>
                      <button
                        onClick={exportMatchedCsv}
                        className="flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                      >
                        <Download className="size-3" />
                        <span>Export CSV</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {recordHits.map((hit, idx) => (
                        <div
                          key={`${hit.table}-${hit.rowIndex}-${idx}`}
                          onClick={() => setSelectedHit(hit)}
                          className="cursor-pointer rounded-xl border border-border/80 bg-surface p-3 transition-all hover:border-primary/40 hover:bg-secondary/70 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.2 text-[10px] font-bold">
                                {hit.table}
                              </span>
                              <span className="font-mono text-[10px] text-muted-foreground">
                                Row #{hit.rowIndex}
                              </span>
                            </div>
                            <span className="text-[11px] font-bold text-primary flex items-center gap-0.5">
                              Inspect Record <ChevronRight className="size-3" />
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                            {hit.columns.slice(0, 4).map((colName, cIdx) => (
                              <div key={colName} className="truncate">
                                <p className="text-[10px] text-muted-foreground font-medium truncate">{colName}</p>
                                <p className="font-semibold text-foreground truncate">
                                  {highlightMulti(hit.row[cIdx] || "—", query)}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Empty State */}
                {query.trim() &&
                  !recordHits.length &&
                  !columnHits.length &&
                  !navShortcuts.length &&
                  !mathCalc &&
                  !smartAggregation && (
                    <div className="p-8 text-center space-y-2">
                      <Search className="size-8 text-muted-foreground mx-auto opacity-50" />
                      <p className="text-sm font-bold text-foreground">No matching records or calculations found</p>
                      <p className="text-xs text-muted-foreground">
                        Try searching a different keyword, numeric threshold (e.g. &apos;&gt; 5000&apos;), or math expression.
                      </p>
                    </div>
                  )}
              </div>

              {/* FULL RECORD INSPECTOR MODAL OVERLAY */}
              {selectedHit && (
                <div
                  className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md p-4 sm:p-6 flex flex-col animate-in fade-in zoom-in-95 duration-150"
                  onClick={() => setSelectedHit(null)}
                >
                  <div
                    className="w-full h-full rounded-2xl border border-border/90 bg-surface flex flex-col overflow-hidden shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Inspector Header */}
                    <div className="flex items-center justify-between border-b border-border/80 px-5 py-3.5 bg-surface-strong/60">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Rows3 className="size-4" />
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-extrabold text-foreground">
                              Record #{selectedHit.rowIndex} Inspector
                            </h3>
                            <span className="rounded-md bg-primary/10 text-primary border border-primary/20 px-2 py-0.2 text-[10px] font-bold">
                              {selectedHit.table}
                            </span>
                          </div>
                          <p className="text-[10px] text-muted-foreground">{selectedHit.columns.length} Total Field Attributes</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => copyRecordJson(selectedHit)}
                          className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-bold text-foreground hover:bg-secondary transition-all shadow-2xs"
                        >
                          {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
                          <span>{copied ? "Copied" : "Copy JSON"}</span>
                        </button>
                        <button
                          onClick={() => setSelectedHit(null)}
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                          title="Close Inspector (ESC)"
                        >
                          <X className="size-4.5" />
                        </button>
                      </div>
                    </div>

                    {/* Scrollable Attribute Grid with No Clipping */}
                    <div className="flex-1 overflow-y-auto p-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {selectedHit.columns.map((colName, cIdx) => {
                          const val = selectedHit.row[cIdx] || "—";
                          return (
                            <div
                              key={colName}
                              className="rounded-xl border border-border/70 bg-surface p-3 space-y-1 hover:border-primary/40 transition-colors group relative"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate">
                                  {colName}
                                </span>
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(val);
                                    toast.success(`Copied "${colName}"`);
                                  }}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded text-muted-foreground hover:text-foreground"
                                  title="Copy value"
                                >
                                  <Copy className="size-3" />
                                </button>
                              </div>
                              <p className="text-xs font-semibold text-foreground break-words select-text">
                                {val}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
