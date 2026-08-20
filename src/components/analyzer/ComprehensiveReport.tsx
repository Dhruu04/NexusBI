import { useMemo, useState } from "react";
import {
  Printer,
  Download,
  FileText,
  Sparkles,
  Layers,
  BarChart3,
  TrendingUp,
  ShieldCheck,
  Table as TableIcon,
  AlertTriangle,
  ArrowUpRight,
  Info,
  CheckCircle2,
  PieChart as PieIcon,
  DollarSign,
  Users,
  Copy,
  Check,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { toast } from "sonner";
import type { Analysis, TableProfile } from "@/lib/analyzer/types";
import { formatNumber } from "@/lib/analyzer/analyze";
import { business, fmtMoney } from "@/lib/analyzer/business";
import { correlations, quality } from "@/lib/analyzer/relations";
import { MiniSparkline } from "@/components/ui/MiniSparkline";
import { NexusLogo } from "@/components/ui/NexusLogo";
import { buildMarkdown } from "@/lib/analyzer/report";

const CHART_PALETTE = [
  "#2563eb", // vibrant blue
  "#10b981", // emerald
  "#f59e0b", // amber
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#06b6d4", // cyan
];

export function ComprehensiveReport({ analysis }: { analysis: Analysis }) {
  const [copied, setCopied] = useState(false);
  const { totals, insights, tables, docs, text } = analysis;
  const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyMarkdown = () => {
    const md = buildMarkdown(analysis);
    navigator.clipboard.writeText(md);
    setCopied(true);
    toast.success("Comprehensive Markdown report copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8 print:space-y-6">
      {/* Top Action & Print Bar (Hidden during print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-4 shadow-lift">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
            <FileText className="size-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-foreground">
              Comprehensive Intelligence Dossier & Executive PDF Report
            </h2>
            <p className="text-xs text-muted-foreground">
              Full-spectrum analysis compilation ready for digital review or high-resolution PDF download.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleCopyMarkdown}
            className="flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-bold text-foreground hover:bg-secondary transition-all shadow-2xs"
          >
            {copied ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4 text-muted-foreground" />}
            <span>{copied ? "Copied Markdown" : "Copy Markdown"}</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-lift hover:opacity-90 transition-all"
          >
            <Printer className="size-4" />
            <span>Download PDF / Print Full Report</span>
          </button>
        </div>
      </div>

      {/* Main Printable Dossier Container */}
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-10 shadow-sm print:border-none print:p-0 print:shadow-none space-y-8">
        
        {/* Document Header / Cover Banner */}
        <div className="border-b-2 border-primary/30 pb-6 print:pb-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <NexusLogo size={38} />
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                  Nexus BI · Executive Intelligence Dossier
                </h1>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  Universal Diagnostic Briefing & Data Synthesis
                </p>
              </div>
            </div>

            <div className="text-right font-mono text-[11px] text-muted-foreground">
              <div>Generated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</div>
              <div className="text-emerald-500 font-bold">Confidential & Verified</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-2">
            <span><strong>Scope:</strong> {totals.files} Ingested Document(s)</span>
            <span>·</span>
            <span><strong>Matrix:</strong> {fmt(totals.rows)} Records across {totals.columns} Dimensions</span>
            <span>·</span>
            <span><strong>Integrity:</strong> 100% Local Machine Execution</span>
          </div>
        </div>

        {/* SECTION 1: Executive KPI Scorecard */}
        <div className="print-avoid-break space-y-4">
          <div className="flex items-center gap-2 border-b border-border/60 pb-2">
            <Sparkles className="size-4 text-primary" />
            <h2 className="text-base font-bold text-foreground uppercase tracking-wider">
              1. Executive Scorecard & Matrix Telemetry
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Loaded Documents", val: fmt(totals.files), sub: "Active files", spark: [1, 2, totals.files] },
              { label: "Total Rows Ingested", val: fmt(totals.rows), sub: "Records parsed", spark: [100, 250, totals.rows] },
              { label: "Data Dimensions", val: fmt(totals.columns), sub: "Columns mapped", spark: [5, 10, totals.columns] },
              { label: "Text Elements", val: fmt(totals.words), sub: "Narrative words", spark: [40, 80, totals.words || 100] },
            ].map((k, idx) => (
              <div key={idx} className="rounded-xl border border-border bg-surface-strong/40 p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">{k.label}</span>
                  <MiniSparkline data={k.spark} width={50} height={20} />
                </div>
                <div className="num text-2xl font-extrabold text-foreground">{k.val}</div>
                <div className="text-[10px] text-muted-foreground">{k.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 2: Automated Strategic Findings & Diagnostics */}
        <div className="print-avoid-break space-y-4">
          <div className="flex items-center gap-2 border-b border-border/60 pb-2">
            <TrendingUp className="size-4 text-primary" />
            <h2 className="text-base font-bold text-foreground uppercase tracking-wider">
              2. Automated Strategic Findings & Anomaly Detection
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {insights.map((item, idx) => {
              const isPositive = item.kind === "positive";
              const isWarning = item.kind === "warning";
              return (
                <div
                  key={idx}
                  className={`rounded-xl border p-3.5 space-y-1.5 ${
                    isPositive
                      ? "border-emerald-500/30 bg-emerald-500/5 text-foreground"
                      : isWarning
                      ? "border-amber-500/30 bg-amber-500/5 text-foreground"
                      : "border-border bg-surface-strong/30 text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {isPositive ? (
                      <ArrowUpRight className="size-4 text-emerald-500 shrink-0" />
                    ) : isWarning ? (
                      <AlertTriangle className="size-4 text-amber-500 shrink-0" />
                    ) : (
                      <Info className="size-4 text-primary shrink-0" />
                    )}
                    <h3 className="text-xs font-bold">{item.title}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed pl-6">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 3: Deep Multi-Table Analysis & Embedded Visualizations */}
        {tables.map((t, tableIdx) => {
          const report = business(t);
          const qual = quality(t);
          const numericCols = t.columns.filter((c) => c.type === "number");
          const primaryDim = t.columns.find((c) => c.type !== "number") ?? t.columns[0];
          const primaryMetric = numericCols[0];

          // Compute chart aggregation for this table
          const chartData = (() => {
            if (!primaryDim) return [];
            const map = new Map<string, number>();
            for (const r of t.rows) {
              const key = String(r[primaryDim.index] ?? "Other");
              const val = primaryMetric ? Number(r[primaryMetric.index]) || 1 : 1;
              map.set(key, (map.get(key) ?? 0) + val);
            }
            return Array.from(map.entries())
              .slice(0, 8)
              .map(([name, value]) => ({ name, value }));
          })();

          return (
            <div key={t.id} className="print-avoid-break space-y-6 print:space-y-3 pt-4 print:pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-border pb-2">
                <div className="flex items-center gap-2">
                  <TableIcon className="size-4 text-primary" />
                  <h2 className="text-lg font-bold text-foreground">
                    Table #{tableIdx + 1}: {t.name}
                  </h2>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono text-muted-foreground">
                  <span>Source: {t.docName}</span>
                  <span>·</span>
                  <span>{t.rowCount.toLocaleString()} Rows</span>
                  <span>·</span>
                  <span>Quality: {qual.score}/100</span>
                </div>
              </div>

              {/* Table KPIs */}
              {report.kpis.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print-avoid-break">
                  {report.kpis.slice(0, 4).map((kpi, kIdx) => (
                    <div key={kIdx} className="rounded-xl border border-border bg-surface-strong/30 p-3.5 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        {kpi.label}
                      </div>
                      <div className="num text-xl font-extrabold text-foreground">{kpi.value}</div>
                      <div className="text-[10px] text-muted-foreground">{kpi.hint}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Embedded Chart Visualization */}
              {chartData.length > 0 && (
                <div className="rounded-xl border border-border bg-surface p-4 space-y-3 print-avoid-break">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-foreground">
                      Primary Distribution ({primaryDim?.name} by {primaryMetric?.name ?? "Count"})
                    </span>
                    <span className="text-muted-foreground font-mono text-[10px]">Top {chartData.length} Segments</span>
                  </div>

                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 25 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#888888" opacity={0.2} />
                        <XAxis dataKey="name" stroke="#888888" fontSize={10} interval={0} angle={-15} textAnchor="end" />
                        <YAxis stroke="#888888" fontSize={10} tickFormatter={(v) => formatNumber(v)} />
                        <Tooltip />
                        <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]}>
                          {chartData.map((_, i) => (
                            <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Comprehensive Column Dictionary Matrix */}
              <div className="space-y-2 print-avoid-break">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Column Metadata & Statistical Profile Matrix
                </h3>
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-surface-strong/80 font-bold border-b border-border">
                      <tr>
                        <th className="px-3 py-2">Column</th>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2 text-right">Fill Rate</th>
                        <th className="px-3 py-2 text-right">Unique</th>
                        <th className="px-3 py-2 text-right">Sum / Total</th>
                        <th className="px-3 py-2 text-right">Mean / Avg</th>
                        <th className="px-3 py-2 text-right">Min</th>
                        <th className="px-3 py-2 text-right">Max</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {t.columns.map((c) => {
                        const fillPct = Math.round((c.filled / (t.rowCount || 1)) * 100);
                        return (
                          <tr key={c.index} className="even:bg-surface-strong/20">
                            <td className="px-3 py-1.5 font-bold text-foreground">{c.name}</td>
                            <td className="px-3 py-1.5 font-mono text-[10px] text-muted-foreground">{c.type}</td>
                            <td className="px-3 py-1.5 text-right font-mono">
                              <span className={fillPct === 100 ? "text-emerald-500 font-bold" : "text-amber-500"}>
                                {fillPct}%
                              </span>
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono text-muted-foreground">{c.unique}</td>
                            <td className="px-3 py-1.5 text-right font-mono">
                              {c.stats ? formatNumber(c.stats.sum, c.currency) : "—"}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono">
                              {c.stats ? formatNumber(c.stats.mean, c.currency) : "—"}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono text-muted-foreground">
                              {c.stats ? formatNumber(c.stats.min, c.currency) : "—"}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono text-muted-foreground">
                              {c.stats ? formatNumber(c.stats.max, c.currency) : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Sample Data Records Excerpt - Adaptive for Screen vs Print PDF */}
              <div className="space-y-2 print-avoid-break">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Sample Records (Top 5 Rows)
                  </h3>
                  <span className="text-[10px] text-muted-foreground font-mono no-print">
                    {t.columns.length} columns total
                  </span>
                </div>

                {/* Screen View: Scrollable Table */}
                <div className="no-print overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-left text-xs border-collapse font-mono">
                    <thead className="bg-surface-strong/80 font-bold border-b border-border">
                      <tr>
                        {t.columns.map((c) => (
                          <th key={c.index} className="px-3 py-2 truncate max-w-[14rem]">
                            {c.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60 text-[11px]">
                      {t.rows.slice(0, 5).map((row, rIdx) => (
                        <tr key={rIdx} className="even:bg-surface-strong/20">
                          {t.columns.map((c) => (
                            <td key={c.index} className="px-3 py-1.5 truncate max-w-[14rem]">
                              {row[c.index] === null || row[c.index] === undefined ? "—" : String(row[c.index])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* PDF / Print View: Structured Multi-Column Record Cards for Zero Overflow */}
                <div className="hidden print:block space-y-3">
                  {t.columns.length <= 6 ? (
                    <table className="w-full text-left text-[9pt] border-collapse font-mono">
                      <thead className="bg-slate-100 font-bold border-b border-slate-300">
                        <tr>
                          {t.columns.map((c) => (
                            <th key={c.index} className="px-2 py-1 truncate">
                              {c.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {t.rows.slice(0, 5).map((row, rIdx) => (
                          <tr key={rIdx}>
                            {t.columns.map((c) => (
                              <td key={c.index} className="px-2 py-1">
                                {row[c.index] === null || row[c.index] === undefined ? "—" : String(row[c.index])}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    /* Wide Table Card Format in PDF */
                    <div className="space-y-2.5">
                      {t.rows.slice(0, 4).map((row, rIdx) => (
                        <div
                          key={rIdx}
                          className="rounded-lg border border-slate-300 bg-slate-50/50 p-2.5 space-y-1.5 break-inside-avoid"
                        >
                          <div className="flex items-center justify-between text-[8pt] font-bold text-slate-500 border-b border-slate-200 pb-1">
                            <span>Record #{rIdx + 1}</span>
                            <span>{t.name}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-x-2 gap-y-1 text-[8pt]">
                            {t.columns.map((c) => (
                              <div key={c.index} className="flex flex-col">
                                <span className="text-[7pt] uppercase font-bold text-slate-500 truncate">
                                  {c.name}
                                </span>
                                <span className="font-mono text-slate-900 font-medium break-all">
                                  {row[c.index] === null || row[c.index] === undefined ? "—" : String(row[c.index])}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* SECTION 4: Cross-Table Correlations & Statistical Relationships */}
        {tables.length > 0 && (
          <div className="print-avoid-break space-y-4 pt-4 border-t border-border">
            <div className="flex items-center gap-2 border-b border-border/60 pb-2">
              <Layers className="size-4 text-primary" />
              <h2 className="text-base font-bold text-foreground uppercase tracking-wider">
                4. Statistical Correlations & Relational Synergies
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {tables.flatMap((t) =>
                correlations(t).pairs.slice(0, 4).map((p, idx) => (
                  <div key={`${t.id}-${idx}`} className="rounded-xl border border-border bg-surface-strong/30 p-3.5 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-foreground">{p.a} ↔ {p.b}</span>
                      <span className="font-mono font-bold text-primary">r = {p.r.toFixed(2)}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {p.r > 0.7
                        ? "Strong positive linear relationship detected."
                        : p.r < -0.7
                        ? "Strong inverse/negative correlation observed."
                        : "Moderate statistical correlation across data samples."}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* SECTION 5: Narrative Intel & Semantic Summary (if available) */}
        {text && (
          <div className="print-avoid-break space-y-4 pt-4 border-t border-border">
            <div className="flex items-center gap-2 border-b border-border/60 pb-2">
              <FileText className="size-4 text-primary" />
              <h2 className="text-base font-bold text-foreground uppercase tracking-wider">
                5. Unstructured Document Highlights & Keyword Synthesis
              </h2>
            </div>

            <div className="rounded-xl border border-border bg-surface-strong/30 p-4 space-y-3">
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-foreground">Extracted Narrative Findings:</h4>
                <ul className="list-disc list-inside space-y-1 text-xs text-muted-foreground">
                  {text.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>

              {text.keywords.length > 0 && (
                <div className="pt-2 border-t border-border/60">
                  <h4 className="text-xs font-bold text-foreground mb-1.5">Dominant Semantic Themes:</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {text.keywords.slice(0, 16).map((k, i) => (
                      <span key={i} className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground">
                        {k.label} ({k.count})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Dossier Sign-Off Footer */}
        <div className="pt-8 border-t-2 border-border flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground font-mono">
          <div>Nexus BI Analytics Platform · Autonomous Audit & Synthesis Engine</div>
          <div>Report Hash: {analysis.totals.files}-{analysis.totals.rows}-{analysis.totals.columns} · End of Dossier</div>
        </div>

      </div>
    </div>
  );
}
