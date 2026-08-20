import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  GitCompareArrows,
  LayoutDashboard,
  Printer,
  Search,
  ShieldCheck,
  Table2,
  TextSelect,
  Download,
  Activity,
  Briefcase,
  SlidersHorizontal,
  Sliders,
  FileSpreadsheet,
  Sparkles,
  DollarSign,
  Globe,
  TrendingUp,
  FileText,
  Boxes,
  Code2,
  Compass,
  ChevronDown,
  Maximize2,
  Minimize2,
  Mic,
  Presentation,
} from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Dropzone } from "@/components/analyzer/Dropzone";
import { Overview } from "@/components/analyzer/Overview";
import { BusinessStudio } from "@/components/analyzer/BusinessStudio";
import { AiStudio } from "@/components/analyzer/AiStudio";
import { ScenarioStudio } from "@/components/analyzer/ScenarioStudio";
import { StrategyStudio } from "@/components/analyzer/StrategyStudio";
import { FinancialStudio } from "@/components/analyzer/FinancialStudio";
import { PredictiveStudio } from "@/components/analyzer/PredictiveStudio";
import { OperationsStudio } from "@/components/analyzer/OperationsStudio";
import { FormulaStudio } from "@/components/analyzer/FormulaStudio";
import { DomainStudio } from "@/components/analyzer/DomainStudio";
import { DataQuality } from "@/components/analyzer/DataQuality";
import { Relationships } from "@/components/analyzer/Relationships";
import { SpotlightSearch } from "@/components/analyzer/SpotlightSearch";
import { TableExplorer } from "@/components/analyzer/TableExplorer";
import { TableHealthRibbon } from "@/components/analyzer/TableHealthRibbon";
import { ComprehensiveReport } from "@/components/analyzer/ComprehensiveReport";
import { ChartStudio } from "@/components/analyzer/ChartStudio";
import { PivotStudio } from "@/components/analyzer/PivotStudio";
import { AudioBriefing } from "@/components/analyzer/AudioBriefing";
import { EtlStudio } from "@/components/analyzer/EtlStudio";
import { JoinStudio } from "@/components/analyzer/JoinStudio";
import { GeoStudio } from "@/components/analyzer/GeoStudio";
import { CockpitStudio } from "@/components/analyzer/CockpitStudio";
import { SlideDeckStudio } from "@/components/analyzer/SlideDeckStudio";
import { CalculatedColumnStudio } from "@/components/analyzer/CalculatedColumnStudio";
import { FunnelStudio } from "@/components/analyzer/FunnelStudio";
import { CohortRetentionStudio } from "@/components/analyzer/CohortRetentionStudio";
import { AnomalyStudio } from "@/components/analyzer/AnomalyStudio";
import { DistributionGrid } from "@/components/analyzer/DistributionGrid";
import { TextReport } from "@/components/analyzer/TextReport";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { NexusLogo } from "@/components/ui/NexusLogo";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { QuickDock } from "@/components/ui/QuickDock";
import { parseFile } from "@/lib/analyzer/parse";
import { analyze } from "@/lib/analyzer/analyze";
import { exportCsvSummary, exportJson, exportMarkdown, printReport } from "@/lib/analyzer/report";
import {
  getDefaultSampleDocs,
  generateCrmSample,
  generateFintechLendingSample,
  generateHealthcareSample,
  generateSupplyChainSample,
  generateFinancialDocSample,
} from "@/lib/analyzer/samples";
import type { ParsedDoc } from "@/lib/analyzer/types";

export type TabId =
  | "overview"
  | "cockpit"
  | "slides"
  | "audio"
  | "dossier"
  | "ai"
  | "domain"
  | "business"
  | "financial"
  | "geo"
  | "funnel"
  | "retention"
  | "scenario"
  | "strategy"
  | "predictive"
  | "operations"
  | "pivot"
  | "charts"
  | "distributions"
  | "relations"
  | "tables"
  | "calculated"
  | "anomalies"
  | "etl"
  | "join"
  | "formulas"
  | "text"
  | "quality";

interface NavGroup {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
  tabs: {
    id: TabId;
    label: string;
    icon: typeof LayoutDashboard;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "executive_ai",
    label: "Executive & AI",
    icon: Sparkles,
    tabs: [
      { id: "overview", label: "Executive Overview", icon: LayoutDashboard },
      { id: "cockpit", label: "Executive Cockpit", icon: LayoutDashboard },
      { id: "slides", label: "Executive Slide Deck", icon: LayoutDashboard },
      { id: "audio", label: "Voice Briefing", icon: Globe },
      { id: "dossier", label: "Full Dossier & PDF", icon: FileText },
      { id: "domain", label: "Domain Intelligence", icon: Compass },
      { id: "ai", label: "AI Co-Pilot", icon: Sparkles },
    ],
  },
  {
    id: "business_strategy",
    label: "Business & Strategy",
    icon: Briefcase,
    tabs: [
      { id: "business", label: "Business & CRM", icon: Briefcase },
      { id: "financial", label: "Unit Economics & P&L", icon: DollarSign },
      { id: "geo", label: "Geospatial & Regional", icon: Globe },
      { id: "funnel", label: "Funnel Velocity", icon: Sliders },
      { id: "retention", label: "Cohort Retention", icon: Activity },
      { id: "scenario", label: "What-If Simulator", icon: Sliders },
      { id: "strategy", label: "Market & Strategy", icon: Globe },
      { id: "predictive", label: "Predictive Radar", icon: Activity },
      { id: "operations", label: "Operations & Talent", icon: Boxes },
    ],
  },
  {
    id: "visuals_data",
    label: "Visuals & Data Grid",
    icon: BarChart3,
    tabs: [
      { id: "charts", label: "Chart Studio", icon: BarChart3 },
      { id: "pivot", label: "Pivot Table Matrix", icon: Table2 },
      { id: "tables", label: "Data Records Grid", icon: Table2 },
      { id: "distributions", label: "Distributions", icon: SlidersHorizontal },
      { id: "relations", label: "Relationships", icon: GitCompareArrows },
    ],
  },
  {
    id: "docs_quality",
    label: "Document & Health",
    icon: FileText,
    tabs: [
      { id: "calculated", label: "Calculated Columns", icon: Code2 },
      { id: "anomalies", label: "Anomaly Outlier Audit", icon: Activity },
      { id: "etl", label: "Smart ETL Cleanser", icon: Sliders },
      { id: "join", label: "Multi-Table Joiner", icon: GitCompareArrows },
      { id: "formulas", label: "Formula & SQL Assistant", icon: Code2 },
      { id: "text", label: "Document Narrative", icon: TextSelect },
      { id: "quality", label: "Data Quality", icon: Activity },
    ],
  },
];

export function App() {
  // Preload default sample datasets so the tool opens instantly with rich data
  const [docs, setDocs] = useState<ParsedDoc[]>(() => getDefaultSampleDocs());
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<TabId>("overview");
  const [activeGroupId, setActiveGroupId] = useState<string>("executive_ai");
  const [tableId, setTableId] = useState<string | null>(null);

  // Remember the active sub-tab for each major category section
  const [groupTabMemory, setGroupTabMemory] = useState<Record<string, TabId>>({
    executive_ai: "overview",
    business_strategy: "business",
    visuals_data: "charts",
    docs_quality: "formulas",
  });

  const handleSelectGroup = useCallback((groupId: string) => {
    setActiveGroupId(groupId);
    const grp = NAV_GROUPS.find((g) => g.id === groupId);
    const rememberedTab = groupTabMemory[groupId];
    if (rememberedTab && grp?.tabs.some((t) => t.id === rememberedTab)) {
      setTab(rememberedTab);
    } else if (grp && grp.tabs.length > 0) {
      setTab(grp.tabs[0].id);
    }
  }, [groupTabMemory]);

  const handleSelectTab = useCallback((newTab: TabId) => {
    setTab(newTab);
    const matchingGroup = NAV_GROUPS.find((g) => g.tabs.some((t) => t.id === newTab));
    if (matchingGroup) {
      setActiveGroupId(matchingGroup.id);
      setGroupTabMemory((prev) => ({
        ...prev,
        [matchingGroup.id]: newTab,
      }));
    }
  }, []);

  const [isPresentation, setIsPresentation] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Keyboard shortcut to exit presentation mode
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isPresentation) {
        setIsPresentation(false);
        toast.info("Exited Executive Presentation Mode");
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isPresentation]);

  useEffect(() => {
    const swallow = (e: ErrorEvent) => {
      if (e.message?.includes("ResizeObserver loop")) e.stopImmediatePropagation();
    };
    window.addEventListener("error", swallow);
    return () => window.removeEventListener("error", swallow);
  }, []);

  const analysis = useMemo(() => (docs.length ? analyze(docs) : null), [docs]);

  const activeTable = useMemo(() => {
    if (!analysis?.tables.length) return null;
    return analysis.tables.find((t) => t.id === tableId) ?? analysis.tables[0] ?? null;
  }, [analysis?.tables, tableId]);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    setBusy(true);
    const added: ParsedDoc[] = [];
    for (const file of Array.from(files)) {
      try {
        added.push(await parseFile(file));
      } catch (err) {
        toast.error(`Could not read ${file.name}`, {
          description: err instanceof Error ? err.message : "Unsupported or corrupted file.",
        });
      }
    }
    if (added.length) {
      setDocs((prev) => [...prev, ...added]);
      toast.success(`Analyzed ${added.length} file${added.length > 1 ? "s" : ""}`);
    }
    setBusy(false);
  }, []);

  const handleAddDoc = useCallback((doc: ParsedDoc) => {
    setDocs((prev) => {
      if (prev.some((d) => d.id === doc.id)) {
        toast.info(`${doc.name} is already loaded`);
        return prev;
      }
      toast.success(`Loaded sample ${doc.name}`);
      return [...prev, doc];
    });
  }, []);

  const activeGroup = useMemo(
    () => NAV_GROUPS.find((g) => g.id === activeGroupId) ?? NAV_GROUPS[0],
    [activeGroupId],
  );

  const [showExportMenu, setShowExportMenu] = useState(false);

  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Ambient Aurora Glows */}
      <div className="pointer-events-none fixed inset-0 z-0 aurora-glow-1" />
      <div className="pointer-events-none fixed inset-0 z-0 aurora-glow-2" />

      <Toaster position="top-center" richColors />

      {/* Top Application Header - Solid, Crisp & Fully Responsive */}
      <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-md shadow-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-1.5 px-3 py-2 sm:px-6 sm:py-2.5">
          {/* Left Brand Identity */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <NexusLogo size={28} animated className="sm:w-[34px] sm:h-[34px]" />
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="font-display text-xs sm:text-sm font-bold tracking-tight text-foreground">
                  Nexus BI
                </h1>
                <span className="rounded-full bg-primary/10 px-1.5 py-0.2 text-[9px] sm:text-[10px] font-bold text-primary hidden xs:inline">
                  Local Studio
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-muted-foreground hidden md:block">
                Universal Offline Data & Business Intelligence
              </p>
            </div>
          </div>

          {/* Right Action Tools - Compact & Flex-Tight */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Compact Spotlight Search on Right */}
            <SpotlightSearch
              analysis={analysis}
              onNavigateTab={(targetTab) => handleSelectTab(targetTab as TabId)}
              isOpen={searchOpen}
              onOpenChange={setSearchOpen}
            />

            {/* Executive Fullscreen Presentation Mode Button */}
            {analysis && (
              <button
                onClick={() => {
                  setIsPresentation(!isPresentation);
                  toast.success(isPresentation ? "Exited Presentation View" : "Entered Executive Presentation Mode");
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg border p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold transition-all shadow-2xs ${
                  isPresentation
                    ? "border-primary/50 bg-primary/15 text-primary font-bold"
                    : "border-border bg-surface text-foreground hover:bg-secondary"
                }`}
                title="Executive Presentation View (ESC to exit)"
              >
                {isPresentation ? <Minimize2 className="size-3.5 text-primary" /> : <Maximize2 className="size-3.5 text-primary" />}
                <span className="hidden md:inline">{isPresentation ? "Exit View" : "Present"}</span>
              </button>
            )}

            {/* Clean Export Dropdown */}
            {analysis && (
              <div className="relative">
                <button
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  className="flex items-center gap-1 rounded-lg border border-border bg-surface p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold transition-all hover:bg-secondary shadow-2xs"
                  title="Export Intelligence & Reports"
                >
                  <Download className="size-3.5 text-primary" />
                  <span className="hidden sm:inline">Export</span>
                  <ChevronDown className="size-3 text-muted-foreground" />
                </button>

                {showExportMenu && (
                  <div className="absolute right-0 mt-1.5 z-50 w-48 rounded-xl border border-border bg-surface p-1.5 shadow-lift animate-in fade-in zoom-in-95 duration-100">
                    {[
                      {
                        label: "Download PDF Dossier",
                        icon: Printer,
                        fn: () => {
                          handleSelectTab("dossier");
                          setTimeout(() => window.print(), 300);
                        },
                      },
                      { label: "Markdown Report (.md)", icon: Download, fn: () => exportMarkdown(analysis) },
                      { label: "CSV Matrix Summary", icon: Download, fn: () => exportCsvSummary(analysis) },
                      { label: "Full Diagnostics (.json)", icon: Download, fn: () => exportJson(analysis) },
                    ].map(({ label, icon: Icon, fn }) => (
                      <button
                        key={label}
                        onClick={() => {
                          fn();
                          setShowExportMenu(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors text-left"
                      >
                        <Icon className="size-3.5 text-primary" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Theme Mode Toggle */}
            <ThemeToggle />

            {/* Discreet Privacy Icon */}
            <div
              title="100% Client-Side Privacy: Zero Cloud Uploads"
              className="flex items-center gap-1 text-xs text-muted-foreground px-1.5 py-1 rounded-md"
            >
              <ShieldCheck className="size-4 text-success" />
              <span className="hidden xl:inline text-[11px]">Private & Local</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Dropzone & Document Management Area */}
        <Dropzone
          docs={docs}
          busy={busy}
          onFiles={handleFiles}
          onAddDoc={handleAddDoc}
          onRemove={(id) => setDocs((prev) => prev.filter((d) => d.id !== id))}
          onClear={() => setDocs([])}
        />

        {analysis ? (
          isPresentation ? (
            /* Dedicated Executive Fullscreen Boardroom Dashboard */
            <div className="space-y-6 pt-2 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 shadow-lift">
                <div>
                  <h2 className="text-xl font-extrabold text-foreground">Executive Boardroom Canvas</h2>
                  <p className="text-xs text-muted-foreground">
                    Distraction-free diagnostic briefing & real-time multi-table executive telemetry
                  </p>
                </div>
                <button
                  onClick={() => setIsPresentation(false)}
                  className="flex items-center gap-1.5 rounded-xl border border-primary/40 bg-surface px-4 py-2 text-xs font-bold text-primary hover:bg-secondary transition-all shadow-2xs"
                >
                  <Minimize2 className="size-4" />
                  <span>Exit Presentation (ESC)</span>
                </button>
              </div>

              <Overview analysis={analysis} />

              {activeTable && (
                <div className="space-y-6">
                  <TableHealthRibbon table={activeTable} />
                  <ChartStudio key={`pres-${activeTable.id}`} table={activeTable} />
                  <BusinessStudio key={`pres-biz-${activeTable.id}`} table={activeTable} />
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Streamlined Studio Command Navigator */}
              <div className="no-print space-y-3">
                {/* 4 Core Category Segmented Controller + Inline Scope Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface p-2 shadow-2xs">
                  {/* Category Pills */}
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
                    {NAV_GROUPS.map((grp) => {
                      const isGroupActive = activeGroupId === grp.id;
                      const GroupIcon = grp.icon;

                      return (
                        <button
                          key={grp.id}
                          onClick={() => handleSelectGroup(grp.id)}
                          className={`flex items-center gap-2 shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                            isGroupActive
                              ? "bg-primary text-primary-foreground shadow-2xs"
                              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                          }`}
                        >
                          <GroupIcon className="size-3.5 shrink-0" />
                          <span>{grp.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Inline Active Table Selector (If multiple tables) */}
                  {analysis.tables.length > 1 && tab !== "text" && (
                    <div className="flex items-center gap-2 shrink-0 pl-2 sm:border-l border-border/80">
                      <span className="text-[11px] font-bold text-muted-foreground hidden lg:inline flex items-center gap-1">
                        <FileSpreadsheet className="size-3 text-primary" /> Table:
                      </span>
                      <div className="w-44 sm:w-52">
                        <CustomSelect
                          value={activeTable?.id || analysis.tables[0]?.id}
                          onChange={(val) => setTableId(val)}
                          options={analysis.tables.map((t) => ({
                            value: t.id,
                            label: `${t.name} (${t.rowCount.toLocaleString()} rows)`,
                          }))}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Sub-Workstation Action Pills Bar */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-xl border border-border/60 bg-surface-strong/40 p-1.5 shadow-2xs">
                  {activeGroup.tabs.map(({ id, label, icon: Icon }) => {
                    const on = tab === id;
                    const disabled =
                      (id === "text" && !analysis.text) ||
                      ((id === "charts" ||
                        id === "distributions" ||
                        id === "relations" ||
                        id === "business" ||
                        id === "financial" ||
                        id === "scenario" ||
                        id === "strategy" ||
                        id === "predictive" ||
                        id === "domain" ||
                        id === "operations" ||
                        id === "formulas" ||
                        id === "tables" ||
                        id === "quality") &&
                        !analysis.tables.length);

                    return (
                      <button
                        key={id}
                        disabled={disabled}
                        onClick={() => handleSelectTab(id)}
                        className={`flex items-center gap-1.5 shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition-all disabled:opacity-40 ${
                          on
                            ? "bg-surface text-primary border border-primary/30 shadow-2xs ring-1 ring-primary/20"
                            : "text-muted-foreground hover:bg-surface/80 hover:text-foreground"
                        }`}
                      >
                        <Icon className={`size-3.5 ${on ? "text-primary" : "text-muted-foreground"}`} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

            {/* Tab Views */}
            {tab === "overview" && (
              <div className="space-y-6">
                <Overview analysis={analysis} />
                {activeTable && <BusinessStudio key={`quick-${activeTable.id}`} table={activeTable} />}
              </div>
            )}

            {tab === "cockpit" && (
              <CockpitStudio
                analysis={analysis}
                activeTable={activeTable}
                onNavigateTab={(t) => handleSelectTab(t as TabId)}
              />
            )}

            {tab === "slides" && (
              <SlideDeckStudio analysis={analysis} activeTable={activeTable} />
            )}

            {tab === "audio" && (
              <AudioBriefing analysis={analysis} activeTable={activeTable} />
            )}

            {tab === "dossier" && (
              <ComprehensiveReport analysis={analysis} />
            )}

            {tab === "ai" && (
              <AiStudio analysis={analysis} activeTable={activeTable} />
            )}

            {tab === "domain" && activeTable && (
              <DomainStudio table={activeTable} />
            )}

            {tab === "business" && activeTable && (
              <BusinessStudio table={activeTable} />
            )}

            {tab === "financial" && activeTable && (
              <FinancialStudio analysis={analysis} table={activeTable} />
            )}

            {tab === "geo" && activeTable && (
              <GeoStudio table={activeTable} />
            )}

            {tab === "funnel" && activeTable && (
              <FunnelStudio table={activeTable} />
            )}

            {tab === "retention" && activeTable && (
              <CohortRetentionStudio table={activeTable} />
            )}

            {tab === "scenario" && activeTable && (
              <ScenarioStudio analysis={analysis} table={activeTable} />
            )}

            {tab === "strategy" && activeTable && (
              <StrategyStudio analysis={analysis} table={activeTable} />
            )}

            {tab === "predictive" && activeTable && (
              <PredictiveStudio analysis={analysis} table={activeTable} />
            )}

            {tab === "operations" && activeTable && (
              <OperationsStudio table={activeTable} />
            )}

            {tab === "charts" && activeTable && (
              <div className="space-y-6">
                <ChartStudio table={activeTable} />
              </div>
            )}

            {tab === "pivot" && activeTable && (
              <PivotStudio table={activeTable} />
            )}

            {tab === "distributions" && activeTable && (
              <DistributionGrid table={activeTable} />
            )}

            {tab === "relations" && activeTable && (
              <Relationships table={activeTable} />
            )}

            {tab === "tables" && activeTable && (
              <TableExplorer table={activeTable} />
            )}

            {tab === "calculated" && activeTable && (
              <CalculatedColumnStudio
                table={activeTable}
                onAddCalculatedColumn={(newT) =>
                  setDocs((prev) =>
                    prev.map((d) =>
                      d.tables.some((t) => t.id === newT.id)
                        ? {
                            ...d,
                            tables: d.tables.map((t) =>
                              t.id === newT.id
                                ? {
                                    ...t,
                                    columns: newT.columns.map((c) => c.name),
                                    rows: newT.rows,
                                  }
                                : t
                            ),
                          }
                        : d
                    )
                  )
                }
              />
            )}

            {tab === "anomalies" && activeTable && (
              <AnomalyStudio table={activeTable} />
            )}

            {tab === "etl" && activeTable && (
              <EtlStudio
                table={activeTable}
                onApplyTable={(newT) =>
                  setDocs((prev) => [
                    ...prev,
                    {
                      id: newT.id,
                      name: newT.name,
                      size: 1024,
                      kind: "spreadsheet",
                      tables: [
                        {
                          id: newT.id,
                          name: newT.name,
                          columns: newT.columns.map((c) => c.name),
                          rows: newT.rows,
                        },
                      ],
                      text: "",
                      meta: {},
                    },
                  ])
                }
              />
            )}

            {tab === "join" && (
              <JoinStudio
                tables={analysis.tables}
                onSaveJoinedTable={(newT) =>
                  setDocs((prev) => [
                    ...prev,
                    {
                      id: newT.id,
                      name: newT.name,
                      size: 1024,
                      kind: "spreadsheet",
                      tables: [
                        {
                          id: newT.id,
                          name: newT.name,
                          columns: newT.columns.map((c) => c.name),
                          rows: newT.rows,
                        },
                      ],
                      text: "",
                      meta: {},
                    },
                  ])
                }
              />
            )}

            {tab === "formulas" && activeTable && (
              <FormulaStudio table={activeTable} analysis={analysis} />
            )}

            {tab === "text" && analysis.text && <TextReport text={analysis.text} />}

            {tab === "quality" && (
              <div className="space-y-6">
                <DataQuality analysis={analysis} />
              </div>
            )}
          </>
          )
        ) : (
          <div className="space-y-6">
            <div className="panel p-8 text-center space-y-4 border-2 border-dashed border-primary/30 bg-surface-strong/30">
              <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-2xs">
                <NexusLogo size={48} animated />
              </div>
              <div className="max-w-xl mx-auto space-y-1.5">
                <h2 className="text-xl font-bold text-foreground">Welcome to Nexus BI Studio</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Drop any spreadsheet, CSV, PDF, Word doc, or financial ledger into the box above to generate instant KPIs, cohorts, and predictive intelligence. Or launch an industry preset below:
                </p>
              </div>

              {/* Quick Launch Cards */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-4 text-left">
                {[
                  {
                    title: "Enterprise SaaS & CRM",
                    rows: "360 Rows · 2 Linked Tables",
                    desc: "Multi-table relational schema with sales pipeline, customer master, and intentional anomalies for ETL demo.",
                    icon: Briefcase,
                    fn: () => handleAddDoc(generateCrmSample()),
                    tag: "Multi-Table Relational",
                  },
                  {
                    title: "FinTech Lending & Risk",
                    rows: "280 Records",
                    desc: "FICO credit tiers, portfolio default rates, DTI exposure, and facility sizes.",
                    icon: DollarSign,
                    fn: () => handleAddDoc(generateFintechLendingSample()),
                    tag: "Credit Risk & Underwriting",
                  },
                  {
                    title: "Healthcare Clinical",
                    rows: "260 Records",
                    desc: "Length of stay (LOS), 30-day readmission risk, treatment costs, and ward diagnostics.",
                    icon: Activity,
                    fn: () => handleAddDoc(generateHealthcareSample()),
                    tag: "Clinical Operations",
                  },
                  {
                    title: "Global Supply Chain",
                    rows: "260 Records",
                    desc: "International port freight, cargo values, carrier performance, and transit days.",
                    icon: Globe,
                    fn: () => handleAddDoc(generateSupplyChainSample()),
                    tag: "Logistics & Freight",
                  },
                  {
                    title: "Executive Board Briefing",
                    rows: "Quarterly P&L + NLP Memo",
                    desc: "Financial revenue statements with unstructured executive text report for NLP NLP synthesis.",
                    icon: FileText,
                    fn: () => handleAddDoc(generateFinancialDocSample()),
                    tag: "P&L & Strategic Text",
                  },
                ].map((item) => {
                  const ItemIcon = item.icon;
                  return (
                    <div
                      key={item.title}
                      onClick={item.fn}
                      className="group cursor-pointer rounded-xl border border-border bg-surface p-4 space-y-2 hover:border-primary/50 hover:shadow-lift transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:scale-105 transition-transform">
                            <ItemIcon className="size-4" />
                          </span>
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                            {item.tag}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
                        <span className="font-mono text-[11px] text-muted-foreground">{item.rows}</span>
                        <span className="font-bold text-primary flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                          Load Dataset →
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Expandable & Contractable Frosted Studio Quick-Dock */}
        {analysis && !isPresentation && (
          <QuickDock
            analysis={analysis}
            currentTab={tab}
            onSelectTab={handleSelectTab}
            onOpenSearch={() => setSearchOpen(true)}
            isPresentation={isPresentation}
            tables={analysis.tables}
            activeTableId={activeTable?.id}
            onSelectTable={setTableId}
            onTogglePresentation={() => {
              setIsPresentation(!isPresentation);
              toast.success(isPresentation ? "Exited Presentation View" : "Entered Executive Presentation Mode");
            }}
          />
        )}
      </main>

      {/* Clean Light-Themed Footer */}
      <footer className="mt-12 border-t border-border bg-surface py-6 text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <p>
            Nexus BI · 100% Client-Side Architecture · Completely Free & Standalone
          </p>
          <p className="flex items-center gap-1.5 font-mono text-[11px]">
            <ShieldCheck className="size-3.5 text-success" /> End-to-End Privacy Guaranteed
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
