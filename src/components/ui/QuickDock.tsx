import { useState, useEffect, useMemo } from "react";
import {
  Sparkles,
  BarChart3,
  Table2,
  DollarSign,
  Presentation,
  Mic,
  Printer,
  ChevronUp,
  ChevronDown,
  LayoutDashboard,
  Brain,
  TrendingUp,
  Users,
  GitPullRequest,
  SlidersHorizontal,
  TableProperties,
  Activity,
  GitCompareArrows,
  Wand2,
  PlusSquare,
  Network,
  ShieldAlert,
  Code2,
  FileText,
  ShieldCheck,
  Minimize2,
  Maximize2,
  Search,
  Layers,
  FileSpreadsheet,
  Globe,
  Briefcase,
  Compass,
} from "lucide-react";
import { toast } from "sonner";
import type { TabId } from "@/App";
import type { TableProfile } from "@/lib/analyzer/types";

interface QuickDockProps {
  currentTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenSearch?: () => void;
  onTogglePresentation?: () => void;
  isPresentation?: boolean;
  tables?: TableProfile[];
  activeTableId?: string;
  onSelectTable?: (id: string) => void;
  onToggleTheme?: () => void;
  isDark?: boolean;
}

interface DockItem {
  id: TabId;
  label: string;
  category: "exec" | "biz" | "vis" | "ops";
  icon: typeof Sparkles;
  keyNum: string;
}

const DOCK_ITEMS: DockItem[] = [
  // Executive & AI (Keys 1, 5, 6, 9, 0, A)
  { id: "overview", label: "Overview", category: "exec", icon: Sparkles, keyNum: "1" },
  { id: "cockpit", label: "Cockpit", category: "exec", icon: LayoutDashboard, keyNum: "0" },
  { id: "slides", label: "Slide Deck", category: "exec", icon: Presentation, keyNum: "5" },
  { id: "audio", label: "Voice AI", category: "exec", icon: Mic, keyNum: "6" },
  { id: "dossier", label: "PDF Dossier", category: "exec", icon: Printer, keyNum: "9" },
  { id: "ai", label: "AI Co-Pilot", category: "exec", icon: Brain, keyNum: "A" },

  // Business & Growth (Keys 4, 8, B, S, P, M, G, O)
  { id: "financial", label: "Financials", category: "biz", icon: DollarSign, keyNum: "4" },
  { id: "funnel", label: "Funnel Velocity", category: "biz", icon: GitPullRequest, keyNum: "8" },
  { id: "business", label: "RFM Cohorts", category: "biz", icon: Users, keyNum: "B" },
  { id: "strategy", label: "SWOT Strategy", category: "biz", icon: Compass, keyNum: "S" },
  { id: "predictive", label: "Forecast", category: "biz", icon: TrendingUp, keyNum: "P" },
  { id: "scenario", label: "Simulator", category: "biz", icon: SlidersHorizontal, keyNum: "M" },
  { id: "geo", label: "Geospatial", category: "biz", icon: Globe, keyNum: "G" },
  { id: "operations", label: "Operations", category: "biz", icon: Briefcase, keyNum: "O" },

  // Visuals & Data (Keys 2, 3, 7, D, R)
  { id: "charts", label: "Chart Studio", category: "vis", icon: BarChart3, keyNum: "2" },
  { id: "tables", label: "Data Records", category: "vis", icon: Table2, keyNum: "3" },
  { id: "pivot", label: "Pivot Matrix", category: "vis", icon: TableProperties, keyNum: "7" },
  { id: "distributions", label: "Distributions", category: "vis", icon: Activity, keyNum: "D" },
  { id: "relations", label: "Correlations", category: "vis", icon: GitCompareArrows, keyNum: "R" },

  // Data Ops & Health (Keys E, C, J, N, F, Q)
  { id: "etl", label: "ETL Cleanser", category: "ops", icon: Wand2, keyNum: "E" },
  { id: "calculated", label: "Custom Cols", category: "ops", icon: PlusSquare, keyNum: "C" },
  { id: "join", label: "Table Joiner", category: "ops", icon: Network, keyNum: "J" },
  { id: "anomalies", label: "Anomaly Audit", category: "ops", icon: ShieldAlert, keyNum: "N" },
  { id: "formulas", label: "Formulas & SQL", category: "ops", icon: Code2, keyNum: "F" },
  { id: "quality", label: "Data Hygiene", category: "ops", icon: ShieldCheck, keyNum: "Q" },
];

export function QuickDock({
  currentTab,
  onSelectTab,
  onOpenSearch,
  onTogglePresentation,
  isPresentation,
  tables = [],
  activeTableId,
  onSelectTable,
}: QuickDockProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeCategory, setActiveCategory] = useState<"all" | "exec" | "biz" | "vis" | "ops">("all");
  const [showTablePicker, setShowTablePicker] = useState(false);

  const activeItem = DOCK_ITEMS.find((item) => item.id === currentTab) || DOCK_ITEMS[0];
  const ActiveIcon = activeItem.icon;

  const filteredItems = useMemo(
    () => DOCK_ITEMS.filter((item) => activeCategory === "all" || item.category === activeCategory),
    [activeCategory]
  );

  // Global Hotkey System for ALL tabs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is actively typing in an input or textarea or select
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      ) {
        return;
      }

      // Close expanded dock on Escape
      if (e.key === "Escape") {
        if (isExpanded) setIsExpanded(false);
        if (showTablePicker) setShowTablePicker(false);
        return;
      }

      // Match key against DOCK_ITEMS
      const pressedKey = e.key.toUpperCase();
      const matched = DOCK_ITEMS.find((item) => item.keyNum === pressedKey);
      if (matched) {
        e.preventDefault();
        onSelectTab(matched.id);
        toast.info(`Switched to ${matched.label} [${matched.keyNum}]`, { duration: 1200 });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onSelectTab, isExpanded, showTablePicker]);

  return (
    <aside
      aria-label="Studio Quick Dock"
      className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ease-out select-none"
    >
      {/* CONTRACTED STATE (Mini Specular Capsule Dock) */}
      {!isExpanded ? (
        <div className="flex items-center gap-1.5 rounded-full border border-border/90 bg-surface/95 backdrop-blur-2xl px-3 py-1.5 shadow-lift ring-1 ring-white/10 dark:ring-white/5 hover:border-primary/50 transition-all">
          {/* Active Studio Indicator */}
          <button
            onClick={() => setIsExpanded(true)}
            className="flex items-center gap-2 text-xs font-bold text-foreground hover:text-primary transition-colors py-0.5"
            title="Click to expand full workstation dock (All 22 Studios)"
          >
            <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary border border-primary/25">
              <ActiveIcon className="size-3.5" />
            </span>
            <span className="truncate max-w-[110px] text-[11px] font-extrabold text-foreground">{activeItem.label}</span>
            <span className="size-1.5 rounded-full bg-emerald-500 pulse-indicator" />
          </button>

          <div className="h-4 w-px bg-border/80 mx-0.5" />

          {/* Quick Primary Shortlist with Prominent High-Contrast Key Badges */}
          <div className="flex items-center gap-0.5">
            {[
              { id: "overview", label: "Overview", icon: Sparkles, key: "1" },
              { id: "charts", label: "Charts", icon: BarChart3, key: "2" },
              { id: "tables", label: "Grid", icon: Table2, key: "3" },
              { id: "financial", label: "Financial", icon: DollarSign, key: "4" },
              { id: "slides", label: "Slides", icon: Presentation, key: "5" },
            ].map(({ id, label, icon: Icon, key }) => {
              const on = currentTab === id;
              return (
                <button
                  key={id}
                  onClick={() => onSelectTab(id as TabId)}
                  className={`group relative flex items-center justify-center size-7 rounded-full transition-all duration-200 ${
                    on
                      ? "bg-primary text-primary-foreground shadow-2xs scale-105"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground hover:scale-110"
                  }`}
                >
                  <Icon className="size-3.5" />
                  {/* High-Contrast Tooltip with Crisp Key Badge */}
                  <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-popover text-popover-foreground border border-border text-[10px] font-bold px-2 py-0.5 rounded-md shadow-panel whitespace-nowrap flex items-center gap-1.5 z-50">
                    <span>{label}</span>
                    <kbd className="rounded bg-foreground/15 text-foreground px-1 py-0.2 font-mono font-black text-[9px]">
                      {key}
                    </kbd>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="h-4 w-px bg-border/80 mx-0.5" />

          {/* Integrated Dataset Switcher */}
          {tables.length > 1 && (
            <div className="relative">
              <button
                onClick={() => setShowTablePicker(!showTablePicker)}
                className={`flex items-center justify-center size-7 rounded-full transition-all ${
                  showTablePicker
                    ? "bg-primary/15 text-primary border border-primary/30"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
                title={`Active Table: ${tables.find((t) => t.id === activeTableId)?.name || "Table"}`}
              >
                <FileSpreadsheet className="size-3.5 text-primary" />
              </button>

              {showTablePicker && (
                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-48 rounded-xl border border-border bg-surface p-1.5 shadow-lift animate-in fade-in zoom-in-95 duration-100 z-50">
                  <div className="text-[10px] font-bold text-muted-foreground px-2 py-1 uppercase tracking-wider">
                    Switch Dataset
                  </div>
                  {tables.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        onSelectTable?.(t.id);
                        setShowTablePicker(false);
                      }}
                      className={`flex w-full items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-xs text-left transition-colors ${
                        activeTableId === t.id
                          ? "bg-primary/10 text-primary font-bold"
                          : "text-foreground hover:bg-secondary"
                      }`}
                    >
                      <span className="truncate">{t.name}</span>
                      <span className="font-mono text-[9px] text-muted-foreground">{t.rowCount}r</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Expand Full Workstations Trigger */}
          <button
            onClick={() => setIsExpanded(true)}
            className="flex items-center gap-1 rounded-full bg-secondary/80 hover:bg-primary/10 hover:text-primary px-2.5 py-1 text-[11px] font-bold text-muted-foreground transition-all"
            title="Expand Full Studio Mega-Dock (All 22 Workstations)"
          >
            <span>All</span>
            <ChevronUp className="size-3.5" />
          </button>
        </div>
      ) : (
        /* EXPANDED STATE (Full Glassmorphic Studio Mega Dock) */
        <div className="flex flex-col gap-2.5 rounded-3xl border border-border/90 bg-surface/98 backdrop-blur-2xl p-3.5 shadow-lift ring-1 ring-white/10 dark:ring-white/5 max-w-[95vw] lg:max-w-4xl animate-in fade-in zoom-in-95 duration-200">
          {/* Dock Category Header & Actions */}
          <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2 px-1 text-xs">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {[
                { id: "all", label: "All Studios (22)" },
                { id: "exec", label: "Executive & AI" },
                { id: "biz", label: "Business" },
                { id: "vis", label: "Visuals" },
                { id: "ops", label: "Data Ops" },
              ].map(({ id, label }) => (
                <button
                  key={id}
                  onClick={() => setActiveCategory(id as typeof activeCategory)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                    activeCategory === id
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onOpenSearch && (
                <button
                  onClick={onOpenSearch}
                  className="flex items-center gap-1 rounded-lg border border-border/60 bg-surface px-2 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground shadow-2xs"
                  title="Spotlight Search (Ctrl+K)"
                >
                  <Search className="size-3 text-primary" />
                  <span className="hidden sm:inline">Search</span>
                </button>
              )}
              {onTogglePresentation && (
                <button
                  onClick={onTogglePresentation}
                  className="flex items-center gap-1 rounded-lg border border-border/60 bg-surface px-2 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground shadow-2xs"
                  title="Presentation Mode"
                >
                  <Presentation className="size-3 text-primary" />
                  <span className="hidden sm:inline">Present</span>
                </button>
              )}
              <button
                onClick={() => setIsExpanded(false)}
                className="flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1 text-[11px] font-bold text-muted-foreground hover:text-foreground transition-colors"
                title="Collapse Dock (ESC)"
              >
                <span>Collapse</span>
                <ChevronDown className="size-3.5" />
              </button>
            </div>
          </div>

          {/* Workstation Cards Grid with Crystal Clear Key Badges */}
          <div className="flex flex-wrap items-center gap-1.5 max-h-48 overflow-y-auto no-scrollbar py-1">
            {filteredItems.map(({ id, label, icon: Icon, keyNum }) => {
              const on = currentTab === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    onSelectTab(id);
                    setIsExpanded(false);
                  }}
                  className={`group relative flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-150 ${
                    on
                      ? "bg-primary text-primary-foreground shadow-2xs scale-105 ring-2 ring-primary/25"
                      : "bg-surface-strong/80 text-foreground hover:bg-secondary hover:-translate-y-0.5 hover:shadow-2xs border border-border/60"
                  }`}
                >
                  <Icon className={`size-3.5 ${on ? "text-primary-foreground" : "text-primary"}`} />
                  <span className="text-[11px] font-bold whitespace-nowrap">{label}</span>
                  {keyNum && (
                    <kbd
                      className={`font-mono font-black text-[9px] px-1 py-0.2 rounded border shadow-2xs ${
                        on
                          ? "bg-white/20 text-white border-white/30"
                          : "bg-foreground/10 text-foreground border-foreground/15"
                      }`}
                    >
                      {keyNum}
                    </kbd>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
