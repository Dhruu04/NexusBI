import { useMemo, useState } from "react";
import {
  TrendingUp,
  Users,
  DollarSign,
  Repeat,
  PieChart as PieIcon,
  ShieldAlert,
  Sliders,
  Award,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  BarChart4,
  Layers,
  Search,
  Globe,
  Star,
  Download,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  Cell as RechartsCell,
  Brush,
} from "recharts";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { TableProfile } from "@/lib/analyzer/types";
import {
  business,
  fmtMoney,
  type RoleMap,
  type RfmCustomer,
  type SegmentRow,
} from "@/lib/analyzer/business";
import { ExpandablePanel } from "@/components/ui/ExpandablePanel";

const SEGMENT_COLORS: Record<string, string> = {
  Champions: "oklch(0.55 0.14 155)",
  "Loyal customers": "oklch(0.48 0.13 225)",
  "Potential loyalists": "oklch(0.65 0.13 200)",
  "New customers": "oklch(0.6 0.12 280)",
  "Needs attention": "oklch(0.7 0.14 70)",
  "At risk": "oklch(0.65 0.15 45)",
  "Can't lose them": "oklch(0.55 0.18 28)",
  Hibernating: "oklch(0.65 0.03 240)",
};

const PALETTE = [
  "var(--color-primary)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
  "oklch(0.65 0.14 200)",
  "oklch(0.7 0.14 70)",
  "oklch(0.55 0.18 28)",
];

let persistentBusinessSubTab: "overview" | "reps" | "margins" | "cohorts" | "rfm" | "funnel" | "pareto" = "overview";

export function BusinessStudio({ table }: { table: TableProfile }) {
  const [roleOverrides, setRoleOverrides] = useState<Partial<RoleMap>>({});
  const [showRoleConfig, setShowRoleConfig] = useState(false);
  const [activeSegment, setActiveSegment] = useState<string | null>(null);
  const [rfmSearch, setRfmSearch] = useState("");
  const [activeSubTab, setActiveSubTabState] = useState<
    "overview" | "reps" | "margins" | "cohorts" | "rfm" | "funnel" | "pareto"
  >(() => persistentBusinessSubTab);

  const setActiveSubTab = (t: "overview" | "reps" | "margins" | "cohorts" | "rfm" | "funnel" | "pareto") => {
    persistentBusinessSubTab = t;
    setActiveSubTabState(t);
  };

  const report = useMemo(
    () => business(table, roleOverrides),
    [table, roleOverrides],
  );

  const handleRoleChange = (role: keyof RoleMap, colIndexStr: string) => {
    const val = colIndexStr === "none" ? null : Number(colIndexStr);
    setRoleOverrides((prev) => ({ ...prev, [role]: val }));
  };

  const filteredRfm = useMemo(() => {
    return report.rfm.filter((c) => {
      const matchSeg = activeSegment ? c.segment === activeSegment : true;
      const matchSearch = rfmSearch
        ? c.entity.toLowerCase().includes(rfmSearch.toLowerCase())
        : true;
      return matchSeg && matchSearch;
    });
  }, [report.rfm, activeSegment, rfmSearch]);

  const currency = report.currency;

  return (
    <div className="space-y-6">
      {/* Top Banner & Dynamic Role Mapper */}
      <div className="panel p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Sparkles className="size-4" />
              </span>
              <h2 className="text-base font-bold tracking-tight">
                Business & CRM Intelligence Studio
              </h2>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Automated behavioral segmentation, cohort retention matrices, sales rep leaderboards & pipeline conversion analytics.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowRoleConfig(!showRoleConfig)}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary"
            >
              <Sliders className="size-3.5 text-muted-foreground" />
              {showRoleConfig ? "Hide Field Mapper" : "Configure Field Roles"}
            </button>
          </div>
        </div>

        {/* Expandable Role Configuration Drawer */}
        {showRoleConfig && (
          <div className="mt-4 rounded-xl border border-border bg-surface-strong p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-xs font-semibold">Column Role Assignments</span>
              <button
                onClick={() => setRoleOverrides({})}
                className="text-[11px] text-primary hover:underline"
              >
                Reset to Auto-Detection
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  { key: "date", label: "Transaction Date" },
                  { key: "entity", label: "Customer / Account" },
                  { key: "amount", label: "Revenue / Value" },
                  { key: "cost", label: "Cost of Goods (COGS)" },
                  { key: "quantity", label: "Quantity / Units" },
                  { key: "category", label: "Product / Category" },
                  { key: "status", label: "Status / Stage" },
                ] as const
              ).map(({ key, label }) => (
                <div key={key}>
                  <CustomSelect
                    label={label}
                    value={
                      report.roles[key] !== null && report.roles[key] !== undefined
                        ? String(report.roles[key])
                        : "none"
                    }
                    onChange={(v) => handleRoleChange(key, v)}
                    options={[
                      { value: "none", label: "— None / Unmapped —" },
                      ...table.columns.map((c) => ({
                        value: String(c.index),
                        label: `${c.name} (${c.type})`,
                      })),
                    ]}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* KPI Cards Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {report.kpis.map((kpi, idx) => (
          <div key={idx} className="panel p-4 transition-all hover:border-primary/40">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {kpi.label}
              </span>
              {kpi.delta !== undefined && (
                <span
                  className={`flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                    kpi.delta >= 0
                      ? "bg-success/10 text-success"
                      : "bg-destructive/10 text-destructive"
                  }`}
                >
                  {kpi.delta >= 0 ? (
                    <ArrowUpRight className="size-3" />
                  ) : (
                    <ArrowDownRight className="size-3" />
                  )}
                  {Math.abs(Math.round(kpi.delta * 100))}% MoM
                </span>
              )}
            </div>
            <p className="num mt-2 text-2xl font-bold tracking-tight">{kpi.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{kpi.hint}</p>
          </div>
        ))}
      </div>

      {/* Sub navigation within Business Studio */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { id: "overview" as const, label: "Performance & Trajectory", icon: TrendingUp },
          { id: "reps" as const, label: "Sales Reps & Regions", icon: Award },
          { id: "margins" as const, label: "Category Margins & CSAT", icon: BarChart4 },
          { id: "cohorts" as const, label: "Cohort Retention Matrix", icon: Layers },
          { id: "rfm" as const, label: "RFM Customer Segmentation", icon: Users },
          { id: "funnel" as const, label: "Conversion & Pipeline", icon: Filter },
          { id: "pareto" as const, label: "80/20 Concentration & Categories", icon: PieIcon },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveSubTab(id)}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              activeSubTab === id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "border border-border bg-surface hover:bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Subtab 1: Performance & Trajectory */}
      {activeSubTab === "overview" && (
        <div className="space-y-6">
          {/* Monthly Revenue & Growth Chart */}
          {report.months.length > 1 ? (
            <ExpandablePanel
              title="Monthly Revenue & Customer Breakdown"
              subtitle="Separation of new customer acquisition vs repeat returning revenue over time."
            >
              {(isExpanded) => (
                <div className={`w-full ${isExpanded ? "h-[560px]" : "h-[380px]"}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={report.months} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gradNew" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradRet" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-chart-2)" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="var(--color-chart-2)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                      <XAxis dataKey="label" stroke="var(--color-muted-foreground)" fontSize={11} />
                      <YAxis
                        stroke="var(--color-muted-foreground)"
                        fontSize={11}
                        tickFormatter={(v) => fmtMoney(v, currency)}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--color-surface)",
                          borderColor: "var(--color-border)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                        formatter={(val: any) => [
                          fmtMoney(Number(val ?? 0), currency),
                          "",
                        ]}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Area
                        type="monotone"
                        dataKey="newRevenue"
                        name="New Customer Revenue"
                        stackId="1"
                        stroke="var(--color-primary)"
                        fill="url(#gradNew)"
                      />
                      <Area
                        type="monotone"
                        dataKey="returningRevenue"
                        name="Returning Customer Revenue"
                        stackId="1"
                        stroke="var(--color-chart-2)"
                        fill="url(#gradRet)"
                      />
                      {report.months.length > 5 && (
                        <Brush
                          dataKey="label"
                          height={26}
                          stroke="var(--color-primary)"
                          fill="var(--color-surface)"
                          travellerWidth={10}
                        />
                      )}
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ExpandablePanel>
          ) : null}

          {/* Revenue Forecasting Chart */}
          {report.forecast.length > 0 && (
            <ExpandablePanel
              title="Revenue Trend & Forward 3-Month Projection"
              subtitle="Historical monthly trend with forward 3-month linear projection."
            >
              {(isExpanded) => (
                <div className={`w-full ${isExpanded ? "h-[560px]" : "h-[380px]"}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={report.forecast} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                      <XAxis dataKey="label" stroke="var(--color-muted-foreground)" fontSize={11} />
                      <YAxis
                        stroke="var(--color-muted-foreground)"
                        fontSize={11}
                        tickFormatter={(v) => fmtMoney(v, currency)}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--color-surface)",
                          borderColor: "var(--color-border)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                        formatter={(val: any) => [
                          fmtMoney(Number(val ?? 0), currency),
                          "Projected Revenue",
                        ]}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Line
                        type="monotone"
                        name="Projected Revenue"
                        dataKey="revenue"
                        stroke="var(--color-primary)"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: "var(--color-primary)" }}
                      />
                      {report.forecast.length > 5 && (
                        <Brush
                          dataKey="label"
                          height={26}
                          stroke="var(--color-primary)"
                          fill="var(--color-surface)"
                          travellerWidth={10}
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ExpandablePanel>
          )}
        </div>
      )}

      {/* Subtab 2: Sales Reps & Regional Breakdown */}
      {activeSubTab === "reps" && (
        <div className="space-y-6">
          {report.repLeaderboard.length > 0 ? (
            <ExpandablePanel
              title="Sales Representative Performance Leaderboard"
              subtitle="Closed revenue, total deal volume, win rates, and customer satisfaction by representative."
            >
              {() => (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="py-2.5 pr-3 font-medium">Sales Representative</th>
                        <th className="py-2.5 px-3 text-right font-medium">Closed Revenue</th>
                        <th className="py-2.5 px-3 text-right font-medium">Deals</th>
                        <th className="py-2.5 px-3 text-right font-medium">Win Rate</th>
                        <th className="py-2.5 px-3 text-right font-medium">Avg Deal Size</th>
                        <th className="py-2.5 pl-3 text-center font-medium">Avg CSAT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.repLeaderboard.map((rep) => (
                        <tr key={rep.name} className="border-b border-border/50 hover:bg-secondary/40">
                          <td className="py-3 pr-3 font-semibold flex items-center gap-2">
                            <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                              {rep.name.slice(0, 2).toUpperCase()}
                            </span>
                            {rep.name}
                          </td>
                          <td className="num py-3 px-3 text-right font-bold text-foreground">
                            {fmtMoney(rep.revenue, currency)}
                          </td>
                          <td className="num py-3 px-3 text-right text-muted-foreground">
                            {rep.deals} deals
                          </td>
                          <td className="num py-3 px-3 text-right">
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                rep.winRatePct >= 50
                                  ? "bg-success/10 text-success"
                                  : "bg-warning/10 text-warning"
                              }`}
                            >
                              {rep.winRatePct}%
                            </span>
                          </td>
                          <td className="num py-3 px-3 text-right text-muted-foreground">
                            {fmtMoney(rep.avgDealSize, currency)}
                          </td>
                          <td className="py-3 pl-3 text-center">
                            {rep.avgCsat !== undefined ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-warning">
                                <Star className="size-3 fill-warning text-warning" />
                                {rep.avgCsat}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </ExpandablePanel>
          ) : (
            <div className="panel p-8 text-center text-muted-foreground">
              <Award className="mx-auto size-8 text-muted-foreground/50" />
              <p className="mt-2 text-sm font-medium">No Sales Representative Column Identified</p>
              <p className="mt-1 text-xs">Ensure your dataset contains a Sales Rep / Owner column.</p>
            </div>
          )}

          {/* Regional Breakdown Grid */}
          {report.regionalBreakdown.length > 0 && (
            <ExpandablePanel
              title="Regional & Geographic Market Distribution"
              subtitle="Aggregate billing volume and market share per geographical territory."
            >
              {(isExpanded) => (
                <div className="space-y-4">
                  <div className={`w-full ${isExpanded ? "h-[540px]" : "h-[380px]"}`}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={report.regionalBreakdown} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                        <XAxis dataKey="region" stroke="var(--color-muted-foreground)" fontSize={11} />
                        <YAxis
                          stroke="var(--color-muted-foreground)"
                          fontSize={11}
                          tickFormatter={(v) => fmtMoney(v, currency)}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--color-surface)",
                            borderColor: "var(--color-border)",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                          formatter={(val: any) => [fmtMoney(Number(val ?? 0), currency), "Revenue"]}
                        />
                        <Bar dataKey="revenue" fill="var(--color-primary)" radius={[4, 4, 0, 0]}>
                          {report.regionalBreakdown.map((_, index) => (
                            <RechartsCell key={`cell-${index}`} fill={PALETTE[index % PALETTE.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {report.regionalBreakdown.map((r, i) => (
                      <div key={r.region} className="rounded-xl border border-border bg-surface-strong p-3.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">{r.region}</span>
                          <span className="num font-bold">{r.sharePct}%</span>
                        </div>
                        <p className="num mt-1 text-base font-bold">{fmtMoney(r.revenue, currency)}</p>
                        <p className="text-[11px] text-muted-foreground">{r.deals} total transactions</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </ExpandablePanel>
          )}
        </div>
      )}

      {/* Subtab 3: Category Margins & CSAT */}
      {activeSubTab === "margins" && (
        <div className="space-y-6">
          {report.marginByCategory.length > 0 ? (
            <ExpandablePanel
              title="Product Category Profitability & Margin Waterfall"
              subtitle="Comparison of Gross Revenue, Direct COGS, Gross Profit and Margin % across product lines."
            >
              {(isExpanded) => (
                <div className="space-y-4">
                  <div className={`w-full ${isExpanded ? "h-[540px]" : "h-[380px]"}`}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={report.marginByCategory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                        <XAxis dataKey="category" stroke="var(--color-muted-foreground)" fontSize={11} />
                        <YAxis
                          stroke="var(--color-muted-foreground)"
                          fontSize={11}
                          tickFormatter={(v) => fmtMoney(v, currency)}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--color-surface)",
                            borderColor: "var(--color-border)",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                          formatter={(val: any) => [fmtMoney(Number(val ?? 0), currency), ""]}
                        />
                        <Legend />
                        <Bar dataKey="revenue" name="Gross Revenue" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="grossProfit" name="Gross Profit" fill="oklch(0.55 0.14 155)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground">
                          <th className="py-2.5 pr-3 font-medium">Category</th>
                          <th className="py-2.5 px-3 text-right font-medium">Revenue</th>
                          <th className="py-2.5 px-3 text-right font-medium">COGS</th>
                          <th className="py-2.5 px-3 text-right font-medium">Gross Profit</th>
                          <th className="py-2.5 pl-3 text-right font-medium">Margin %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.marginByCategory.map((m) => (
                          <tr key={m.category} className="border-b border-border/50 hover:bg-secondary/40">
                            <td className="py-2.5 pr-3 font-semibold">{m.category}</td>
                            <td className="num py-2.5 px-3 text-right font-medium">{fmtMoney(m.revenue, currency)}</td>
                            <td className="num py-2.5 px-3 text-right text-muted-foreground">{fmtMoney(m.cost, currency)}</td>
                            <td className="num py-2.5 px-3 text-right font-bold text-success">{fmtMoney(m.grossProfit, currency)}</td>
                            <td className="num py-2.5 pl-3 text-right font-bold">
                              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">
                                {m.marginPct}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </ExpandablePanel>
          ) : null}

          {/* CSAT Distribution */}
          {report.csatDistribution.length > 0 && (
            <ExpandablePanel
              title="Customer Satisfaction Rating Spectrum (CSAT 1 - 5)"
              subtitle="Distribution of customer satisfaction survey feedback scores."
            >
              {(isExpanded) => (
                <div className="grid gap-6 sm:grid-cols-2 items-center">
                  <div className={`w-full ${isExpanded ? "h-[500px]" : "h-[340px]"}`}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={report.csatDistribution} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                        <XAxis dataKey="rating" stroke="var(--color-muted-foreground)" fontSize={11} tickFormatter={(v) => `${v} Stars`} />
                        <YAxis stroke="var(--color-muted-foreground)" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--color-surface)",
                            borderColor: "var(--color-border)",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                          formatter={(val: any) => [`${val} reviews`, "Review Volume"]}
                        />
                        <Legend verticalAlign="top" height={32} />
                        <Bar name="Review Volume" dataKey="count" fill="oklch(0.7 0.14 70)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2">
                    {report.csatDistribution.map((c) => (
                      <div key={c.rating} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 font-medium">
                          <Star className="size-3.5 fill-warning text-warning" />
                          <span>{c.rating} Star Rating</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground">{c.count} reviews</span>
                          <span className="num font-bold text-foreground w-12 text-right">{c.pct}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </ExpandablePanel>
          )}
        </div>
      )}

      {/* Subtab 4: Cohort Retention Matrix */}
      {activeSubTab === "cohorts" && (
        <div className="space-y-6">
          {report.cohorts.length > 0 ? (
            <>
              <ExpandablePanel
                title="Cohort Retention Heatmap Matrix"
                subtitle="Percentage of newly acquired customers returning in subsequent months (M0 through M12)."
              >
                {() => (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground">
                          <th className="py-2.5 pr-4 font-medium">Acquisition Cohort</th>
                          <th className="py-2.5 px-3 text-right font-medium">Cohort Size</th>
                          {Array.from({ length: report.cohortSpan }).map((_, i) => (
                            <th key={i} className="py-2.5 px-3 text-center font-medium">
                              M+{i}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {report.cohorts.map((row) => (
                          <tr key={row.cohort} className="border-b border-border/40 hover:bg-secondary/40">
                            <td className="py-2.5 pr-4 font-semibold">{row.label}</td>
                            <td className="num py-2.5 px-3 text-right font-medium">
                              {row.size} accounts
                            </td>
                            {row.values.map((val, i) => {
                              if (val === null) {
                                return (
                                  <td key={i} className="py-2.5 px-3 text-center text-muted-foreground/30">
                                    —
                                  </td>
                                );
                              }
                              const pct = Math.round(val * 100);
                              const opacity = Math.max(0.1, val);
                              return (
                                <td key={i} className="py-2.5 px-3 text-center">
                                  <span
                                    style={{
                                      backgroundColor: `oklch(0.55 0.14 155 / ${opacity})`,
                                      color: val > 0.4 ? "white" : "inherit",
                                    }}
                                    className="inline-block min-w-[42px] rounded-md px-2 py-0.5 text-xs font-semibold"
                                  >
                                    {pct}%
                                  </span>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </ExpandablePanel>

              {/* Retention Curve Plot */}
              {report.retentionCurve.length > 1 && (
                <ExpandablePanel
                  title="Average Retention Decay Curve"
                  subtitle="Average retention percentage across all cohorts as time advances."
                >
                  {(isExpanded) => (
                    <div className={`w-full ${isExpanded ? "h-80" : "h-60"}`}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={report.retentionCurve}
                          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                          <XAxis
                            dataKey="period"
                            stroke="var(--color-muted-foreground)"
                            fontSize={11}
                            tickFormatter={(v) => `Month ${v}`}
                          />
                          <YAxis
                            stroke="var(--color-muted-foreground)"
                            fontSize={11}
                            tickFormatter={(v) => `${Math.round(v * 100)}%`}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "var(--color-surface)",
                              borderColor: "var(--color-border)",
                              borderRadius: "8px",
                              fontSize: "12px",
                            }}
                            formatter={(val: any) => [`${Math.round(Number(val ?? 0) * 100)}%`, "Retention Rate"]}
                          />
                          <Line
                            type="monotone"
                            dataKey="rate"
                            stroke="var(--color-primary)"
                            strokeWidth={2.5}
                            dot={{ r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </ExpandablePanel>
              )}
            </>
          ) : (
            <div className="panel p-8 text-center text-muted-foreground">
              <ShieldAlert className="mx-auto size-8 text-warning" />
              <p className="mt-2 text-sm font-medium">Cohort analysis requires Date and Customer fields</p>
              <p className="mt-1 text-xs">
                Use the "Configure Field Roles" button above to map your date and customer columns.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Subtab 5: RFM Customer Segmentation & Churn Radar */}
      {activeSubTab === "rfm" && (
        <div className="space-y-6">
          {/* Segments Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {report.segments.map((seg) => {
              const on = activeSegment === seg.name;
              return (
                <button
                  key={seg.name}
                  onClick={() => setActiveSegment(on ? null : seg.name)}
                  className={`panel text-left p-3.5 transition-all ${
                    on ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      style={{ color: SEGMENT_COLORS[seg.name] ?? "var(--color-primary)" }}
                      className="text-xs font-bold"
                    >
                      {seg.name}
                    </span>
                    <span className="num rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                      {seg.count}
                    </span>
                  </div>
                  <p className="num mt-2 text-lg font-bold">{fmtMoney(seg.revenue, currency)}</p>
                  <p className="text-xs text-muted-foreground">{Math.round(seg.share * 100)}% of total</p>
                  <p className="mt-2 line-clamp-2 text-xs italic text-muted-foreground">
                    {seg.advice}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Churn Risk Intervention Radar */}
          {report.churnRisk.length > 0 && (
            <div className="panel border-warning/30 bg-warning/5 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="size-4 text-warning" />
                  <h3 className="text-sm font-semibold text-warning">
                    High-Value Churn Risk Radar ({report.churnRisk.length} Accounts)
                  </h3>
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  Combined Value:{" "}
                  {fmtMoney(
                    report.churnRisk.reduce((a, c) => a + c.monetary, 0),
                    currency,
                  )}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                These previously active, high-spend accounts have not made a purchase recently and require immediate outreach.
              </p>

              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {report.churnRisk.map((c) => (
                  <div
                    key={c.entity}
                    className="flex items-center justify-between rounded-lg border border-border bg-surface p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{c.entity}</p>
                      <p className="num text-muted-foreground">
                        {fmtMoney(c.monetary, currency)} · {c.frequency} orders
                      </p>
                    </div>
                    <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
                      {c.recencyDays}d silent
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Customer Table with Filter & Search */}
          <ExpandablePanel
            title={`Customer Accounts Explorer ${
              activeSegment ? `· ${activeSegment}` : ""
            } (${filteredRfm.length})`}
            subtitle="Customer frequency, monetary spend, and assigned behavioral tier."
          >
            {() => (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search customer account..."
                      value={rfmSearch}
                      onChange={(e) => setRfmSearch(e.target.value)}
                      className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-1.5 text-xs text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>
                  {activeSegment && (
                    <button
                      onClick={() => setActiveSegment(null)}
                      className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-secondary"
                    >
                      Clear Segment Filter ({activeSegment})
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="py-2.5 pr-4 font-medium">Customer Account</th>
                        <th className="py-2.5 px-3 font-medium">Segment</th>
                        <th className="py-2.5 px-3 text-right font-medium">Total Spend</th>
                        <th className="py-2.5 px-3 text-right font-medium">Orders</th>
                        <th className="py-2.5 px-3 text-right font-medium">Average Order</th>
                        <th className="py-2.5 pl-4 text-right font-medium">Days Since Last Order</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRfm.slice(0, 50).map((c) => (
                        <tr key={c.entity} className="border-b border-border/50 hover:bg-secondary/40">
                          <td className="py-2.5 pr-4 font-semibold">{c.entity}</td>
                          <td className="py-2.5 px-3">
                            <span
                              style={{
                                color: SEGMENT_COLORS[c.segment] ?? "var(--color-primary)",
                                backgroundColor: `${SEGMENT_COLORS[c.segment] ?? "var(--color-primary)"}15`,
                              }}
                              className="rounded-full px-2 py-0.5 text-xs font-semibold"
                            >
                              {c.segment}
                            </span>
                          </td>
                          <td className="num py-2.5 px-3 text-right font-bold">
                            {fmtMoney(c.monetary, currency)}
                          </td>
                          <td className="num py-2.5 px-3 text-right text-muted-foreground">
                            {c.frequency}
                          </td>
                          <td className="num py-2.5 px-3 text-right text-muted-foreground">
                            {fmtMoney(c.avgOrder, currency)}
                          </td>
                          <td className="num py-2.5 pl-4 text-right">
                            {c.recencyDays} days ago
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredRfm.length > 50 && (
                    <p className="mt-3 text-center text-xs text-muted-foreground">
                      Showing top 50 of {filteredRfm.length} customer records.
                    </p>
                  )}
                </div>
              </div>
            )}
          </ExpandablePanel>
        </div>
      )}

      {/* Subtab 6: Conversion & Pipeline Funnel */}
      {activeSubTab === "funnel" && (
        <div className="space-y-6">
          {report.funnel.length > 0 ? (
            <ExpandablePanel
              title="Sales & Opportunity Pipeline Funnel"
              subtitle="Volume distribution and win/loss rates across transaction statuses."
            >
              {(isExpanded) => (
                <div className="space-y-6">
                  <div className={`w-full ${isExpanded ? "h-80" : "h-64"}`}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={report.funnel} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                        <XAxis dataKey="stage" stroke="var(--color-muted-foreground)" fontSize={11} />
                        <YAxis stroke="var(--color-muted-foreground)" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--color-surface)",
                            borderColor: "var(--color-border)",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                          formatter={(val: any) => [`${val} records`, "Count"]}
                        />
                        <Bar dataKey="count" fill="var(--color-primary)" radius={[4, 4, 0, 0]}>
                          {report.funnel.map((_, index) => (
                            <RechartsCell key={`cell-${index}`} fill={PALETTE[index % PALETTE.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {report.funnel.map((item) => (
                      <div key={item.stage} className="panel p-3.5 space-y-1">
                        <span className="text-xs font-semibold text-muted-foreground">{item.stage}</span>
                        <p className="num text-xl font-bold">{item.count} deals</p>
                        <p className="num text-xs text-muted-foreground">
                          {fmtMoney(item.revenue, currency)} ({Math.round(item.share * 100)}%)
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </ExpandablePanel>
          ) : (
            <div className="panel p-8 text-center text-muted-foreground">
              <Filter className="mx-auto size-8 text-muted-foreground" />
              <p className="mt-2 text-sm font-medium">No Status or Stage Column Configured</p>
              <p className="mt-1 text-xs">
                Map a Status or Pipeline column using "Configure Field Roles" above.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Subtab 7: 80/20 Pareto Concentration & Categories */}
      {activeSubTab === "pareto" && (
        <div className="space-y-6">
          <ExpandablePanel
            title="80/20 Pareto Revenue Concentration"
            subtitle="Cumulative value distribution across top customers (Pareto Principle)."
          >
            {(isExpanded) => (
              <div className="space-y-4">
                <div className={`w-full ${isExpanded ? "h-80" : "h-64"}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={report.pareto} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                      <XAxis dataKey="label" stroke="var(--color-muted-foreground)" fontSize={10} interval={Math.floor(report.pareto.length / 10)} />
                      <YAxis
                        stroke="var(--color-muted-foreground)"
                        fontSize={11}
                        tickFormatter={(v) => `${Math.round(v * 100)}%`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--color-surface)",
                          borderColor: "var(--color-border)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                        formatter={(val: any) => [`${Math.round(Number(val ?? 0) * 100)}%`, "Cumulative Revenue"]}
                      />
                      <Line
                        type="monotone"
                        dataKey="cumulative"
                        stroke="var(--color-primary)"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-surface-strong p-4 space-y-1">
                    <span className="text-xs text-muted-foreground">Top 20% Customers Revenue Share</span>
                    <p className="num text-2xl font-bold text-primary">
                      {Math.round(report.paretoTop20 * 100)}%
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {report.paretoTop20 > 0.8
                        ? "High concentration risk — recommend diversifying lower tiers."
                        : "Healthy diversification across customer accounts."}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-surface-strong p-4 space-y-1">
                    <span className="text-xs text-muted-foreground">Total Customer Entities Analyzed</span>
                    <p className="num text-2xl font-bold">{report.pareto.length}</p>
                    <p className="text-xs text-muted-foreground">Ranked by aggregate lifetime value</p>
                  </div>
                </div>
              </div>
            )}
          </ExpandablePanel>
        </div>
      )}
    </div>
  );
}
