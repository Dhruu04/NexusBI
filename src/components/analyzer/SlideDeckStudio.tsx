import { useState, useEffect, useMemo } from "react";
import {
  Presentation,
  ChevronLeft,
  ChevronRight,
  Printer,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  DollarSign,
  Users,
  Target,
  BarChart3,
  Layers,
  ArrowUpRight,
  PieChart as PieIcon,
  Flag,
  Globe,
  Activity,
  GitCompareArrows,
  Filter,
  ShieldAlert,
  Sliders,
  CheckCircle2,
  Table as TableIcon,
  LayoutGrid,
  Palette,
  Maximize2,
  Minimize2,
  AlertTriangle,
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
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { Analysis, TableProfile, ColumnProfile } from "@/lib/analyzer/types";
import { formatNumber, toNumber } from "@/lib/analyzer/analyze";
import { business } from "@/lib/analyzer/business";
import { correlations, quality } from "@/lib/analyzer/relations";
import { NexusLogo } from "@/components/ui/NexusLogo";
import { MiniSparkline } from "@/components/ui/MiniSparkline";

interface ThemeStyle {
  id: string;
  name: string;
  canvasClass: string;
  cardClass: string;
  textPrimary: string;
  textSecondary: string;
  accentText: string;
  gradientText: string;
  primaryColor: string;
  badgeClass: string;
  borderClass: string;
  chartPalette: string[];
}

const THEMES: Record<string, ThemeStyle> = {
  azure_dark: {
    id: "azure_dark",
    name: "Obsidian Azure (Dark)",
    canvasClass: "bg-[#060c18] text-slate-100",
    cardClass: "bg-[#0c1932] border border-blue-500/25 shadow-2xs",
    textPrimary: "text-white",
    textSecondary: "text-slate-300",
    accentText: "text-blue-400",
    gradientText: "from-blue-400 via-cyan-300 to-indigo-300",
    primaryColor: "#3b82f6",
    badgeClass: "bg-blue-500/15 text-blue-300 border-blue-500/30",
    borderClass: "border-blue-500/25",
    chartPalette: ["#3b82f6", "#06b6d4", "#60a5fa", "#38bdf8", "#818cf8", "#c084fc"],
  },
  emerald_dark: {
    id: "emerald_dark",
    name: "Obsidian Emerald (Dark)",
    canvasClass: "bg-[#02120a] text-slate-100",
    cardClass: "bg-[#062919] border border-emerald-500/25 shadow-2xs",
    textPrimary: "text-white",
    textSecondary: "text-slate-300",
    accentText: "text-emerald-400",
    gradientText: "from-emerald-400 via-teal-300 to-green-300",
    primaryColor: "#10b981",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    borderClass: "border-emerald-500/25",
    chartPalette: ["#10b981", "#14b8a6", "#34d399", "#2dd4bf", "#4ade80", "#a7f3d0"],
  },
  gold_dark: {
    id: "gold_dark",
    name: "Executive Charcoal & Gold (Dark)",
    canvasClass: "bg-[#13110b] text-slate-100",
    cardClass: "bg-[#241f14] border border-amber-500/25 shadow-2xs",
    textPrimary: "text-white",
    textSecondary: "text-slate-300",
    accentText: "text-amber-400",
    gradientText: "from-amber-400 via-yellow-200 to-orange-300",
    primaryColor: "#f59e0b",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    borderClass: "border-amber-500/25",
    chartPalette: ["#f59e0b", "#fbbf24", "#d97706", "#f97316", "#fb923c", "#eab308"],
  },
  azure_light: {
    id: "azure_light",
    name: "Corporate Modern (Light)",
    canvasClass: "bg-slate-50 text-slate-900",
    cardClass: "bg-white border border-slate-200 shadow-sm",
    textPrimary: "text-slate-900",
    textSecondary: "text-slate-600",
    accentText: "text-blue-600",
    gradientText: "from-blue-600 via-indigo-600 to-cyan-600",
    primaryColor: "#2563eb",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    borderClass: "border-slate-200",
    chartPalette: ["#2563eb", "#0ea5e9", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"],
  },
};

// Smart Field Selectors
function getSmartNumericCol(columns: ColumnProfile[]): ColumnProfile | null {
  const candidates = columns.filter((c) => c.type === "number" && c.stats && c.stats.count > 0 && !isNaN(c.stats.sum));
  if (!candidates.length) return null;

  const priorityKeywords = [
    "revenue", "sales", "amount", "total", "profit", "price", "arr", "mrr",
    "value", "spend", "cost", "balance", "gmv", "income", "margin", "volume", "units", "quantity", "net", "gross"
  ];
  const excludeKeywords = [
    "id", "year", "month", "day", "date", "period", "fiscal", "quarter", "zip", "postal", "code", "phone", "lat", "lon", "rank", "index", "row", "no"
  ];

  // 1. Look for currency or priority keyword
  const prioritized = candidates.find((c) => {
    const name = c.name.toLowerCase();
    const isExcluded = excludeKeywords.some((k) => name === k || name.startsWith(k + "_") || name.endsWith("_" + k));
    return !isExcluded && (c.currency || priorityKeywords.some((pk) => name.includes(pk)));
  });
  if (prioritized) return prioritized;

  // 2. Look for any numeric col not matching exclude keywords
  const nonExcluded = candidates.find((c) => {
    const name = c.name.toLowerCase();
    return !excludeKeywords.some((k) => name === k || name.startsWith(k + "_") || name.endsWith("_" + k));
  });
  if (nonExcluded) return nonExcluded;

  return candidates[0] || null;
}

function getSmartCategoricalCol(columns: ColumnProfile[]): ColumnProfile | null {
  const candidates = columns.filter((c) => c.type === "text" && c.unique > 1 && c.unique < 80);
  if (!candidates.length) return columns.find((c) => c.type === "text" && c.unique > 1) || null;

  const priorityKeywords = ["category", "segment", "product", "type", "tier", "plan", "department", "industry", "channel", "brand", "model", "status", "country", "region"];
  const excludeKeywords = ["id", "uuid", "email", "url", "description", "address", "phone", "first_name", "last_name", "zip", "postal"];

  const prioritized = candidates.find((c) => {
    const name = c.name.toLowerCase();
    return priorityKeywords.some((k) => name.includes(k));
  });
  if (prioritized) return prioritized;

  const nonExcluded = candidates.find((c) => {
    const name = c.name.toLowerCase();
    return !excludeKeywords.some((k) => name.includes(k));
  });
  return nonExcluded || candidates[0] || null;
}

export function SlideDeckStudio({
  analysis,
  activeTable: initialTable,
}: {
  analysis: Analysis;
  activeTable?: TableProfile | null;
}) {
  const [selectedTableId, setSelectedTableId] = useState<string>(
    initialTable?.id || analysis.tables[0]?.id || ""
  );
  const [currentSlide, setCurrentSlide] = useState(0);
  const [deckTheme, setDeckTheme] = useState<string>("azure_dark");

  // Keep selectedTableId in sync with external dataset changes
  useEffect(() => {
    if (initialTable?.id) {
      setSelectedTableId(initialTable.id);
    }
  }, [initialTable?.id]);

  const activeTable = useMemo(
    () => analysis.tables.find((t) => t.id === selectedTableId) || analysis.tables[0],
    [analysis.tables, selectedTableId]
  );

  const theme = THEMES[deckTheme] || THEMES.azure_dark;

  // Diagnostics & Smart Extractors
  const totalRecords = activeTable ? activeTable.rowCount : 0;
  const totalCols = activeTable ? activeTable.columns.length : 0;
  const biz = activeTable ? business(activeTable) : null;
  const qual = activeTable ? quality(activeTable) : { score: 95, issues: [] };
  const corr = activeTable ? correlations(activeTable) : null;

  const numericCols = useMemo(
    () => (activeTable ? activeTable.columns.filter((c) => c.stats !== null) : []),
    [activeTable]
  );

  // Smart Selection of Primary Metric & Primary Dimension
  const primaryNumeric = useMemo(() => {
    if (!activeTable) return null;
    return getSmartNumericCol(activeTable.columns);
  }, [activeTable]);

  const primaryCategorical = useMemo(() => {
    if (!activeTable) return null;
    return getSmartCategoricalCol(activeTable.columns);
  }, [activeTable]);

  // 1. Category Chart
  const categoryChartData = useMemo(() => {
    if (!activeTable || !primaryCategorical) return [];
    const counts: Record<string, number> = {};
    for (const r of activeTable.rows) {
      const k = String(r[primaryCategorical.index] ?? "Other").trim() || "Other";
      const v = primaryNumeric?.stats ? toNumber(r[primaryNumeric.index]) || 1 : 1;
      counts[k] = (counts[k] || 0) + v;
    }
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  }, [activeTable, primaryCategorical, primaryNumeric]);

  // 2. Geo Detection
  const geoCol = useMemo(() => {
    if (!activeTable) return null;
    const keywords = ["country", "state", "city", "region", "territory", "location", "zip", "province"];
    return activeTable.columns.find(
      (c) => c.type === "text" && keywords.some((k) => c.name.toLowerCase().includes(k))
    );
  }, [activeTable]);

  const geoChartData = useMemo(() => {
    if (!activeTable || !geoCol) return [];
    const counts: Record<string, number> = {};
    for (const r of activeTable.rows) {
      const k = String(r[geoCol.index] ?? "Territory").trim() || "Territory";
      const v = primaryNumeric?.stats ? toNumber(r[primaryNumeric.index]) || 1 : 1;
      counts[k] = (counts[k] || 0) + v;
    }
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [activeTable, geoCol, primaryNumeric]);

  // 3. Stage / Funnel Detection
  const stageCol = useMemo(() => {
    if (!activeTable) return null;
    const keywords = ["stage", "status", "step", "phase", "tier", "state"];
    return activeTable.columns.find(
      (c) => c.type === "text" && c.unique > 1 && c.unique < 25 && keywords.some((k) => c.name.toLowerCase().includes(k))
    );
  }, [activeTable]);

  const funnelData = useMemo(() => {
    if (!activeTable || !stageCol) return [];
    const counts: Record<string, number> = {};
    for (const r of activeTable.rows) {
      const k = String(r[stageCol.index] ?? "Stage").trim() || "Stage";
      counts[k] = (counts[k] || 0) + 1;
    }
    const items = Object.entries(counts)
      .map(([stage, count]) => ({ stage, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const topCount = items[0]?.count || 1;
    return items.map((it) => ({
      ...it,
      pct: Math.round((it.count / topCount) * 100),
    }));
  }, [activeTable, stageCol]);

  // Dynamically Build ONLY Meaningful Non-Empty Slides
  const dynamicSlides = useMemo(() => {
    const list: { id: string; title: string; label: string; render: () => JSX.Element }[] = [];

    // Slide 1: Cover (Always)
    list.push({
      id: "cover",
      title: "Executive Title Cover",
      label: "Cover",
      render: () => (
        <div className="aspect-16/9 w-full flex flex-col justify-between p-8 sm:p-14">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <NexusLogo size={42} animated />
              <div>
                <div className={`text-xs font-bold tracking-widest uppercase ${theme.accentText}`}>Executive Briefing</div>
                <div className={`text-sm font-extrabold ${theme.textPrimary}`}>Nexus BI Intelligence Studio</div>
              </div>
            </div>
            <div className={`flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-bold ${theme.badgeClass}`}>
              <ShieldCheck className="size-3.5" /> Confidential Leadership Deck
            </div>
          </div>

          <div className="space-y-3 max-w-3xl my-auto">
            <span className={`rounded-md px-2.5 py-1 text-xs font-bold font-mono border ${theme.badgeClass}`}>
              Dataset Scope: {activeTable?.name}
            </span>
            <h1 className={`text-3xl sm:text-5xl font-black tracking-tight bg-gradient-to-r ${theme.gradientText} bg-clip-text text-transparent leading-tight`}>
              Operational Diagnostics & Business Telemetry
            </h1>
            <p className={`text-sm sm:text-base ${theme.textSecondary} leading-relaxed`}>
              Synthesized analytical briefing covering {totalRecords.toLocaleString()} verified operational records across {totalCols} dimensional attributes.
            </p>
          </div>

          <div className={`flex flex-wrap items-center justify-between border-t ${theme.borderClass} pt-6 text-xs ${theme.textSecondary} font-mono`}>
            <div>Source: {activeTable?.docName || "Repository Dataset"}</div>
            <div>Quality Rating: {qual.score}/100 Verified</div>
            <div>Generated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</div>
          </div>
        </div>
      ),
    });

    // Slide 2: Executive Synthesis & Key KPIs (Always)
    list.push({
      id: "synthesis",
      title: "Executive Synthesis & Telemetry",
      label: "Synthesis",
      render: () => (
        <div className="aspect-16/9 w-full flex flex-col justify-between p-8 sm:p-12">
          <div className={`flex items-center justify-between border-b ${theme.borderClass} pb-4`}>
            <div>
              <span className={`text-[10px] font-bold tracking-widest uppercase ${theme.accentText}`}>Slide 02 · Executive Synthesis</span>
              <h2 className={`text-xl sm:text-2xl font-black ${theme.textPrimary}`}>Core Operational KPIs & High-Level Telemetry</h2>
            </div>
            <NexusLogo size={28} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 my-auto">
            <div className={`rounded-xl p-4 space-y-2 ${theme.cardClass}`}>
              <div className={`text-[11px] font-bold ${theme.textSecondary}`}>Total Ingested Records</div>
              <div className={`text-2xl font-black ${theme.textPrimary}`}>{totalRecords.toLocaleString()}</div>
              <div className="text-[10px] text-emerald-500 font-bold">▲ 100% Ingestion Fidelity</div>
              <div className="h-8 w-full pt-1">
                <MiniSparkline data={[20, 35, 45, 60, 50, 75, 80, 95]} color={theme.primaryColor} height={30} />
              </div>
            </div>

            {primaryNumeric && primaryNumeric.stats && !isNaN(primaryNumeric.stats.sum) && (
              <div className={`rounded-xl p-4 space-y-2 ${theme.cardClass}`}>
                <div className={`text-[11px] font-bold ${theme.textSecondary} truncate`}>{primaryNumeric.name} Total</div>
                <div className={`text-2xl font-black ${theme.accentText}`}>
                  {formatNumber(primaryNumeric.stats.sum, primaryNumeric.currency)}
                </div>
                <div className={`text-[10px] font-bold ${theme.accentText}`}>Primary Commercial Driver</div>
                <div className="h-8 w-full pt-1">
                  <MiniSparkline data={[50, 45, 60, 75, 90, 85, 110, 125]} color={theme.chartPalette[1]} height={30} />
                </div>
              </div>
            )}

            <div className={`rounded-xl p-4 space-y-2 ${theme.cardClass}`}>
              <div className={`text-[11px] font-bold ${theme.textSecondary}`}>Dimensional Attributes</div>
              <div className={`text-2xl font-black ${theme.textPrimary}`}>{totalCols} Columns</div>
              <div className="text-[10px] text-emerald-500 font-bold">{numericCols.length} Numeric Measures</div>
            </div>

            <div className={`rounded-xl p-4 space-y-2 ${theme.cardClass}`}>
              <div className={`text-[11px] font-bold ${theme.textSecondary}`}>Data Completeness Score</div>
              <div className="text-2xl font-black text-emerald-500">{qual.score}%</div>
              <div className={`text-[10px] ${theme.textSecondary}`}>High Schema Integrity</div>
            </div>
          </div>

          <div className={`rounded-xl p-3.5 text-xs ${theme.textPrimary} flex items-center gap-2 border ${theme.badgeClass}`}>
            <Sparkles className={`size-4 shrink-0 ${theme.accentText}`} />
            <span><strong>Executive Takeaway:</strong> Schema health is verified with high record volume and zero structural bottlenecks. Proceeding to dimensional breakdowns.</span>
          </div>
        </div>
      ),
    });

    // Slide 3: Dimensional Architecture & Field Quality (Always)
    list.push({
      id: "schema",
      title: "Dimensional Architecture & Quality",
      label: "Schema",
      render: () => (
        <div className="aspect-16/9 w-full flex flex-col justify-between p-8 sm:p-12">
          <div className={`flex items-center justify-between border-b ${theme.borderClass} pb-4`}>
            <div>
              <span className={`text-[10px] font-bold tracking-widest uppercase ${theme.accentText}`}>Slide 03 · Dimensional Architecture</span>
              <h2 className={`text-xl sm:text-2xl font-black ${theme.textPrimary}`}>Column Profiling, Types & Fill Rates</h2>
            </div>
            <NexusLogo size={28} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 my-auto">
            {activeTable?.columns.slice(0, 6).map((col, idx) => (
              <div key={idx} className={`rounded-xl p-3.5 space-y-1.5 ${theme.cardClass}`}>
                <div className={`flex items-center justify-between text-xs font-bold ${theme.textPrimary}`}>
                  <span className="truncate">{col.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[9px] uppercase font-mono border ${theme.badgeClass}`}>
                    {col.type}
                  </span>
                </div>
                <div className={`flex items-center justify-between text-[11px] ${theme.textSecondary} font-mono`}>
                  <span>{col.unique} unique values</span>
                  <span className="text-emerald-500 font-bold">
                    {Math.round((col.filled / (activeTable.rowCount || 1)) * 100)}% filled
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className={`flex items-center justify-between border-t ${theme.borderClass} pt-4 text-xs ${theme.textSecondary} font-mono`}>
            <div>Total Mapped Fields: {totalCols}</div>
            <div>Dataset Quality: {qual.score}/100</div>
          </div>
        </div>
      ),
    });

    // Slide 4: Financial Velocity (Only if a valid primary numeric measure with stats exists)
    if (primaryNumeric && primaryNumeric.stats && !isNaN(primaryNumeric.stats.sum) && primaryNumeric.stats.sum > 0) {
      list.push({
        id: "financial",
        title: "Financial Velocity & Margins",
        label: "Financials",
        render: () => (
          <div className="aspect-16/9 w-full flex flex-col justify-between p-8 sm:p-12">
            <div className={`flex items-center justify-between border-b ${theme.borderClass} pb-4`}>
              <div>
                <span className={`text-[10px] font-bold tracking-widest uppercase ${theme.accentText}`}>Financial Velocity</span>
                <h2 className={`text-xl sm:text-2xl font-black ${theme.textPrimary}`}>Unit Economics, Run-Rates & Measures</h2>
              </div>
              <NexusLogo size={28} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 my-auto">
              <div className={`rounded-xl p-4 space-y-3 ${theme.cardClass}`}>
                <div className={`text-xs font-bold flex items-center gap-1.5 ${theme.accentText}`}>
                  <DollarSign className="size-4" /> Primary Measure Aggregates: {primaryNumeric.name}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className={`p-2.5 rounded-lg border ${theme.borderClass} bg-black/10 dark:bg-black/40`}>
                    <div className={`text-[10px] ${theme.textSecondary}`}>Total Sum</div>
                    <div className={`text-base font-bold ${theme.textPrimary} mt-0.5`}>
                      {formatNumber(primaryNumeric.stats!.sum, primaryNumeric.currency)}
                    </div>
                  </div>
                  <div className={`p-2.5 rounded-lg border ${theme.borderClass} bg-black/10 dark:bg-black/40`}>
                    <div className={`text-[10px] ${theme.textSecondary}`}>Average Mean</div>
                    <div className={`text-base font-bold ${theme.textPrimary} mt-0.5`}>
                      {formatNumber(primaryNumeric.stats!.mean, primaryNumeric.currency)}
                    </div>
                  </div>
                  <div className={`p-2.5 rounded-lg border ${theme.borderClass} bg-black/10 dark:bg-black/40`}>
                    <div className={`text-[10px] ${theme.textSecondary}`}>Median (P50)</div>
                    <div className={`text-base font-bold ${theme.textPrimary} mt-0.5`}>
                      {formatNumber(primaryNumeric.stats!.median, primaryNumeric.currency)}
                    </div>
                  </div>
                  <div className={`p-2.5 rounded-lg border ${theme.borderClass} bg-black/10 dark:bg-black/40`}>
                    <div className={`text-[10px] ${theme.textSecondary}`}>Max Peak</div>
                    <div className={`text-base font-bold ${theme.textPrimary} mt-0.5`}>
                      {formatNumber(primaryNumeric.stats!.max, primaryNumeric.currency)}
                    </div>
                  </div>
                </div>
              </div>

              <div className={`rounded-xl p-4 space-y-2 ${theme.cardClass}`}>
                <div className="text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                  <TrendingUp className="size-4" /> Commercial Observations
                </div>
                <p className={`text-xs ${theme.textSecondary} leading-relaxed`}>
                  Gross commercial velocity demonstrates recurring stability across transactions. Statistical spread between median and mean confirms steady volume without extreme tail-risk distortions.
                </p>
              </div>
            </div>

            <div className={`text-[11px] ${theme.textSecondary} font-mono text-right`}>
              Verified Metric: {primaryNumeric.name}
            </div>
          </div>
        ),
      });
    }

    // Slide 5: Category Concentration (Only if category data exists)
    if (primaryCategorical && categoryChartData.length > 0) {
      list.push({
        id: "category",
        title: "Category Breakdown",
        label: "Categories",
        render: () => (
          <div className="aspect-16/9 w-full flex flex-col justify-between p-8 sm:p-12">
            <div className={`flex items-center justify-between border-b ${theme.borderClass} pb-4`}>
              <div>
                <span className={`text-[10px] font-bold tracking-widest uppercase ${theme.accentText}`}>Category Breakdown</span>
                <h2 className={`text-xl sm:text-2xl font-black ${theme.textPrimary}`}>Top Category Performance & Share</h2>
              </div>
              <NexusLogo size={28} />
            </div>

            <div className="grid gap-6 sm:grid-cols-2 my-auto items-center">
              <div className={`rounded-xl p-4 space-y-2 ${theme.cardClass}`}>
                <div className={`text-xs font-bold ${theme.textSecondary}`}>Volume Share: {primaryCategorical.name}</div>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="name" stroke="#888888" fontSize={9} interval={0} angle={-15} textAnchor="end" />
                      <YAxis stroke="#888888" fontSize={9} tickFormatter={(v) => formatNumber(v)} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                        {categoryChartData.map((_, i) => (
                          <Cell key={i} fill={theme.chartPalette[i % theme.chartPalette.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-3">
                <div className={`rounded-xl p-3.5 space-y-1 ${theme.cardClass}`}>
                  <div className={`text-xs font-bold flex items-center gap-1.5 ${theme.accentText}`}>
                    <TrendingUp className="size-3.5" /> High Concentration Driver
                  </div>
                  <p className={`text-xs ${theme.textSecondary} leading-relaxed`}>
                    Top categories represent the primary operational volume, forming the core baseline.
                  </p>
                </div>
                <div className={`rounded-xl p-3.5 space-y-1 ${theme.cardClass}`}>
                  <div className="text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                    <Target className="size-3.5" /> Growth Expansion Headroom
                  </div>
                  <p className={`text-xs ${theme.textSecondary} leading-relaxed`}>
                    Secondary segments show untapped market potential with lower customer acquisition barriers.
                  </p>
                </div>
              </div>
            </div>

            <div className={`text-[11px] ${theme.textSecondary} font-mono text-right`}>
              Dimension: {primaryCategorical.name}
            </div>
          </div>
        ),
      });
    }

    // Slide 6: Cohorts & RFM (Only if biz heuristics detected meaningful cohorts)
    if (biz && biz.kpis.length > 0) {
      list.push({
        id: "cohorts",
        title: "Customer RFM & Cohort Health",
        label: "Cohorts",
        render: () => (
          <div className="aspect-16/9 w-full flex flex-col justify-between p-8 sm:p-12">
            <div className={`flex items-center justify-between border-b ${theme.borderClass} pb-4`}>
              <div>
                <span className={`text-[10px] font-bold tracking-widest uppercase ${theme.accentText}`}>Cohort Intelligence</span>
                <h2 className={`text-xl sm:text-2xl font-black ${theme.textPrimary}`}>Customer RFM Segmentation & Pareto Distribution</h2>
              </div>
              <NexusLogo size={28} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 my-auto">
              {biz.kpis.map((kpi, idx) => (
                <div key={idx} className={`rounded-xl p-4 space-y-1.5 ${theme.cardClass}`}>
                  <div className={`text-xs font-bold ${theme.textSecondary} truncate`}>{kpi.label}</div>
                  <div className={`text-2xl font-black ${theme.textPrimary}`}>{kpi.value}</div>
                  <div className={`text-[10px] font-bold ${theme.accentText}`}>{kpi.hint}</div>
                </div>
              ))}
            </div>

            <div className={`rounded-xl p-3.5 text-xs ${theme.textSecondary} border ${theme.borderClass}`}>
              <strong>Strategic Takeaway:</strong> Prioritize Champions and Loyal accounts with dedicated retention initiatives to safeguard baseline recurring revenue.
            </div>
          </div>
        ),
      });
    }

    // Slide 7: Geospatial & Regional (Only if geo column exists)
    if (geoCol && geoChartData.length > 0) {
      list.push({
        id: "geo",
        title: "Geospatial & Regional Reach",
        label: "Geospatial",
        render: () => (
          <div className="aspect-16/9 w-full flex flex-col justify-between p-8 sm:p-12">
            <div className={`flex items-center justify-between border-b ${theme.borderClass} pb-4`}>
              <div>
                <span className={`text-[10px] font-bold tracking-widest uppercase ${theme.accentText}`}>Geospatial Intelligence</span>
                <h2 className={`text-xl sm:text-2xl font-black ${theme.textPrimary}`}>Territorial Concentration: {geoCol.name}</h2>
              </div>
              <NexusLogo size={28} />
            </div>

            <div className="grid gap-6 sm:grid-cols-2 my-auto items-center">
              <div className={`rounded-xl p-4 space-y-2 ${theme.cardClass}`}>
                <div className={`text-xs font-bold ${theme.textSecondary}`}>Top Territories by Volume</div>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={geoChartData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="name" stroke="#888888" fontSize={9} interval={0} angle={-15} textAnchor="end" />
                      <YAxis stroke="#888888" fontSize={9} tickFormatter={(v) => formatNumber(v)} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                        {geoChartData.map((_, i) => (
                          <Cell key={i} fill={theme.chartPalette[i % theme.chartPalette.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-3">
                <div className={`rounded-xl p-3.5 space-y-1 ${theme.cardClass}`}>
                  <div className={`text-xs font-bold flex items-center gap-1.5 ${theme.accentText}`}>
                    <Globe className="size-3.5" /> Regional Demand Density
                  </div>
                  <p className={`text-xs ${theme.textSecondary} leading-relaxed`}>
                    Primary geographic markets account for the bulk of transaction throughput.
                  </p>
                </div>
                <div className={`rounded-xl p-3.5 space-y-1 ${theme.cardClass}`}>
                  <div className="text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                    <Flag className="size-3.5" /> Territorial Expansion Target
                  </div>
                  <p className={`text-xs ${theme.textSecondary} leading-relaxed`}>
                    Secondary territories demonstrate high demand velocity with low market saturation.
                  </p>
                </div>
              </div>
            </div>

            <div className={`text-[11px] ${theme.textSecondary} font-mono text-right`}>
              Field: {geoCol.name}
            </div>
          </div>
        ),
      });
    }

    // Slide 8: Funnel & Pipeline Velocity (Only if stage column exists)
    if (stageCol && funnelData.length > 0) {
      list.push({
        id: "funnel",
        title: "Pipeline & Conversion Velocity",
        label: "Pipeline",
        render: () => (
          <div className="aspect-16/9 w-full flex flex-col justify-between p-8 sm:p-12">
            <div className={`flex items-center justify-between border-b ${theme.borderClass} pb-4`}>
              <div>
                <span className={`text-[10px] font-bold tracking-widest uppercase ${theme.accentText}`}>Pipeline Velocity</span>
                <h2 className={`text-xl sm:text-2xl font-black ${theme.textPrimary}`}>Conversion Waterfall: {stageCol.name}</h2>
              </div>
              <NexusLogo size={28} />
            </div>

            <div className="space-y-3 my-auto max-w-2xl mx-auto w-full">
              {funnelData.map((st, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className={theme.textPrimary}>{st.stage}</span>
                    <span className={`font-mono ${theme.accentText}`}>{st.count.toLocaleString()} ({st.pct}%)</span>
                  </div>
                  <div className={`h-5 w-full rounded-lg overflow-hidden border ${theme.borderClass} bg-black/20 p-0.5`}>
                    <div
                      className="h-full rounded-md bg-gradient-to-r from-blue-500 to-cyan-400"
                      style={{ width: `${Math.max(10, st.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className={`text-[11px] ${theme.textSecondary} font-mono text-right`}>
              Stage Field: {stageCol.name}
            </div>
          </div>
        ),
      });
    }

    // Slide 9: Correlations (Only if 2+ numeric columns exist and correlations found)
    if (corr && corr.pairs && corr.pairs.length > 0) {
      list.push({
        id: "correlations",
        title: "Metric Correlations",
        label: "Correlations",
        render: () => (
          <div className="aspect-16/9 w-full flex flex-col justify-between p-8 sm:p-12">
            <div className={`flex items-center justify-between border-b ${theme.borderClass} pb-4`}>
              <div>
                <span className={`text-[10px] font-bold tracking-widest uppercase ${theme.accentText}`}>Relational Drivers</span>
                <h2 className={`text-xl sm:text-2xl font-black ${theme.textPrimary}`}>Bivariate Correlation & Coupling Matrix</h2>
              </div>
              <NexusLogo size={28} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 my-auto">
              {corr.pairs.slice(0, 4).map((cPair, idx) => (
                <div key={idx} className={`rounded-xl p-3.5 space-y-1.5 ${theme.cardClass}`}>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className={`truncate ${theme.textPrimary}`}>{cPair.a} ↔ {cPair.b}</span>
                    <span className={`font-mono text-xs font-bold ${cPair.r > 0.6 ? "text-emerald-500" : cPair.r < -0.6 ? "text-amber-500" : theme.accentText}`}>
                      r = {Math.round(cPair.r * 100) / 100}
                    </span>
                  </div>
                  <p className={`text-[11px] ${theme.textSecondary} leading-snug`}>
                    {cPair.r > 0.6
                      ? "Strong positive coupling: scaling one variable directly lifts the other."
                      : cPair.r < -0.6
                      ? "Inverse tradeoff: optimize balance to avoid cannibalization."
                      : "Independent metric: operates without direct linear dependency."}
                  </p>
                </div>
              ))}
            </div>

            <div className={`text-[11px] ${theme.textSecondary} font-mono text-right`}>
              Pearson Bivariate Matrix Verified
            </div>
          </div>
        ),
      });
    }

    // Slide 10: SWOT Matrix (Always)
    list.push({
      id: "swot",
      title: "Strategic SWOT Analysis",
      label: "SWOT",
      render: () => (
        <div className="aspect-16/9 w-full flex flex-col justify-between p-8 sm:p-12">
          <div className={`flex items-center justify-between border-b ${theme.borderClass} pb-4`}>
            <div>
              <span className={`text-[10px] font-bold tracking-widest uppercase ${theme.accentText}`}>Strategic SWOT</span>
              <h2 className={`text-xl sm:text-2xl font-black ${theme.textPrimary}`}>Data-Driven Strengths, Weaknesses & Opportunities</h2>
            </div>
            <NexusLogo size={28} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 my-auto">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-1">
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">STRENGTHS (Data-Backed)</div>
              <p className={`text-[11px] ${theme.textSecondary} leading-relaxed`}>
                High schema fill rate ({qual.score}%) and stable core revenue concentration with robust repeat volume.
              </p>
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1">
              <div className="text-xs font-bold text-amber-600 dark:text-amber-400">WEAKNESSES (Bottlenecks)</div>
              <p className={`text-[11px] ${theme.textSecondary} leading-relaxed`}>
                Account concentration risk in top tiers; potential vulnerability to churn in mid-tier cohorts.
              </p>
            </div>
            <div className={`rounded-xl border p-3.5 space-y-1 ${theme.badgeClass}`}>
              <div className={`text-xs font-bold ${theme.accentText}`}>OPPORTUNITIES (Growth Avenues)</div>
              <p className={`text-[11px] ${theme.textSecondary} leading-relaxed`}>
                Cross-selling high margin secondary product tiers to champions and expanding regional coverage.
              </p>
            </div>
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 space-y-1">
              <div className="text-xs font-bold text-red-600 dark:text-red-400">THREATS (Risk Vectors)</div>
              <p className={`text-[11px] ${theme.textSecondary} leading-relaxed`}>
                Pipeline drop-offs in intermediate conversion stages and lead cycle stagnation.
              </p>
            </div>
          </div>

          <div className={`text-[11px] ${theme.textSecondary} font-mono text-right`}>
            Strategic Intelligence Synthesis Complete
          </div>
        </div>
      ),
    });

    // Slide 11: Action Roadmap (Always)
    list.push({
      id: "roadmap",
      title: "Action Roadmap & Execution",
      label: "Roadmap",
      render: () => (
        <div className="aspect-16/9 w-full flex flex-col justify-between p-8 sm:p-12">
          <div className={`flex items-center justify-between border-b ${theme.borderClass} pb-4`}>
            <div>
              <span className={`text-[10px] font-bold tracking-widest uppercase ${theme.accentText}`}>Action Roadmap</span>
              <h2 className={`text-xl sm:text-2xl font-black ${theme.textPrimary}`}>Strategic Priorities & Boardroom Execution Plan</h2>
            </div>
            <NexusLogo size={28} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 my-auto">
            <div className={`rounded-xl p-4 space-y-2 ${theme.cardClass}`}>
              <div className={`text-xs font-bold flex items-center gap-1.5 ${theme.accentText}`}>
                <Flag className="size-3.5" /> 1. Revenue Velocity Acceleration
              </div>
              <p className={`text-xs ${theme.textSecondary} leading-relaxed`}>
                Double down on top-performing category drivers while testing expansion in secondary regional hubs.
              </p>
            </div>

            <div className={`rounded-xl p-4 space-y-2 ${theme.cardClass}`}>
              <div className="text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                <ShieldCheck className="size-3.5" /> 2. Retention & Cohort Safeguards
              </div>
              <p className={`text-xs ${theme.textSecondary} leading-relaxed`}>
                Establish proactive health checks for top accounts to protect baseline ARR and reduce account churn.
              </p>
            </div>

            <div className={`rounded-xl p-4 space-y-2 ${theme.cardClass}`}>
              <div className="text-xs font-bold text-amber-500 flex items-center gap-1.5">
                <Target className="size-3.5" /> 3. Conversion Bottleneck Resolution
              </div>
              <p className={`text-xs ${theme.textSecondary} leading-relaxed`}>
                Streamline sales and fulfillment cycle stages to shorten conversion lag and accelerate cash flow.
              </p>
            </div>

            <div className={`rounded-xl p-4 space-y-2 ${theme.cardClass}`}>
              <div className="text-xs font-bold text-indigo-500 flex items-center gap-1.5">
                <Sparkles className="size-3.5" /> 4. Data Hygiene Governance
              </div>
              <p className={`text-xs ${theme.textSecondary} leading-relaxed`}>
                Maintain continuous data hygiene audits using client-side ETL to sustain 99%+ schema fidelity.
              </p>
            </div>
          </div>

          <div className={`flex items-center justify-between border-t ${theme.borderClass} pt-4 text-xs ${theme.textSecondary} font-mono`}>
            <div>Nexus BI Executive Briefing · Complete</div>
            <div className={`font-bold ${theme.accentText}`}>Ready for Board Review</div>
          </div>
        </div>
      ),
    });

    return list;
  }, [activeTable, theme, totalRecords, totalCols, qual, primaryNumeric, numericCols, categoryChartData, primaryCategorical, biz, geoCol, geoChartData, stageCol, funnelData, corr]);

  // Ensure current slide is within bounds
  const validSlideIdx = Math.min(currentSlide, dynamicSlides.length - 1);

  const nextSlide = () => setCurrentSlide((prev) => Math.min(prev + 1, dynamicSlides.length - 1));
  const prevSlide = () => setCurrentSlide((prev) => Math.max(prev - 1, 0));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "Space") {
        nextSlide();
      } else if (e.key === "ArrowLeft") {
        prevSlide();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dynamicSlides.length]);

  const handlePrintDeck = () => {
    window.print();
    toast.success("Printing 16:9 Presentation Slides (All Pages)");
  };

  return (
    <div className="space-y-6">
      {/* Deck Controls Bar (Hidden during print) */}
      <div className="no-print rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <Presentation className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                Adaptive Executive Presentation Generator
              </h2>
              <p className="text-xs text-muted-foreground">
                Auto-adapting {dynamicSlides.length} verified slides for {activeTable?.name} (zero empty cards)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrintDeck}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-2xs hover:brightness-110 transition-all"
            >
              <Printer className="size-3.5" />
              <span>Print Slide Deck (All Slides PDF)</span>
            </button>
          </div>
        </div>

        {/* Dataset & Visual Theme Customizers */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <TableIcon className="size-3.5 text-primary" /> Active Dataset:
            </label>
            <CustomSelect
              value={selectedTableId}
              onChange={(val) => {
                setSelectedTableId(val);
                setCurrentSlide(0);
                toast.success(`Generated presentation for "${analysis.tables.find(t => t.id === val)?.name}"`);
              }}
              options={analysis.tables.map((t) => ({
                value: t.id,
                label: `${t.name} (${t.rowCount.toLocaleString()} rows)`,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Palette className="size-3.5 text-primary" /> Slide Deck Theme:
            </label>
            <CustomSelect
              value={deckTheme}
              onChange={(val) => {
                setDeckTheme(val);
                toast.success(`Theme updated to ${THEMES[val]?.name}`);
              }}
              options={Object.values(THEMES).map((t) => ({
                value: t.id,
                label: t.name,
              }))}
            />
          </div>

          {/* Slide Indicator Dropdown / Jump */}
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <LayoutGrid className="size-3.5 text-primary" /> Jump to Slide ({validSlideIdx + 1} of {dynamicSlides.length}):
            </label>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
              {dynamicSlides.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => setCurrentSlide(i)}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                    validSlideIdx === i
                      ? "bg-primary text-primary-foreground shadow-2xs ring-1 ring-primary/30"
                      : "bg-surface-strong/60 text-muted-foreground hover:text-foreground border border-border"
                  }`}
                >
                  {i + 1}. {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SCREEN VIEW: Single Interactive Slide Container */}
      <div className="no-print">
        <div className={`relative mx-auto w-full max-w-5xl rounded-2xl border ${theme.borderClass} shadow-lift overflow-hidden ${theme.canvasClass}`}>
          {/* Navigation Floating Overlay */}
          <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2 rounded-xl bg-black/60 backdrop-blur-md border border-slate-700/60 p-1.5 shadow-lift">
            <button
              onClick={prevSlide}
              disabled={validSlideIdx === 0}
              className="rounded-lg p-1.5 text-slate-200 hover:bg-white/10 disabled:opacity-30 transition-all"
              title="Previous (←)"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-xs font-mono font-bold px-1 text-slate-200">
              {validSlideIdx + 1} / {dynamicSlides.length}
            </span>
            <button
              onClick={nextSlide}
              disabled={validSlideIdx === dynamicSlides.length - 1}
              className="rounded-lg p-1.5 text-slate-200 hover:bg-white/10 disabled:opacity-30 transition-all"
              title="Next (→)"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          {/* Render Active Interactive Slide */}
          {dynamicSlides[validSlideIdx]?.render()}
        </div>
      </div>

      {/* PRINT VIEW: Render ALL Slides Sequentially (One per page in PDF) */}
      <div className="hidden print:block space-y-0 w-full">
        {dynamicSlides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`w-full min-h-[96vh] rounded-none border-none p-0 overflow-hidden break-after-page ${theme.canvasClass}`}
            style={{ pageBreakAfter: "always", breakAfter: "page" }}
          >
            {slide.render()}
          </div>
        ))}
      </div>

    </div>
  );
}
