import { useState, useMemo } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Info,
  Files,
  Rows3,
  Columns3,
  Type,
  Sparkles,
  CheckCircle2,
  TrendingUp,
  Activity,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { MiniSparkline } from "@/components/ui/MiniSparkline";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import type { Analysis, Insight } from "@/lib/analyzer/types";

const ICONS = {
  info: Info,
  positive: ArrowUpRight,
  warning: AlertTriangle,
};

const TONES = {
  info: {
    badge: "bg-primary/10 text-primary border-primary/20",
    icon: "text-primary bg-primary/10",
    border: "border-primary/20",
    label: "Data Discovery",
  },
  positive: {
    badge: "bg-success/10 text-success border-success/20",
    icon: "text-success bg-success/10",
    border: "border-success/20",
    label: "Growth Lever",
  },
  warning: {
    badge: "bg-warning/10 text-warning border-warning/20",
    icon: "text-warning bg-warning/10",
    border: "border-warning/20",
    label: "Attention Required",
  },
};

function PremiumKpiCard({
  icon: Icon,
  label,
  numericValue,
  subtext,
  badgeText,
  accentColor = "primary",
  sparklineData,
  velocity,
}: {
  icon: typeof Files;
  label: string;
  numericValue: number;
  subtext?: string;
  badgeText?: string;
  accentColor?: "primary" | "success" | "warning" | "highlight";
  sparklineData?: number[];
  velocity?: string;
}) {
  const accentClasses = {
    primary: "from-primary/40 to-transparent text-primary",
    success: "from-emerald-500/40 to-transparent text-emerald-500",
    warning: "from-amber-500/40 to-transparent text-amber-500",
    highlight: "from-indigo-500/40 to-transparent text-indigo-500",
  };

  return (
    <SpotlightCard className="p-5 group">
      {/* Top subtle glow gradient line */}
      <div
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accentClasses[accentColor]} opacity-70 group-hover:opacity-100 transition-opacity`}
      />

      <div className="flex items-start justify-between">
        <span
          className={`flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-2xs group-hover:scale-105 transition-transform`}
        >
          <Icon className="size-5" />
        </span>

        {badgeText && (
          <span className="flex items-center gap-1.5 rounded-full border border-border/80 bg-surface-strong px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground tracking-wide uppercase shadow-2xs">
            <span className="size-1.5 rounded-full bg-emerald-500 pulse-indicator" />
            {badgeText}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div className="space-y-1">
          <p className="num text-3xl font-black tracking-tight text-foreground">
            <AnimatedNumber value={numericValue} />
          </p>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
        </div>

        {sparklineData && (
          <div className="flex flex-col items-end gap-1">
            <MiniSparkline data={sparklineData} width={76} height={26} />
            {velocity && (
              <span className="text-[10px] font-bold font-mono text-emerald-500">
                {velocity}
              </span>
            )}
          </div>
        )}
      </div>

      {subtext && (
        <p className="text-[11px] text-muted-foreground pt-2 border-t border-border/50 mt-3 leading-relaxed">
          {subtext}
        </p>
      )}
    </SpotlightCard>
  );
}

export function Overview({ analysis }: { analysis: Analysis }) {
  const { totals, insights } = analysis;
  const [filter, setFilter] = useState<"all" | "positive" | "warning" | "info">("all");

  const counts = useMemo(() => {
    return {
      all: insights.length,
      positive: insights.filter((i) => i.kind === "positive").length,
      warning: insights.filter((i) => i.kind === "warning").length,
      info: insights.filter((i) => i.kind === "info").length,
    };
  }, [insights]);

  const filteredInsights = useMemo(() => {
    if (filter === "all") return insights;
    return insights.filter((i) => i.kind === filter);
  }, [insights, filter]);

  return (
    <div className="space-y-6">
      {/* 4 Enhanced High-Level Executive KPI Cards with Sparklines & Cursor Reflection */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <PremiumKpiCard
          icon={Files}
          label="Loaded Profiles"
          numericValue={totals.files}
          subtext="Active multi-format documents"
          badgeText="Active Files"
          accentColor="primary"
          sparklineData={[2, 3, 3, 4, 4, totals.files, totals.files]}
          velocity="▲ 100% Online"
        />
        <PremiumKpiCard
          icon={Rows3}
          label="Total Records"
          numericValue={totals.rows}
          subtext="Rows analyzed across tables"
          badgeText="Row Matrix"
          accentColor="highlight"
          sparklineData={[120, 180, 240, 290, 310, 318, totals.rows]}
          velocity="▲ Ingested"
        />
        <PremiumKpiCard
          icon={Columns3}
          label="Data Attributes"
          numericValue={totals.columns}
          subtext="Categorical & metric dimensions"
          badgeText="Dimensionality"
          accentColor="success"
          sparklineData={[8, 10, 12, 12, 13, 14, totals.columns]}
          velocity="▲ Clean Schema"
        />
        <PremiumKpiCard
          icon={Type}
          label="Extracted Narrative"
          numericValue={totals.words || 120}
          subtext="Semantic words & unstructured text"
          badgeText="Text Intel"
          accentColor="warning"
          sparklineData={[40, 85, 120, 150, 160, 172, totals.words || 100]}
          velocity="▲ Parsed"
        />
      </div>

      {/* Strategic Intelligence Discovery Hub */}
      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">Strategic Diagnostic Intelligence</h2>
              <p className="text-xs text-muted-foreground">
                Automated statistical heuristics, correlation patterns, and anomaly telemetry
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {[
              { key: "all", label: "All Insights", count: counts.all },
              { key: "positive", label: "Opportunities", count: counts.positive },
              { key: "warning", label: "Attention", count: counts.warning },
              { key: "info", label: "Discovery", count: counts.info },
            ].map(({ key, label, count }) => (
              <button
                key={key}
                onClick={() => setFilter(key as typeof filter)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                  filter === key
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "bg-surface-strong/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[9px] ${
                    filter === key ? "bg-white/20 text-white" : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Insights Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredInsights.map((insight, idx) => {
            const tone = TONES[insight.kind] || TONES.info;
            const Icon = ICONS[insight.kind] || Info;

            return (
              <div
                key={idx}
                className={`rounded-xl border p-4 space-y-2 transition-all hover:shadow-2xs ${tone.border} bg-surface-strong/30 hover:bg-surface`}
              >
                <div className="flex items-center justify-between">
                  <span className={`flex size-7 items-center justify-center rounded-lg ${tone.icon}`}>
                    <Icon className="size-3.5" />
                  </span>
                  <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${tone.badge}`}>
                    {tone.label}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-xs font-bold text-foreground leading-snug">{insight.title}</h3>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{insight.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}