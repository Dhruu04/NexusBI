import { useState, useMemo } from "react";
import {
  HeartPulse,
  Landmark,
  ShoppingBag,
  Briefcase,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  ListChecks,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell as RechartsCell,
} from "recharts";
import type { TableProfile } from "@/lib/analyzer/types";
import { getDomainAnalysis, type DomainType } from "@/lib/analyzer/domainIntelligence";
import { ExpandablePanel } from "@/components/ui/ExpandablePanel";
import { formatNumber } from "@/lib/analyzer/analyze";

const PALETTE = [
  "var(--color-primary)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
  "oklch(0.65 0.18 140)",
  "oklch(0.7 0.16 70)",
];

export function DomainStudio({ table }: { table: TableProfile }) {
  const [selectedDomain, setSelectedDomain] = useState<DomainType | undefined>(undefined);

  const report = useMemo(() => getDomainAnalysis(table, selectedDomain), [table, selectedDomain]);

  const DomainIcon =
    report.domain === "healthcare"
      ? HeartPulse
      : report.domain === "fintech"
        ? Landmark
        : report.domain === "retail"
          ? ShoppingBag
          : Briefcase;

  return (
    <div className="space-y-6">
      {/* Top Domain Intelligence Banner with Manual Selector Switch */}
      <div className="panel p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-l-4 border-l-primary">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-2xs">
              <DomainIcon className="size-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-foreground">{report.domainName}</h1>
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                  {report.badge}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Domain-specific statistical modeling, tailored risk matrices, and strategic prescriptive actions.
              </p>
            </div>
          </div>
        </div>

        {/* Switcher Pills */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface-strong p-1.5 shadow-2xs">
          {[
            { id: undefined, label: "Auto-Detect", icon: Sparkles },
            { id: "healthcare" as DomainType, label: "Healthcare", icon: HeartPulse },
            { id: "fintech" as DomainType, label: "FinTech & Credit", icon: Landmark },
            { id: "saas" as DomainType, label: "B2B SaaS", icon: Briefcase },
            { id: "retail" as DomainType, label: "E-Commerce", icon: ShoppingBag },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={label}
              onClick={() => setSelectedDomain(id)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                selectedDomain === id
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Executive Domain Summary Banner */}
      <div className="panel p-4 bg-primary/5 border-primary/20 space-y-1">
        <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
          <Sparkles className="size-3.5" />
          <span>Executive Domain Synthesis</span>
        </div>
        <p className="text-xs text-foreground/90 leading-relaxed">
          {report.executiveSummary}
        </p>
      </div>

      {/* Domain Top KPIs with Status Badges & Benchmarks */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {report.metrics.map((m, i) => (
          <div key={i} className="panel p-4 space-y-2 hover:border-primary/30 transition-all shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">{m.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  m.status === "positive"
                    ? "bg-success/10 text-success"
                    : m.status === "warning"
                      ? "bg-warning/10 text-warning"
                      : m.status === "destructive"
                        ? "bg-destructive/10 text-destructive"
                        : "bg-secondary text-muted-foreground"
                }`}
              >
                {m.status === "positive" ? "On Target" : m.status === "warning" ? "Attention" : m.status === "destructive" ? "Critical" : "Standard"}
              </span>
            </div>
            <p className="num text-2xl font-bold text-foreground leading-none">{m.value}</p>
            <div className="border-t border-border/50 pt-1.5 text-[11px] text-muted-foreground flex flex-col gap-0.5">
              <span>{m.subtext}</span>
              <span className="text-[10px] font-medium text-foreground/70">{m.benchmark}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Specialized Domain Visual Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {report.charts.map((chart, i) => (
          <ExpandablePanel key={i} title={chart.title} subtitle={chart.subtitle}>
            {(isExpanded) => (
              <div className={`w-full overflow-x-auto overflow-y-hidden pb-2 ${isExpanded ? "h-[540px]" : "h-[380px]"}`}>
                <div style={{ minWidth: "100%", height: "100%" }}>
                  <ResponsiveContainer width="100%" height="100%">
                    {chart.type === "bar" ? (
                      <BarChart data={chart.data} margin={{ top: 15, right: 15, left: 0, bottom: 25 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} opacity={0.6} />
                        <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={11} angle={-15} textAnchor="end" height={45} />
                        <YAxis stroke="var(--color-muted-foreground)" fontSize={11} tickFormatter={(v) => formatNumber(v)} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--color-surface)",
                            borderColor: "var(--color-border)",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                          formatter={(v: any) => [formatNumber(Number(v)), chart.metricName]}
                        />
                        <Legend verticalAlign="top" height={36} />
                        <Bar name={chart.metricName} dataKey="value" fill="var(--color-primary)" radius={[6, 6, 0, 0]}>
                          {chart.data.map((_, idx) => (
                            <RechartsCell key={`cell-${idx}`} fill={PALETTE[idx % PALETTE.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    ) : (
                      <PieChart>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--color-surface)",
                            borderColor: "var(--color-border)",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                          formatter={(v: any) => [formatNumber(Number(v)), chart.metricName]}
                        />
                        <Legend verticalAlign="top" height={36} />
                        <Pie
                          data={chart.data}
                          dataKey="value"
                          nameKey="name"
                          innerRadius="45%"
                          outerRadius="75%"
                          paddingAngle={3}
                        >
                          {chart.data.map((_, idx) => (
                            <RechartsCell key={`cell-${idx}`} fill={PALETTE[idx % PALETTE.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </ExpandablePanel>
        ))}
      </div>

      {/* Strategic Playbook & Prescriptive Actions */}
      <div className="panel p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Lightbulb className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-foreground">Strategic Domain Playbook & Prescriptions</h2>
              <p className="text-xs text-muted-foreground">
                Actionable interventions and quantified business outcomes generated for {report.domainName}.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
            {report.playbook.length} Prescriptions Available
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {report.playbook.map((action, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-border bg-surface-strong/80 p-5 space-y-3.5 hover:border-primary/40 transition-all shadow-2xs flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold text-primary">
                    {action.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      action.priority === "Immediate"
                        ? "bg-destructive/10 text-destructive border border-destructive/20"
                        : "bg-warning/10 text-warning border border-warning/20"
                    }`}
                  >
                    {action.priority} Priority
                  </span>
                </div>

                <h3 className="text-sm font-bold text-foreground leading-snug">{action.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{action.rationale}</p>

                {/* Specific Action Checkpoints */}
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-foreground/80 flex items-center gap-1">
                    <ListChecks className="size-3 text-primary" /> Key Action Items:
                  </p>
                  <ul className="space-y-1 text-xs text-muted-foreground pl-1">
                    {action.actionItems.map((item, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Quantified Financial / Operational Impact Footer */}
              <div className="rounded-lg bg-surface p-3 border border-border/80 text-xs flex items-center justify-between">
                <span className="text-muted-foreground font-medium">Expected Impact:</span>
                <span className="font-bold text-success flex items-center gap-1">
                  <TrendingUp className="size-3.5" />
                  {action.expectedImpact}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
