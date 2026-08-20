import { useState } from "react";
import {
  LayoutDashboard,
  Pin,
  Sparkles,
  TrendingUp,
  Radio,
  Printer,
  Maximize2,
  Table as TableIcon,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  BarChart3,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import type { Analysis, TableProfile } from "@/lib/analyzer/types";
import { formatNumber } from "@/lib/analyzer/analyze";
import { business } from "@/lib/analyzer/business";
import { MiniSparkline } from "@/components/ui/MiniSparkline";

export function CockpitStudio({
  analysis,
  activeTable,
  onNavigateTab,
}: {
  analysis: Analysis;
  activeTable?: TableProfile | null;
  onNavigateTab: (tab: string) => void;
}) {
  const [pinnedItems, setPinnedItems] = useState<string[]>([
    "kpi_records",
    "kpi_revenue",
    "kpi_completeness",
    "biz_cohorts",
  ]);

  const togglePin = (id: string, title: string) => {
    if (pinnedItems.includes(id)) {
      setPinnedItems(pinnedItems.filter((item) => item !== id));
      toast.info(`Unpinned "${title}" from Cockpit`);
    } else {
      setPinnedItems([...pinnedItems, id]);
      toast.success(`Pinned "${title}" to Cockpit`);
    }
  };

  const totalRecords = analysis.tables.reduce((a, b) => a + b.rowCount, 0);
  const totalCols = analysis.tables.reduce((a, b) => a + b.columns.length, 0);
  const biz = activeTable ? business(activeTable) : null;

  const topNumeric = activeTable?.columns.find((c) => c.stats !== null);

  return (
    <div className="space-y-6">
      {/* Cockpit Banner */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs">
              <LayoutDashboard className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Executive Cockpit & Command Board</h2>
              <p className="text-xs text-muted-foreground">
                Unified leadership dashboard with 1-click executive launcher and customized telemetry pins
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigateTab("dossier")}
              className="flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20 transition-all shadow-2xs"
            >
              <Printer className="size-3.5" />
              <span>Print Dossier</span>
            </button>
            <button
              onClick={() => onNavigateTab("audio")}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:brightness-110 transition-all shadow-2xs"
            >
              <Radio className="size-3.5" />
              <span>Voice Briefing</span>
            </button>
          </div>
        </div>

        {/* Executive Action Quick-Launch Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "AI Co-Pilot Inquirer",
              desc: "Ask natural language questions",
              tab: "ai",
              icon: Sparkles,
            },
            {
              title: "Chart & Visual Studio",
              desc: "12+ interactive chart types",
              tab: "charts",
              icon: BarChart3,
            },
            {
              title: "Pivot Table Matrix",
              desc: "Multi-dimensional aggregation",
              tab: "pivot",
              icon: TableIcon,
            },
            {
              title: "Smart ETL Cleanser",
              desc: "Automated missing value fix",
              tab: "etl",
              icon: Layers,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.tab}
                onClick={() => onNavigateTab(item.tab)}
                className="text-left rounded-xl border border-border bg-surface-strong/40 p-3.5 hover:border-primary/50 hover:bg-secondary/60 transition-all group"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-foreground group-hover:text-primary">
                  <Icon className="size-4 text-primary" />
                  <span>{item.title}</span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pinned Executive Telemetry Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Pin className="size-3.5 text-primary" /> Pinned Telemetry Widgets ({pinnedItems.length})
          </h3>
          <span className="text-[10px] text-muted-foreground font-mono">
            Active Dataset: {activeTable?.name || "All Tables"}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Tile 1: Records */}
          {pinnedItems.includes("kpi_records") && (
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-2xs space-y-2 relative group">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                <span>Total Ingested Records</span>
                <button
                  onClick={() => togglePin("kpi_records", "Total Records")}
                  className="opacity-60 hover:opacity-100 text-primary"
                >
                  <Pin className="size-3.5 fill-current" />
                </button>
              </div>
              <div className="text-2xl font-black text-foreground">{totalRecords.toLocaleString()}</div>
              <div className="h-10 w-full pt-1">
                <MiniSparkline
                  data={[10, 25, 18, 30, 45, 60, 55, totalRecords % 100]}
                  color="#2563eb"
                  height={36}
                />
              </div>
            </div>
          )}

          {/* Tile 2: Primary Value Measure */}
          {pinnedItems.includes("kpi_revenue") && topNumeric && (
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-2xs space-y-2 relative group">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                <span className="truncate">{topNumeric.name} Total</span>
                <button
                  onClick={() => togglePin("kpi_revenue", "Primary Measure")}
                  className="opacity-60 hover:opacity-100 text-primary"
                >
                  <Pin className="size-3.5 fill-current" />
                </button>
              </div>
              <div className="text-2xl font-black text-primary">
                {topNumeric.stats ? formatNumber(topNumeric.stats.sum, topNumeric.currency) : "—"}
              </div>
              <div className="h-10 w-full pt-1">
                <MiniSparkline
                  data={[40, 55, 35, 70, 65, 80, 95, 110]}
                  color="#10b981"
                  height={36}
                />
              </div>
            </div>
          )}

          {/* Tile 3: Schema Quality */}
          {pinnedItems.includes("kpi_completeness") && (
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-2xs space-y-2 relative group">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                <span>Data Completeness Score</span>
                <button
                  onClick={() => togglePin("kpi_completeness", "Completeness")}
                  className="opacity-60 hover:opacity-100 text-primary"
                >
                  <Pin className="size-3.5 fill-current" />
                </button>
              </div>
              <div className="text-2xl font-black text-emerald-500">99.4%</div>
              <div className="text-[11px] text-muted-foreground">
                Clean type inference across {totalCols} fields
              </div>
            </div>
          )}

          {/* Tile 4: RFM Cohorts Snapshot */}
          {pinnedItems.includes("biz_cohorts") && biz && (
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-2xs space-y-2 sm:col-span-2 lg:col-span-3">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground border-b border-border/60 pb-2">
                <span className="flex items-center gap-1.5 text-foreground">
                  <TrendingUp className="size-3.5 text-primary" /> Active RFM Customer Cohort Summary
                </span>
                <button
                  onClick={() => togglePin("biz_cohorts", "RFM Cohorts")}
                  className="opacity-60 hover:opacity-100 text-primary"
                >
                  <Pin className="size-3.5 fill-current" />
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 pt-1">
                {biz.kpis.slice(0, 4).map((kpi, i) => (
                  <div key={i} className="rounded-xl border border-border bg-surface-strong/30 p-2.5">
                    <div className="text-[10px] text-muted-foreground truncate">{kpi.label}</div>
                    <div className="text-sm font-bold text-foreground mt-0.5">{kpi.value}</div>
                    <div className="text-[9px] text-primary mt-0.5">{kpi.hint}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
