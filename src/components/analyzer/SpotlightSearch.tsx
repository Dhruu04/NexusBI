import { useState, useMemo, useDeferredValue, useEffect, useRef } from "react";
import {
  Search,
  X,
  Sparkles,
  Rows3,
  Layers,
  FileText,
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
  ArrowLeft,
  Filter,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { Analysis } from "@/lib/analyzer/types";
import { toNumber } from "@/lib/analyzer/analyze";
import { fmtMoney } from "@/lib/analyzer/business";

export interface SearchHit {
  table: string;
  docName: string;
  rowIndex: number;
  column: string;
  value: string;
  row: string[];
  columns: string[];
}

function highlightMulti(value: string, query: string) {
  if (!query.trim()) return value;
  const tokens = query.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return value;

  // Simple highlight of the first matching token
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
}: {
  analysis: Analysis | null;
  onNavigateTab?: (tabId: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedTable, setSelectedTable] = useState<string>("all");
  const [activeFilter, setActiveFilter] = useState<"all" | "records" | "columns" | "nav">("all");
  const [selectedHit, setSelectedHit] = useState<SearchHit | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const deferred = useDeferredValue(query);

  // Advanced multi-token and numeric comparison search
  const recordHits = useMemo(() => {
    if (!analysis || !deferred.trim()) return [];
    const q = deferred.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);

    // Check for numeric comparison e.g. "> 5000" or "< 100"
    const numOpMatch = q.match(/^([><]=?)\s*(\d+(\.\d+)?)/);
    const numOp = numOpMatch ? numOpMatch[1] : null;
    const numTarget = numOpMatch ? parseFloat(numOpMatch[2]!) : null;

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

        // Numeric threshold match
        if (numOp && numTarget !== null) {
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
          // Multi-token match: all tokens must be present in the row text
          matched = tokens.every((tok) => rowText.includes(tok));
          if (matched) {
            // Find specific column containing the first token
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

  // Search hits across columns/fields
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

  // Navigation shortcuts
  const navShortcuts = useMemo(() => {
    if (!deferred.trim()) return [];
    const q = deferred.toLowerCase();
    const allStudios = [
      { id: "overview", label: "Executive Overview", desc: "Top metrics, findings, and health diagnostics", icon: Layers },
      { id: "domain", label: "Domain Intelligence", desc: "Healthcare, FinTech, SaaS & Retail KPIs", icon: Compass },
      { id: "ai", label: "AI Intelligence Studio", desc: "Natural language query assistant & SWOT analysis", icon: Sparkles },
      { id: "business", label: "Business & CRM", desc: "Cohorts, RFM segments, and revenue concentration", icon: Briefcase },
      { id: "financial", label: "Unit Economics & P&L", desc: "EBITDA trajectory, margins, and burn rates", icon: DollarSign },
      { id: "scenario", label: "What-If Simulator", desc: "Price elasticity, churn sensitivity, and forecasts", icon: Sliders },
      { id: "operations", label: "Operations & Talent", desc: "ABC Inventory, workforce win-rates & attribution", icon: TrendingUp },
      { id: "charts", label: "Chart Studio", desc: "Interactive scatter, bar, area, and pie visualization", icon: BarChart3 },
      { id: "tables", label: "Data Records Grid", desc: "Full raw table explorer, filters, and column stats", icon: Rows3 },
      { id: "formulas", label: "Formula & SQL Assistant", desc: "Dynamic Excel, SQL, and Python code generation", icon: FileText },
    ];
    return allStudios.filter((s) => s.label.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q));
  }, [deferred]);

  // Aggregated Search Metrics
  const summary = useMemo(() => {
    if (!recordHits.length) return null;
    let totalVal = 0;
    let valCount = 0;
    const uniqueEntities = new Set<string>();

    for (const h of recordHits) {
      for (let i = 0; i < h.columns.length; i++) {
        const val = h.row[i];
        const num = toNumber(val ?? null);
        if (num !== null && num > 0) {
          totalVal += num;
          valCount++;
        }
        if (typeof val === "string" && val.length < 30) {
          uniqueEntities.add(val);
        }
      }
    }

    return {
      matchCount: recordHits.length,
      totalValue: totalVal,
      avgValue: valCount > 0 ? Math.round(totalVal / valCount) : 0,
      uniqueEntities: uniqueEntities.size,
    };
  }, [recordHits]);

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
    link.download = `nexus_search_results_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${recordHits.length} matched rows to CSV`);
  };

  const SUGGESTIONS = [
    "Enterprise",
    "Closed Won",
    "North America",
    "> 5000",
    "Cardiology",
    "Prime",
  ];

  // Stop background scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Handle escape & arrow keys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === "Escape") {
        if (selectedHit) {
          setSelectedHit(null);
        } else {
          setIsOpen(false);
        }
      } else if (e.key === "ArrowDown" && !selectedHit && recordHits.length > 0) {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, Math.min(recordHits.length - 1, 19)));
      } else if (e.key === "ArrowUp" && !selectedHit && recordHits.length > 0) {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === "Enter" && !selectedHit && selectedIndex >= 0 && recordHits[selectedIndex]) {
        e.preventDefault();
        setSelectedHit(recordHits[selectedIndex]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedHit, recordHits, selectedIndex]);

  const handleClose = () => {
    setIsOpen(false);
    setSelectedHit(null);
    setSelectedIndex(-1);
  };

  return (
    <>
      {/* Compact Right-Aligned Search Trigger Input - Icon-Only on Mobile, Full Input on Desktop */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center justify-center sm:justify-start gap-2 rounded-lg border border-border bg-surface-strong/60 p-2 sm:px-3 sm:py-1.5 text-xs text-muted-foreground hover:bg-surface-strong hover:text-foreground hover:border-primary/50 transition-all shadow-2xs w-9 sm:w-48 md:w-56 cursor-pointer shrink-0"
        title="Search records, fields, metrics..."
      >
        <Search className="size-3.5 text-primary shrink-0" />
        <span className="truncate text-left flex-1 font-medium hidden sm:inline">Search records, metrics...</span>
      </button>

      {/* Spotlight Modal Dialog */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm p-4 pt-12 sm:pt-20 animate-in fade-in duration-150"
          onClick={handleClose}
        >
          <div
            className="w-full max-w-3xl rounded-2xl border border-border bg-surface shadow-lift overflow-hidden flex flex-col h-[84vh] max-h-[760px] animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Search Input Header */}
            <div className="flex items-center gap-3 border-b border-border/80 px-4 py-3.5 bg-surface-strong/40">
              {selectedHit ? (
                <button
                  onClick={() => setSelectedHit(null)}
                  className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-bold text-foreground hover:bg-secondary transition-colors"
                >
                  <ArrowLeft className="size-3.5 text-primary" />
                  <span>Back to Results</span>
                </button>
              ) : (
                <Search className="size-5 text-primary shrink-0" />
              )}

              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(-1);
                  if (selectedHit) setSelectedHit(null);
                }}
                placeholder="Type to search (e.g. 'Enterprise', '> 5000', 'Healthcare')..."
                className="w-full bg-transparent text-sm font-medium text-foreground placeholder:text-muted-foreground outline-none"
              />

              {query && (
                <button
                  onClick={() => {
                    setQuery("");
                    setSelectedHit(null);
                    setSelectedIndex(-1);
                  }}
                  className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}

              <button
                onClick={handleClose}
                className="rounded-md border border-border bg-surface px-2 py-0.5 text-xs font-semibold text-muted-foreground hover:bg-secondary"
              >
                ESC
              </button>
            </div>

            {/* If a record is selected, show Full Record Detail Inspector */}
            {selectedHit ? (
              <div className="flex-1 flex flex-col overflow-hidden bg-surface">
                <div className="flex items-center justify-between border-b border-border/60 bg-surface-strong/30 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                      {selectedHit.table}
                    </span>
                    <span className="text-xs font-bold text-foreground">
                      Row #{selectedHit.rowIndex}
                    </span>
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                      ({selectedHit.columns.length} columns)
                    </span>
                  </div>

                  <button
                    onClick={() => copyRecordJson(selectedHit)}
                    className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1 text-xs font-bold text-foreground hover:bg-secondary shadow-2xs transition-colors"
                  >
                    {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
                    <span>{copied ? "Copied!" : "Copy Record JSON"}</span>
                  </button>
                </div>

                {/* Full Scrollable Attribute Cards Grid */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {selectedHit.columns.map((col, idx) => {
                      const val = selectedHit.row[idx] ?? "—";
                      const isMatch = query.trim() && String(val).toLowerCase().includes(query.toLowerCase());
                      return (
                        <div
                          key={idx}
                          className={`rounded-xl border p-3 transition-all ${
                            isMatch
                              ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20 shadow-2xs"
                              : "border-border/80 bg-surface-strong/40 hover:bg-surface-strong"
                          }`}
                        >
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate">
                            {col}
                          </span>
                          <span className="block font-bold text-xs text-foreground mt-1 break-words">
                            {highlightMulti(String(val), query)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* Regular Search Results View */
              <>
                {/* Filter Pills Bar & Table Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-border/60 px-4 py-2 bg-surface/50 text-xs shrink-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: "all", label: "All" },
                      { id: "records", label: `Records (${recordHits.length})` },
                      { id: "columns", label: `Fields (${columnHits.length})` },
                      { id: "nav", label: `Studios (${navShortcuts.length})` },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setActiveFilter(f.id as any)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                          activeFilter === f.id
                            ? "bg-primary/10 text-primary border border-primary/30 font-bold"
                            : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}

                    {/* Optional Table Selector if multi-table */}
                    {analysis && analysis.tables.length > 1 && (
                      <div className="w-36 sm:w-44 ml-1">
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

                  {/* Actions & Sample Suggestions */}
                  <div className="flex items-center gap-2">
                    {recordHits.length > 0 && (
                      <button
                        onClick={exportMatchedCsv}
                        className="flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                        title="Export matched rows to CSV"
                      >
                        <Download className="size-3" />
                        <span>Export CSV</span>
                      </button>
                    )}

                    {!query && (
                      <div className="hidden sm:flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Sparkles className="size-3 text-primary" />
                        <span>Try:</span>
                        {SUGGESTIONS.slice(0, 3).map((s) => (
                          <button
                            key={s}
                            onClick={() => setQuery(s)}
                            className="rounded bg-secondary px-1.5 py-0.5 text-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Aggregated Real-Time Intelligence Metric Bar */}
                {summary && query && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-b border-border/60 bg-primary/5 p-3 text-xs shrink-0">
                    <div>
                      <span className="text-[10px] text-muted-foreground font-semibold uppercase">Matched Rows</span>
                      <p className="font-bold text-foreground num text-sm">{summary.matchCount}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground font-semibold uppercase">Total Matched Value</span>
                      <p className="font-bold text-foreground num text-sm">{fmtMoney(summary.totalValue, "USD")}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground font-semibold uppercase">Average Size</span>
                      <p className="font-bold text-foreground num text-sm">{fmtMoney(summary.avgValue, "USD")}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground font-semibold uppercase">Unique Entities</span>
                      <p className="font-bold text-foreground num text-sm">{summary.uniqueEntities}</p>
                    </div>
                  </div>
                )}

                {/* Results Scrollable Feed */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {!query && (
                    <div className="py-12 text-center space-y-2">
                      <Search className="mx-auto size-9 text-muted-foreground/40" />
                      <p className="text-xs font-semibold text-foreground">Type to search records, fields, and metrics</p>
                      <p className="text-[11px] text-muted-foreground max-w-sm mx-auto leading-relaxed">
                        Supports multi-keyword search, numbers (e.g. &quot;&gt; 5000&quot;), or direct feature navigation.
                      </p>
                    </div>
                  )}

                  {query && (
                    <>
                      {/* Navigation Shortcuts */}
                      {(activeFilter === "all" || activeFilter === "nav") && navShortcuts.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            Studios & Features ({navShortcuts.length})
                          </span>
                          <div className="grid gap-1.5 sm:grid-cols-2">
                            {navShortcuts.map((s) => {
                              const Icon = s.icon;
                              return (
                                <button
                                  key={s.id}
                                  onClick={() => {
                                    onNavigateTab?.(s.id);
                                    handleClose();
                                  }}
                                  className="flex items-center justify-between rounded-xl border border-border/80 bg-surface-strong/40 p-2.5 text-left hover:border-primary/40 hover:bg-surface-strong transition-all group shadow-2xs"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                                      <Icon className="size-3.5" />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                                        {s.label}
                                      </p>
                                      <p className="text-[10px] text-muted-foreground truncate">{s.desc}</p>
                                    </div>
                                  </div>
                                  <ArrowRight className="size-3 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Columns Matches */}
                      {(activeFilter === "all" || activeFilter === "columns") && columnHits.length > 0 && (
                        <div className="space-y-1.5 pt-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            Fields & Columns ({columnHits.length})
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {columnHits.map((c, i) => (
                              <div
                                key={i}
                                className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs shadow-2xs"
                              >
                                <span className="font-bold text-foreground">{c.colName}</span>
                                <span className="rounded bg-secondary px-1.5 py-0.2 text-[10px] text-muted-foreground font-mono">
                                  {c.type} · {c.tableName}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Record Rows Matches */}
                      {(activeFilter === "all" || activeFilter === "records") && (
                        <div className="space-y-1.5 pt-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                              Matching Records ({recordHits.length})
                            </span>
                            <span className="text-[10px] text-muted-foreground hidden sm:inline">
                              Use ↑ ↓ arrow keys and Enter to inspect
                            </span>
                          </div>

                          {recordHits.length === 0 && activeFilter === "records" ? (
                            <p className="text-xs text-muted-foreground py-6 text-center">
                              No record rows match &quot;{query}&quot;
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {recordHits.slice(0, 25).map((hit, idx) => {
                                const isSelected = idx === selectedIndex;
                                return (
                                  <div
                                    key={idx}
                                    onClick={() => {
                                      setSelectedHit(hit);
                                      setSelectedIndex(idx);
                                    }}
                                    className={`group cursor-pointer rounded-xl border p-3 transition-all shadow-2xs ${
                                      isSelected
                                        ? "border-primary/60 bg-primary/10 ring-1 ring-primary/30"
                                        : "border-border/80 bg-surface-strong/30 hover:border-primary/40 hover:bg-surface-strong"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between mb-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <span className="rounded-full bg-primary/10 px-2 py-0.2 text-[10px] font-bold text-primary">
                                          {hit.table}
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">
                                          Row #{hit.rowIndex}
                                        </span>
                                      </div>
                                      <span className="text-[11px] font-bold text-primary group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                                        Inspect Record <ChevronRight className="size-3.5" />
                                      </span>
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                      {hit.columns.slice(0, 4).map((col, cIdx) => (
                                        <div key={cIdx} className="min-w-0">
                                          <span className="block text-[10px] text-muted-foreground truncate font-medium">
                                            {col}
                                          </span>
                                          <span className="block font-semibold text-foreground truncate">
                                            {highlightMulti(String(hit.row[cIdx] ?? "—"), query)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
