import { useState, useEffect, useMemo, useCallback, useRef } from "react";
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
  Search,
  FileSpreadsheet,
  Globe,
  Briefcase,
  Compass,
  Star,
  History,
  HelpCircle,
  X,
  Keyboard,
  RotateCcw,
  Edit3,
  Download,
  Zap,
  Moon,
  Sun,
  Maximize2,
  Minimize2,
  FileDown,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import type { TabId } from "@/App";
import type { TableProfile, Analysis } from "@/lib/analyzer/types";
import { exportCsvSummary, exportJson, exportMarkdown, buildMarkdown, printReport } from "@/lib/analyzer/report";

interface QuickDockProps {
  currentTab: TabId;
  onSelectTab: (tab: TabId) => void;
  analysis?: Analysis | null;
  onOpenSearch?: () => void;
  onTogglePresentation?: () => void;
  isPresentation?: boolean;
  tables?: TableProfile[];
  activeTableId?: string;
  onSelectTable?: (id: string) => void;
}

export type DockActionId =
  | TabId
  | "action:dataset"
  | "action:search"
  | "action:theme"
  | "action:fullscreen"
  | "action:hotkeys"
  | "action:pptx"
  | "action:pdf"
  | "action:print"
  | "action:export_csv"
  | "action:export_json"
  | "action:export_markdown"
  | "action:copy_summary"
  | "action:sql"
  | "action:present"
  | "action:ai"
  | "action:audio"
  | "action:cleanse"
  | "action:correlations"
  | "action:distributions"
  | "action:pivot";

interface DockItem {
  id: DockActionId;
  label: string;
  category: "exec" | "biz" | "vis" | "ops" | "actions";
  icon: typeof Sparkles;
  defaultKey: string;
  desc: string;
  isSecondaryAction?: boolean;
}

const ALL_DOCK_ITEMS: DockItem[] = [
  // 1. Executive & AI (Primary)
  { id: "overview", label: "Overview", category: "exec", icon: Sparkles, defaultKey: "1", desc: "Executive KPI Summary" },
  { id: "cockpit", label: "Cockpit", category: "exec", icon: LayoutDashboard, defaultKey: "0", desc: "Real-time Metrics Dashboard" },
  { id: "slides", label: "Slide Deck", category: "exec", icon: Presentation, defaultKey: "5", desc: "16:9 Presentation Studio" },
  { id: "audio", label: "Voice AI", category: "exec", icon: Mic, defaultKey: "6", desc: "Spoken Audio Briefing" },
  { id: "dossier", label: "PDF Dossier", category: "exec", icon: Printer, defaultKey: "9", desc: "Multi-page Board Dossier" },
  { id: "ai", label: "AI Co-Pilot", category: "exec", icon: Brain, defaultKey: "A", desc: "Interactive LLM Strategy" },

  // 2. Business & Growth (Primary)
  { id: "financial", label: "Financials", category: "biz", icon: DollarSign, defaultKey: "4", desc: "Unit Economics & Margins" },
  { id: "funnel", label: "Funnel Velocity", category: "biz", icon: GitPullRequest, defaultKey: "8", desc: "Conversion Stage Pipeline" },
  { id: "business", label: "RFM Cohorts", category: "biz", icon: Users, defaultKey: "B", desc: "Customer Retention Analysis" },
  { id: "strategy", label: "SWOT Strategy", category: "biz", icon: Compass, defaultKey: "S", desc: "Competitive Positioning" },
  { id: "predictive", label: "Forecast", category: "biz", icon: TrendingUp, defaultKey: "P", desc: "Time-Series Projections" },
  { id: "scenario", label: "Simulator", category: "biz", icon: SlidersHorizontal, defaultKey: "M", desc: "What-If Sensitivity Engine" },
  { id: "geo", label: "Geospatial", category: "biz", icon: Globe, defaultKey: "G", desc: "Territorial Market Map" },
  { id: "operations", label: "Operations", category: "biz", icon: Briefcase, defaultKey: "O", desc: "Supply Chain & ABC Inventory" },

  // 3. Visuals & Data (Primary)
  { id: "charts", label: "Chart Studio", category: "vis", icon: BarChart3, defaultKey: "2", desc: "Dual Y-Axis Custom Visuals" },
  { id: "tables", label: "Data Records", category: "vis", icon: Table2, defaultKey: "3", desc: "Full Dataset Grid & Sorting" },
  { id: "pivot", label: "Pivot Matrix", category: "vis", icon: TableProperties, defaultKey: "7", desc: "Multi-Dimensional Aggregator" },
  { id: "distributions", label: "Distributions", category: "vis", icon: Activity, defaultKey: "D", desc: "Histograms & Boxplots" },
  { id: "relations", label: "Correlations", category: "vis", icon: GitCompareArrows, defaultKey: "R", desc: "Pearson Network & Regression" },

  // 4. Data Ops & Health (Primary)
  { id: "etl", label: "ETL Cleanser", category: "ops", icon: Wand2, defaultKey: "E", desc: "Sanitization & Deduplication" },
  { id: "calculated", label: "Custom Cols", category: "ops", icon: PlusSquare, defaultKey: "C", desc: "Dynamic Mathematical Fields" },
  { id: "join", label: "Table Joiner", category: "ops", icon: Network, defaultKey: "J", desc: "In-Browser Relational Joins" },
  { id: "anomalies", label: "Anomaly Audit", category: "ops", icon: ShieldAlert, defaultKey: "N", desc: "Z-Score Outlier Scanner" },
  { id: "formulas", label: "Formulas & SQL", category: "ops", icon: Code2, defaultKey: "F", desc: "ANSI SQL Execution Terminal" },
  { id: "quality", label: "Data Hygiene", category: "ops", icon: ShieldCheck, defaultKey: "Q", desc: "Integrity Diagnostic Score" },

  // 5. Extended Secondary Quick Actions & Utilities (Comprehensive Suite)
  { id: "action:theme", label: "Dark/Light Mode", category: "actions", icon: Moon, defaultKey: "L", desc: "Switch Visual Theme", isSecondaryAction: true },
  { id: "action:search", label: "Spotlight Search", category: "actions", icon: Search, defaultKey: "K", desc: "Universal Search (Ctrl+K)", isSecondaryAction: true },
  { id: "action:dataset", label: "Dataset Switcher", category: "actions", icon: FileSpreadsheet, defaultKey: "T", desc: "Switch Active Data Table", isSecondaryAction: true },
  { id: "action:fullscreen", label: "Fullscreen View", category: "actions", icon: Maximize2, defaultKey: "H", desc: "Toggle App Fullscreen", isSecondaryAction: true },
  { id: "action:hotkeys", label: "Hotkey Customizer", category: "actions", icon: Keyboard, defaultKey: "?", desc: "Remap Keyboard Shortcuts", isSecondaryAction: true },
  { id: "action:pptx", label: "PPTX Presentation", category: "actions", icon: Presentation, defaultKey: "X", desc: "Export 16:9 Slide Deck", isSecondaryAction: true },
  { id: "action:pdf", label: "PDF Board Dossier", category: "actions", icon: Printer, defaultKey: "Y", desc: "Print Board Dossier", isSecondaryAction: true },
  { id: "action:print", label: "Browser Print View", category: "actions", icon: Printer, defaultKey: "I", desc: "Open Browser Print Dialog", isSecondaryAction: true },
  { id: "action:export_csv", label: "Download CSV Summary", category: "actions", icon: FileDown, defaultKey: "W", desc: "Export Column Summary CSV", isSecondaryAction: true },
  { id: "action:export_json", label: "Download JSON Profile", category: "actions", icon: Download, defaultKey: "J", desc: "Export Analytical JSON", isSecondaryAction: true },
  { id: "action:export_markdown", label: "Export Markdown Report", category: "actions", icon: FileText, defaultKey: "M", desc: "Download Markdown Analysis", isSecondaryAction: true },
  { id: "action:copy_summary", label: "Copy Key Findings", category: "actions", icon: Copy, defaultKey: "C", desc: "Copy KPI Highlights to Clipboard", isSecondaryAction: true },
  { id: "action:sql", label: "SQL Terminal", category: "actions", icon: Code2, defaultKey: "Z", desc: "ANSI SQL Query Terminal", isSecondaryAction: true },
  { id: "action:present", label: "Executive Mode", category: "actions", icon: Presentation, defaultKey: "V", desc: "Toggle Presentation View", isSecondaryAction: true },
  { id: "action:ai", label: "AI Co-Pilot", category: "actions", icon: Brain, defaultKey: "U", desc: "Launch AI Strategy Studio", isSecondaryAction: true },
  { id: "action:audio", label: "Voice AI Briefing", category: "actions", icon: Mic, defaultKey: "6", desc: "Listen to Voice Briefing", isSecondaryAction: true },
  { id: "action:cleanse", label: "ETL Sanitizer", category: "actions", icon: Wand2, defaultKey: "E", desc: "Cleanse Data & Remove Duplicates", isSecondaryAction: true },
  { id: "action:correlations", label: "Correlation Matrix", category: "actions", icon: GitCompareArrows, defaultKey: "R", desc: "Explore Variable Relationships", isSecondaryAction: true },
  { id: "action:distributions", label: "Distributions & Outliers", category: "actions", icon: Activity, defaultKey: "D", desc: "Inspect Value Distributions", isSecondaryAction: true },
  { id: "action:pivot", label: "Pivot Matrix Hub", category: "actions", icon: TableProperties, defaultKey: "7", desc: "Multi-Dimensional Pivot Grid", isSecondaryAction: true },
];

export function QuickDock({
  analysis,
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
  const [activeCategory, setActiveCategory] = useState<"all" | "exec" | "biz" | "vis" | "ops" | "actions" | "favs">("all");
  const [dockFilterQuery, setDockFilterQuery] = useState("");
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [showHotkeyModal, setShowHotkeyModal] = useState(false);
  const [editingItemId, setEditingItemId] = useState<DockActionId | null>(null);

  // Floating Unclipped Tooltip State on Dock Root Level
  const [activeTooltip, setActiveTooltip] = useState<{
    label: string;
    keyNum?: string;
    left: number;
  } | null>(null);

  // Dark Mode Theme State
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return document.documentElement.classList.contains("dark") ||
      window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const toggleTheme = useCallback(() => {
    const isDark = document.documentElement.classList.toggle("dark");
    setIsDarkMode(isDark);
    try {
      localStorage.setItem("nexus_theme", isDark ? "dark" : "light");
    } catch {}
    toast.success(isDark ? "Switched to Sleek Dark Mode 🌙" : "Switched to Crisp Light Mode ☀️");
  }, []);

  // Visited Tab History
  const [recentTabs, setRecentTabs] = useState<TabId[]>([]);
  useEffect(() => {
    setRecentTabs((prev) => {
      const filtered = prev.filter((t) => t !== currentTab);
      return [currentTab, ...filtered].slice(0, 4);
    });
  }, [currentTab]);

  // Primary Favorite Studios (Enforcing Minimum 4)
  const [favoriteStudios, setFavoriteStudios] = useState<TabId[]>(() => {
    try {
      const saved = localStorage.getItem("nexus_favorite_primary_studios_v3");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 4) return parsed;
      }
    } catch {}
    return ["overview", "charts", "tables", "financial", "slides", "audio"];
  });

  // Secondary Favorite Actions (Right Cluster, Enforcing min 3)
  const [favoriteSecondaryActions, setFavoriteSecondaryActions] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("nexus_favorite_secondary_actions_v4");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 3) return parsed;
      }
    } catch {}
    return ["action:dataset", "action:search", "action:theme", "action:fullscreen", "action:hotkeys"];
  });

  // User-Customized Hotkeys (Persisted in localStorage)
  const [customHotkeys, setCustomHotkeys] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem("nexus_custom_hotkeys");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const getEffectiveKey = useCallback((itemId: DockActionId) => {
    return (customHotkeys[itemId] || ALL_DOCK_ITEMS.find((d) => d.id === itemId)?.defaultKey || "").toUpperCase();
  }, [customHotkeys]);

  const setItemHotkey = (itemId: DockActionId, newKey: string) => {
    const cleanKey = newKey.trim().toUpperCase();
    if (!cleanKey) return;

    const conflict = Object.entries(customHotkeys).find(([k, v]) => k !== itemId && v === cleanKey)
      || ALL_DOCK_ITEMS.find((d) => d.id !== itemId && !customHotkeys[d.id] && d.defaultKey === cleanKey);

    const updated = { ...customHotkeys, [itemId]: cleanKey };
    setCustomHotkeys(updated);
    try {
      localStorage.setItem("nexus_custom_hotkeys", JSON.stringify(updated));
    } catch {}

    const itemObj = ALL_DOCK_ITEMS.find((d) => d.id === itemId);
    if (conflict) {
      toast.success(`Key '${cleanKey}' assigned to ${itemObj?.label} (Replaced conflict)`);
    } else {
      toast.success(`Key '${cleanKey}' bound to ${itemObj?.label}!`);
    }
    setEditingItemId(null);
  };

  const resetAllHotkeys = () => {
    setCustomHotkeys({});
    try {
      localStorage.removeItem("nexus_custom_hotkeys");
    } catch {}
    toast.success("Restored factory default hotkeys");
  };

  // Toggle Primary Studio Favorite (MINIMUM 4)
  const toggleStudioFavorite = (tabId: TabId, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteStudios((prev) => {
      const exists = prev.includes(tabId);
      if (exists) {
        if (prev.length <= 4) {
          toast.warning("Minimum 4 favorite studios required on the dock");
          return prev;
        }
        const updated = prev.filter((t) => t !== tabId);
        try {
          localStorage.setItem("nexus_favorite_primary_studios_v3", JSON.stringify(updated));
        } catch {}
        toast.info("Removed from favorite studios");
        return updated;
      } else {
        const updated = [...prev, tabId];
        try {
          localStorage.setItem("nexus_favorite_primary_studios_v3", JSON.stringify(updated));
        } catch {}
        toast.info("Pinned to favorite studios ⭐");
        return updated;
      }
    });
  };

  // Toggle Secondary Action Favorite (MINIMUM 3)
  const toggleSecondaryActionFavorite = (actionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteSecondaryActions((prev) => {
      const exists = prev.includes(actionId);
      if (exists) {
        if (prev.length <= 3) {
          toast.warning("Keep at least 3 secondary actions in the dock");
          return prev;
        }
        const updated = prev.filter((a) => a !== actionId);
        try {
          localStorage.setItem("nexus_favorite_secondary_actions_v4", JSON.stringify(updated));
        } catch {}
        toast.info("Removed secondary action from dock");
        return updated;
      } else {
        const updated = [...prev, actionId];
        try {
          localStorage.setItem("nexus_favorite_secondary_actions_v4", JSON.stringify(updated));
        } catch {}
        toast.info("Pinned secondary action to dock ⭐");
        return updated;
      }
    });
  };

  // BOUNDED STEPPED HORIZONTAL SCROLL FOR PRIMARY SECTION (ALWAYS 4 ICONS VISIBLE, NO OVER-SCROLL)
  const primaryScrollRef = useRef<HTMLDivElement | null>(null);
  const isPrimaryScrollingRef = useRef(false);

  useEffect(() => {
    const el = primaryScrollRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (isPrimaryScrollingRef.current) return;

      const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 4) return;

      isPrimaryScrollingRef.current = true;
      const step = Math.sign(delta) * 32;
      const maxScroll = Math.max(0, (favoriteStudios.length - 4) * 32);
      const target = Math.max(0, Math.min(maxScroll, el.scrollLeft + step));

      el.scrollTo({
        left: target,
        behavior: "smooth",
      });

      setTimeout(() => {
        isPrimaryScrollingRef.current = false;
      }, 70);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [favoriteStudios.length]);

  // BOUNDED STEPPED HORIZONTAL SCROLL FOR SECONDARY SECTION (ALWAYS 3 ICONS VISIBLE, NO OVER-SCROLL)
  const secondaryScrollRef = useRef<HTMLDivElement | null>(null);
  const isSecondaryScrollingRef = useRef(false);

  useEffect(() => {
    const el = secondaryScrollRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (isSecondaryScrollingRef.current) return;

      const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 4) return;

      isSecondaryScrollingRef.current = true;
      const step = Math.sign(delta) * 32;
      const maxScroll = Math.max(0, (favoriteSecondaryActions.length - 3) * 32);
      const target = Math.max(0, Math.min(maxScroll, el.scrollLeft + step));

      el.scrollTo({
        left: target,
        behavior: "smooth",
      });

      setTimeout(() => {
        isSecondaryScrollingRef.current = false;
      }, 70);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [favoriteSecondaryActions.length]);

  const expandedGridRef = useRef<HTMLDivElement | null>(null);

  const activeTable = tables.find((t) => t.id === activeTableId) || tables[0];

  const handleActionClick = (itemId: DockActionId) => {
    if (itemId === "action:search") {
      setShowTablePicker(false);
      onOpenSearch?.();
    } else if (itemId === "action:theme") {
      setShowTablePicker(false);
      toggleTheme();
    } else if (itemId === "action:fullscreen") {
      setShowTablePicker(false);
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
        toast.info("Entered Fullscreen Mode");
      } else {
        document.exitFullscreen().catch(() => {});
        toast.info("Exited Fullscreen Mode");
      }
    } else if (itemId === "action:dataset") {
      setShowTablePicker((prev) => !prev);
      return; // Do not collapse dock
    } else if (itemId === "action:present") {
      setShowTablePicker(false);
      onTogglePresentation?.();
    } else if (itemId === "action:export_csv") {
      setShowTablePicker(false);
      if (analysis) {
        exportCsvSummary(analysis);
        toast.success("Exported Analytical Column Summary to CSV");
      }
    } else if (itemId === "action:export_json") {
      setShowTablePicker(false);
      if (analysis) {
        exportJson(analysis);
        toast.success("Exported Analytical JSON profile");
      }
    } else if (itemId === "action:export_markdown") {
      setShowTablePicker(false);
      if (analysis) {
        exportMarkdown(analysis);
        toast.success("Exported Analysis Report to Markdown");
      }
    } else if (itemId === "action:copy_summary") {
      setShowTablePicker(false);
      if (analysis) {
        const md = buildMarkdown(analysis);
        navigator.clipboard.writeText(md).then(() => {
          toast.success("Copied Full Intelligence Summary to Clipboard 📋");
        });
      }
    } else if (itemId === "action:print") {
      setShowTablePicker(false);
      printReport();
    } else if (itemId === "action:pptx") {
      setShowTablePicker(false);
      onSelectTab("slides");
      toast.info("Opened Slide Deck Studio (PPTX Export Ready)");
    } else if (itemId === "action:pdf") {
      setShowTablePicker(false);
      onSelectTab("dossier");
      toast.info("Opened PDF Dossier (Print Ready)");
    } else if (itemId === "action:sql") {
      setShowTablePicker(false);
      onSelectTab("formulas");
      toast.info("Opened SQL Terminal");
    } else if (itemId === "action:ai") {
      setShowTablePicker(false);
      onSelectTab("ai");
      toast.info("Opened AI Co-Pilot Strategy Studio");
    } else if (itemId === "action:audio") {
      setShowTablePicker(false);
      onSelectTab("audio");
      toast.info("Opened Voice AI Audio Briefing");
    } else if (itemId === "action:cleanse") {
      setShowTablePicker(false);
      onSelectTab("etl");
      toast.info("Opened ETL Cleanser & Sanitizer");
    } else if (itemId === "action:correlations") {
      setShowTablePicker(false);
      onSelectTab("relations");
      toast.info("Opened Correlation Matrix");
    } else if (itemId === "action:distributions") {
      setShowTablePicker(false);
      onSelectTab("distributions");
      toast.info("Opened Value Distributions");
    } else if (itemId === "action:pivot") {
      setShowTablePicker(false);
      onSelectTab("pivot");
      toast.info("Opened Multi-Dimensional Pivot Matrix");
    } else if (itemId === "action:hotkeys") {
      setShowTablePicker(false);
      setShowHotkeyModal(true);
    } else {
      setShowTablePicker(false);
      onSelectTab(itemId as TabId);
    }
    setIsExpanded(false);
  };

  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const dockContainerRef = useRef<HTMLDivElement | null>(null);

  // Show Tooltip Handler
  const showTooltip = (e: React.MouseEvent<HTMLElement>, label: string, keyNum?: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const dockRect = dockContainerRef.current?.getBoundingClientRect();
    if (!dockRect) return;
    setActiveTooltip({
      label,
      keyNum,
      left: rect.left + rect.width / 2 - dockRect.left,
    });
  };

  const hideTooltip = () => {
    setActiveTooltip(null);
  };

  // Smart Leave-Only Timer
  const clearInactivityTimer = useCallback(() => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
  }, []);

  const startLeaveTimer = useCallback(() => {
    clearInactivityTimer();
    hideTooltip();
    if (isExpanded) {
      inactivityTimerRef.current = setTimeout(() => {
        setIsExpanded(false);
        setShowTablePicker(false);
      }, 5000);
    }
  }, [isExpanded, clearInactivityTimer]);

  useEffect(() => {
    return () => clearInactivityTimer();
  }, [clearInactivityTimer]);

  // Lock Body Scroll only for expanded dock or hotkey modal
  useEffect(() => {
    if (isExpanded || showHotkeyModal) {
      const origBodyOverflow = document.body.style.overflow;
      const origHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = origBodyOverflow;
        document.documentElement.style.overflow = origHtmlOverflow;
      };
    }
  }, [isExpanded, showHotkeyModal]);

  const activeItem = ALL_DOCK_ITEMS.find((item) => item.id === currentTab) || ALL_DOCK_ITEMS[0];
  const ActiveIcon = activeItem.icon;

  const filteredItems = useMemo(() => {
    let list = ALL_DOCK_ITEMS;
    if (activeCategory === "favs") {
      list = list.filter((item) => favoriteStudios.includes(item.id as TabId) || favoriteSecondaryActions.includes(item.id));
    } else if (activeCategory === "actions") {
      list = list.filter((item) => item.isSecondaryAction);
    } else if (activeCategory !== "all") {
      list = list.filter((item) => item.category === activeCategory);
    }
    if (dockFilterQuery.trim()) {
      const q = dockFilterQuery.toLowerCase();
      list = list.filter((item) => item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q));
    }
    return list;
  }, [activeCategory, dockFilterQuery, favoriteStudios, favoriteSecondaryActions]);

  // SMOOTH 1-ROW STEPPED VERTICAL SCROLL FOR EXPANDED MEGA-DOCK (20 VISIBLE AT ONCE, 1 ROW PER TICK)
  const isGridScrollingRef = useRef(false);

  useEffect(() => {
    if (!isExpanded) return;
    const el = expandedGridRef.current;
    if (!el) return;

    const onGridWheel = (e: WheelEvent) => {
      if (el.scrollHeight <= el.clientHeight) return;
      e.preventDefault();
      e.stopPropagation();
      if (isGridScrollingRef.current) return;

      const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 4) return;

      isGridScrollingRef.current = true;
      const rowHeight = 58; // 52px card height + 6px gap
      const totalRows = Math.ceil(filteredItems.length / 4);
      const maxRowsToScroll = Math.max(0, totalRows - 5);
      const maxScroll = maxRowsToScroll * rowHeight;

      const target = Math.max(0, Math.min(maxScroll, el.scrollTop + Math.sign(delta) * rowHeight));

      el.scrollTo({
        top: target,
        behavior: "smooth",
      });

      setTimeout(() => {
        isGridScrollingRef.current = false;
      }, 90);
    };

    el.addEventListener("wheel", onGridWheel, { passive: false });
    return () => el.removeEventListener("wheel", onGridWheel);
  }, [isExpanded, filteredItems.length]);

  // Global Hotkey Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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

      if (e.key === "Escape") {
        if (editingItemId) {
          setEditingItemId(null);
          return;
        }
        if (showHotkeyModal) {
          setShowHotkeyModal(false);
          return;
        }
        if (showTablePicker) {
          setShowTablePicker(false);
          return;
        }
        if (isExpanded) setIsExpanded(false);
        return;
      }

      if (e.key === "?") {
        e.preventDefault();
        setShowHotkeyModal((prev) => !prev);
        return;
      }

      const pressedKey = e.key.toUpperCase();
      const matched = ALL_DOCK_ITEMS.find((item) => getEffectiveKey(item.id) === pressedKey);
      if (matched) {
        e.preventDefault();
        handleActionClick(matched.id);
        toast.info(`Triggered ${matched.label} [${getEffectiveKey(matched.id)}]`, { duration: 1200 });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isExpanded, showTablePicker, showHotkeyModal, editingItemId, getEffectiveKey]);

  return (
    <>
      <aside
        ref={dockContainerRef}
        aria-label="Studio Quick Dock"
        onMouseEnter={clearInactivityTimer}
        onMouseLeave={startLeaveTimer}
        onFocus={clearInactivityTimer}
        onBlur={startLeaveTimer}
        className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 z-40 transition-all duration-300 ease-out select-none"
      >
        {/* Unclipped Custom Floating Tooltip */}
        {activeTooltip && !isExpanded && !showTablePicker && (
          <div
            className="pointer-events-none absolute -top-9 z-50 -translate-x-1/2 flex items-center gap-1.5 rounded-lg border border-border/90 bg-surface/98 backdrop-blur-2xl px-2.5 py-1 text-[11px] font-bold text-foreground shadow-lift animate-in fade-in zoom-in-95 duration-100 whitespace-nowrap"
            style={{ left: activeTooltip.left }}
          >
            <span>{activeTooltip.label}</span>
            {activeTooltip.keyNum && (
              <kbd className="rounded bg-primary/10 text-primary border border-primary/25 px-1 py-0.2 font-mono font-black text-[9px]">
                {activeTooltip.keyNum}
              </kbd>
            )}
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-border/90" />
          </div>
        )}

        {/* UNCLIPPED POPUP: Fast Dataset Table Switcher Popover */}
        {showTablePicker && !isExpanded && (
          <div
            onMouseEnter={clearInactivityTimer}
            className="absolute bottom-12 left-1/2 -translate-x-1/2 w-64 rounded-2xl border border-border/90 bg-surface/98 backdrop-blur-2xl p-2 shadow-2xl animate-in fade-in zoom-in-95 duration-150 z-50 select-none"
          >
            <div className="flex items-center justify-between border-b border-border/70 pb-1.5 px-2 text-[11px] font-bold text-foreground">
              <div className="flex items-center gap-1.5 text-primary">
                <FileSpreadsheet className="size-3.5" />
                <span>Switch Active Dataset</span>
              </div>
              <span className="font-mono text-[9px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold">
                {tables.length} Tables
              </span>
            </div>

            <div className="mt-1.5 max-h-52 overflow-y-auto no-scrollbar space-y-1">
              {tables.map((t) => {
                const isActive = activeTableId === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      onSelectTable?.(t.id);
                      setShowTablePicker(false);
                      toast.success(`Switched dataset to ${t.name}`);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs text-left transition-all ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-2xs font-bold"
                        : "text-foreground hover:bg-secondary"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[11px] flex items-center gap-1">
                        <span>{t.name}</span>
                        {isActive && <Check className="size-3 text-emerald-300 shrink-0" />}
                      </p>
                      <p className={`text-[9px] truncate ${isActive ? "text-white/80" : "text-muted-foreground"}`}>{t.docName}</p>
                    </div>
                    <span className={`font-mono text-[10px] shrink-0 ${isActive ? "text-white" : "text-muted-foreground"}`}>
                      {t.rowCount.toLocaleString()} rows
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 1. CONTRACTED STATE: Dynamically Sizing Adaptive Frosted Capsule */}
        {!isExpanded ? (
          <div className="flex items-center gap-1.5 rounded-full border border-border/80 bg-surface/92 backdrop-blur-2xl px-2.5 py-1.5 shadow-lift ring-1 ring-white/10 dark:ring-white/5 hover:border-primary/50 transition-all duration-300 ease-out max-w-[95vw]">
            {/* Active Studio Indicator Button (Proportional & Non-Bulky) */}
            <button
              onClick={() => {
                setIsExpanded(true);
                clearInactivityTimer();
              }}
              onMouseEnter={(e) => showTooltip(e, `Active: ${activeItem.label}`, "Click to Expand")}
              onMouseLeave={hideTooltip}
              className="flex items-center gap-1.5 rounded-lg bg-primary/10 border border-primary/20 px-2 py-1 text-xs font-bold text-foreground hover:bg-primary/15 transition-all shrink-0"
            >
              <ActiveIcon className="size-3.5 text-primary shrink-0" />
              <span className="truncate max-w-[95px] text-[11px] font-extrabold text-foreground">{activeItem.label}</span>
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            </button>

            <div className="h-4 w-px bg-border/70 mx-0.5 shrink-0" />

            {/* PRIMARY STUDIOS: EXACTLY 4 VISIBLE ICONS WITH BOUNDED STEPPED WHEEL SCROLL */}
            <div
              ref={primaryScrollRef}
              className="flex items-center gap-1 overflow-x-auto no-scrollbar w-[124px] h-7 shrink-0 select-none scroll-smooth snap-x snap-mandatory"
            >
              {favoriteStudios.map((favId) => {
                const item = ALL_DOCK_ITEMS.find((d) => d.id === favId);
                if (!item) return null;
                const Icon = item.icon;
                const on = currentTab === item.id;
                const effKey = getEffectiveKey(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => handleActionClick(item.id)}
                    onMouseEnter={(e) => showTooltip(e, item.label, effKey)}
                    onMouseLeave={hideTooltip}
                    className={`snap-start relative flex items-center justify-center size-7 rounded-lg transition-all duration-150 shrink-0 ${
                      on
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    <Icon className="size-3.5" />
                  </button>
                );
              })}
            </div>

            <div className="h-4 w-px bg-border/70 mx-0.5 shrink-0" />

            {/* SECONDARY UTILITY ACTIONS: EXACTLY 3 VISIBLE ICONS WITH BOUNDED STEPPED WHEEL SCROLL */}
            <div
              ref={secondaryScrollRef}
              className="flex items-center gap-1 overflow-x-auto no-scrollbar w-[92px] h-7 shrink-0 select-none scroll-smooth snap-x snap-mandatory"
            >
              {favoriteSecondaryActions.map((actId) => {
                const item = ALL_DOCK_ITEMS.find((d) => d.id === actId);
                if (!item) return null;
                const isTheme = actId === "action:theme";
                const isDataset = actId === "action:dataset";
                const Icon = isTheme ? (isDarkMode ? Sun : Moon) : item.icon;
                const effKey = getEffectiveKey(item.id);

                return (
                  <button
                    key={actId}
                    onClick={() => handleActionClick(item.id)}
                    onMouseEnter={(e) => showTooltip(e, isDataset ? `Dataset (${activeTable?.name || "Table"})` : item.label, effKey)}
                    onMouseLeave={hideTooltip}
                    className={`snap-start relative flex items-center justify-center size-7 rounded-lg transition-all shrink-0 ${
                      isDataset && showTablePicker
                        ? "bg-primary/20 text-primary border border-primary/30"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    <Icon className={`size-3.5 ${isTheme ? (isDarkMode ? "text-amber-400" : "text-indigo-400") : isDataset ? "text-primary" : ""}`} />
                  </button>
                );
              })}
            </div>

            {/* Expand Full Workstations Pill */}
            <button
              onClick={() => {
                setIsExpanded(true);
                clearInactivityTimer();
              }}
              onMouseEnter={(e) => showTooltip(e, "Expand All Studios & Tools")}
              onMouseLeave={hideTooltip}
              className="flex items-center gap-1 rounded-lg bg-secondary hover:bg-primary/10 hover:text-primary px-2 py-1 text-[11px] font-bold text-muted-foreground transition-all shrink-0"
            >
              <span>All ({ALL_DOCK_ITEMS.length})</span>
              <ChevronUp className="size-3.5" />
            </button>
          </div>
        ) : (
          /* 2. EXPANDED STATE: Full Studio Mega Dock with Smoothly Scrollable Grid */
          <div
            onMouseEnter={clearInactivityTimer}
            onMouseLeave={startLeaveTimer}
            className="flex flex-col gap-2.5 rounded-3xl border border-border/90 bg-surface/98 backdrop-blur-2xl p-4 shadow-lift ring-1 ring-white/10 dark:ring-white/5 max-w-[95vw] lg:max-w-4xl animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Header Controls, Filter Tabs & Search */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5 px-1 text-xs">
              {/* Category Filter Chips */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {[
                  { id: "all", label: `All (${ALL_DOCK_ITEMS.length})` },
                  { id: "favs", label: `Starred (${favoriteStudios.length + favoriteSecondaryActions.length})` },
                  { id: "actions", label: `Secondary Actions (${ALL_DOCK_ITEMS.filter(d => d.isSecondaryAction).length})` },
                  { id: "exec", label: "Executive (6)" },
                  { id: "biz", label: "Business (8)" },
                  { id: "vis", label: "Visuals (5)" },
                  { id: "ops", label: "Data Ops (6)" },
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

              {/* Dock Filter Search, Customizer & Collapse */}
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  type="text"
                  value={dockFilterQuery}
                  onChange={(e) => setDockFilterQuery(e.target.value)}
                  onFocus={clearInactivityTimer}
                  placeholder="Filter studios & tools..."
                  className="w-28 sm:w-40 rounded-lg border border-border bg-surface px-2 py-1 text-[11px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-hidden"
                />

                <button
                  onClick={() => setShowHotkeyModal(true)}
                  className="flex size-7 items-center justify-center rounded-lg border border-border/70 text-muted-foreground hover:bg-secondary hover:text-foreground transition-all"
                  title="Customize Hotkeys & Pinned Actions (?)"
                >
                  <Keyboard className="size-3.5" />
                </button>

                <button
                  onClick={() => {
                    setIsExpanded(false);
                    setDockFilterQuery("");
                  }}
                  className="flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1 text-[11px] font-bold text-muted-foreground hover:text-foreground transition-colors"
                  title="Collapse Dock (Esc)"
                >
                  <span>Collapse</span>
                  <ChevronDown className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Recently Visited Quick Bar */}
            {recentTabs.length > 1 && (
              <div className="flex items-center gap-1.5 px-1 text-[10px] text-muted-foreground overflow-x-auto no-scrollbar">
                <span className="flex items-center gap-1 font-bold shrink-0">
                  <History className="size-3 text-primary" /> Recent:
                </span>
                {recentTabs.slice(1).map((rId) => {
                  const it = ALL_DOCK_ITEMS.find((d) => d.id === rId);
                  if (!it) return null;
                  return (
                    <button
                      key={rId}
                      onClick={() => {
                        handleActionClick(rId);
                      }}
                      className="rounded-md bg-secondary/80 hover:bg-primary/10 hover:text-primary px-2 py-0.5 font-semibold transition-all shrink-0"
                    >
                      {it.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Workstation Studio Cards Grid (Exactly 20 visible at once in 5 rows, stepped 1 row per scroll) */}
            <div
              ref={expandedGridRef}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5 h-[284px] max-h-[284px] overflow-y-auto no-scrollbar pr-0.5 py-0.5 overscroll-contain select-none scroll-smooth snap-y snap-mandatory"
              style={{ overscrollBehavior: "contain" }}
            >
              {filteredItems.map(({ id, label, icon: Icon, desc, isSecondaryAction }) => {
                const on = currentTab === id;
                const isFav = isSecondaryAction ? favoriteSecondaryActions.includes(id) : favoriteStudios.includes(id as TabId);
                const effKey = getEffectiveKey(id);
                return (
                  <div
                    key={id}
                    onClick={() => {
                      handleActionClick(id);
                      setDockFilterQuery("");
                    }}
                    className={`group snap-start relative flex items-center justify-between gap-2 rounded-xl p-2 h-[52px] text-xs font-bold transition-all duration-150 text-left cursor-pointer shrink-0 ${
                      on
                        ? "bg-primary text-primary-foreground shadow-2xs ring-2 ring-primary/30"
                        : isSecondaryAction
                        ? "bg-primary/5 hover:bg-primary/15 border border-primary/20 text-foreground"
                        : "bg-surface-strong/70 text-foreground hover:bg-secondary hover:-translate-y-0.5 hover:shadow-2xs border border-border/60"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${on ? "bg-white/20 text-white" : "bg-primary/10 text-primary"}`}>
                        <Icon className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold truncate leading-tight flex items-center gap-1">
                          <span>{label}</span>
                          {isSecondaryAction && <Zap className="size-2.5 text-amber-500 shrink-0" />}
                        </p>
                        <p className={`text-[9px] truncate ${on ? "text-white/80" : "text-muted-foreground"}`}>{desc}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {/* Star Favorite Pinning Toggle */}
                      <button
                        onClick={(e) => isSecondaryAction ? toggleSecondaryActionFavorite(id, e) : toggleStudioFavorite(id as TabId, e)}
                        className={`p-1 rounded-md transition-all ${
                          isFav
                            ? "text-amber-400 opacity-100"
                            : "text-muted-foreground/40 opacity-0 group-hover:opacity-100 hover:text-amber-400"
                        }`}
                        title={isFav ? "Unpin from Dock" : "Pin to Dock ⭐"}
                      >
                        <Star className={`size-3 ${isFav ? "fill-current" : ""}`} />
                      </button>

                      {effKey && (
                        <kbd
                          className={`font-mono font-black text-[9px] px-1.5 py-0.5 rounded border shrink-0 ${
                            on
                              ? "bg-white/20 text-white border-white/30"
                              : "bg-foreground/10 text-foreground border-foreground/15"
                          }`}
                        >
                          {effKey}
                        </kbd>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </aside>

      {/* 3. INTERACTIVE HOTKEY & SECONDARY ACTIONS PINNING MODAL */}
      {showHotkeyModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn overscroll-contain">
          <div className="relative max-h-[85vh] w-full max-w-2xl rounded-2xl border border-border bg-surface p-5 shadow-2xl overflow-y-auto space-y-4 overscroll-contain">
            <div className="flex items-center justify-between border-b border-border/80 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Keyboard className="size-4.5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-foreground">Dock Studio & Secondary Action Manager</h3>
                  <p className="text-[11px] text-muted-foreground">Star (⭐) primary studios (min. 4) and customize secondary utility actions (min. 3)</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={resetAllHotkeys}
                  className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-foreground bg-secondary px-2.5 py-1 rounded-lg transition-all"
                  title="Reset to factory default keys"
                >
                  <RotateCcw className="size-3" />
                  <span>Reset Defaults</span>
                </button>
                <button
                  onClick={() => {
                    setShowHotkeyModal(false);
                    setEditingItemId(null);
                  }}
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-all"
                >
                  <X className="size-4.5" />
                </button>
              </div>
            </div>

            {/* Studio & Actions Hotkey Binding Matrix */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {ALL_DOCK_ITEMS.map((item) => {
                const effKey = getEffectiveKey(item.id);
                const isEditing = editingItemId === item.id;
                const isCustom = Boolean(customHotkeys[item.id]);
                const isFav = item.isSecondaryAction
                  ? favoriteSecondaryActions.includes(item.id)
                  : favoriteStudios.includes(item.id as TabId);

                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                      isEditing
                        ? "border-primary bg-primary/10 ring-2 ring-primary/40 shadow-sm"
                        : "border-border/70 bg-surface-strong/40 hover:border-primary/40"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <item.icon className="size-4 text-primary shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-foreground truncate flex items-center gap-1">
                          <span>{item.label}</span>
                          {item.isSecondaryAction && <span className="text-[9px] bg-primary/10 text-primary px-1 rounded font-bold">Secondary Action</span>}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate">{item.desc}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Star Favorite Toggle */}
                      <button
                        onClick={(e) => item.isSecondaryAction ? toggleSecondaryActionFavorite(item.id, e) : toggleStudioFavorite(item.id as TabId, e)}
                        className={`p-1 rounded-md transition-all ${
                          isFav ? "text-amber-400" : "text-muted-foreground/50 hover:text-amber-400"
                        }`}
                        title={isFav ? "Unstar from Dock" : "Star to Dock ⭐"}
                      >
                        <Star className={`size-3.5 ${isFav ? "fill-current" : ""}`} />
                      </button>

                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            maxLength={1}
                            autoFocus
                            placeholder="Key"
                            onKeyDown={(e) => {
                              if (e.key === "Escape") setEditingItemId(null);
                              else if (e.key.length === 1 && /[a-zA-Z0-9\?]/.test(e.key)) {
                                e.preventDefault();
                                setItemHotkey(item.id, e.key);
                              }
                            }}
                            className="w-12 text-center rounded-md border-2 border-primary bg-surface font-mono font-black text-xs text-primary py-0.5 focus:outline-hidden"
                          />
                        </div>
                      ) : (
                        <button
                          onClick={() => setEditingItemId(item.id)}
                          className={`flex items-center gap-1 rounded-lg px-2 py-1 font-mono font-black text-xs transition-all ${
                            isCustom
                              ? "bg-amber-500/15 text-amber-500 border border-amber-500/30 hover:bg-amber-500/25"
                              : "bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20"
                          }`}
                          title="Click to customize this hotkey"
                        >
                          <span>{effKey}</span>
                          <Edit3 className="size-2.5 opacity-60" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-border/80 pt-3 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Primary studios maintain minimum 4 favorites · Secondary actions maintain minimum 3 favorites</span>
              <span>Press <kbd className="rounded border border-border bg-secondary px-1 py-0.5 text-[10px]">Esc</kbd> to close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
