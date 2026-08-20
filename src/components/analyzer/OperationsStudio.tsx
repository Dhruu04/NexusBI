import { useState, useMemo } from "react";
import {
  Boxes,
  Truck,
  Users,
  Megaphone,
  ShieldCheck,
  TrendingUp,
  Award,
  AlertTriangle,
  ArrowUpRight,
  Package,
  Layers,
  HeartHandshake,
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
  Cell as RechartsCell,
  PieChart,
  Pie,
} from "recharts";
import type { TableProfile } from "@/lib/analyzer/types";
import { fmtMoney } from "@/lib/analyzer/business";
import { formatNumber } from "@/lib/analyzer/analyze";
import {
  calculateOperations,
  calculateTalent,
  calculateMarketing,
} from "@/lib/analyzer/enterpriseAnalytics";
import { ExpandablePanel } from "@/components/ui/ExpandablePanel";

const PALETTE = [
  "var(--color-primary)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

export function OperationsStudio({ table }: { table: TableProfile }) {
  const [activeTab, setActiveTab] = useState<"operations" | "talent" | "marketing">("operations");

  const ops = useMemo(() => calculateOperations(table), [table]);
  const talent = useMemo(() => calculateTalent(table), [table]);
  const mkt = useMemo(() => calculateMarketing(table), [table]);

  const currency = table.columns.find((c) => c.currency)?.currency ?? "USD";

  return (
    <div className="space-y-6">
      {/* Top Banner & Module Switcher */}
      <div className="panel p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Boxes className="size-5" />
            </span>
            <h1 className="text-xl font-bold text-foreground">Operations, Talent & Marketing Intelligence</h1>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Multi-domain enterprise analysis: ABC inventory classification, workforce productivity, and channel attribution.
          </p>
        </div>

        {/* Segmented Switcher */}
        <div className="flex items-center gap-1.5 rounded-xl border border-border bg-surface-strong p-1.5 shadow-2xs">
          {[
            { id: "operations" as const, label: "Supply Chain & ABC", icon: Truck },
            { id: "talent" as const, label: "Workforce & Talent", icon: Users },
            { id: "marketing" as const, label: "Marketing & NPS", icon: Megaphone },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all ${
                activeTab === id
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

      {/* TAB 1: OPERATIONS & SUPPLY CHAIN */}
      {activeTab === "operations" && (
        <div className="space-y-6">
          {/* Top KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="panel p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold">OTIF Delivery Rate</span>
                <ShieldCheck className="size-4 text-success" />
              </div>
              <p className="num mt-2 text-2xl font-bold text-success">{ops.otifRatePct}%</p>
              <p className="mt-1 text-[11px] text-muted-foreground">On-Time In-Full fulfillment</p>
            </div>

            <div className="panel p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold">Optimal EOQ Reorder</span>
                <Package className="size-4 text-primary" />
              </div>
              <p className="num mt-2 text-2xl font-bold text-primary">{ops.eoqUnits} Units</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Economic Order Quantity</p>
            </div>

            <div className="panel p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold">Buffer Safety Stock</span>
                <Layers className="size-4 text-warning" />
              </div>
              <p className="num mt-2 text-2xl font-bold text-warning">{ops.safetyStockUnits} Units</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Surge mitigation reserve</p>
            </div>

            <div className="panel p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold">Lead Time Index</span>
                <Truck className="size-4 text-muted-foreground" />
              </div>
              <p className="num mt-2 text-2xl font-bold text-foreground">{ops.avgOrderLeadTimeDays} Days</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Average order turnaround</p>
            </div>
          </div>

          {/* ABC Inventory Classification Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            {ops.tierSummary.map((t) => (
              <div
                key={t.tier}
                className={`panel p-5 space-y-3 border-l-4 ${
                  t.tier === "A"
                    ? "border-l-primary bg-primary/5"
                    : t.tier === "B"
                      ? "border-l-chart-2 bg-chart-2/5"
                      : "border-l-muted-foreground bg-secondary/30"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-bold shadow-2xs">
                    Class {t.tier} Inventory
                  </span>
                  <span className="num text-sm font-bold">{t.revenueSharePct}% Share</span>
                </div>
                <div>
                  <p className="num text-xl font-bold">{fmtMoney(t.totalRevenue, currency)}</p>
                  <p className="text-xs text-muted-foreground">{t.itemCount} distinct SKUs / Categories</p>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{t.strategy}</p>
              </div>
            ))}
          </div>

          {/* ABC Item Table */}
          <ExpandablePanel
            title="ABC Inventory Pareto SKU Breakdown"
            subtitle="Categorized ranking of product lines by value contribution and replenishment recommendations."
          >
            {() => (
              <div className="overflow-x-auto max-h-96 overflow-y-auto pr-1">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-2.5 pr-3 font-medium">Class</th>
                      <th className="py-2.5 px-3 font-medium">SKU / Offering</th>
                      <th className="py-2.5 px-3 text-right font-medium">Revenue Contribution</th>
                      <th className="py-2.5 px-3 text-right font-medium">Cumulative Share</th>
                      <th className="py-2.5 pl-3 font-medium">Inventory Recommendation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ops.abcItems.map((item) => (
                      <tr key={item.name} className="border-b border-border/50 hover:bg-secondary/40">
                        <td className="py-3 pr-3 font-bold">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              item.tier === "A"
                                ? "bg-primary text-primary-foreground"
                                : item.tier === "B"
                                  ? "bg-chart-2 text-white"
                                  : "bg-secondary text-muted-foreground"
                            }`}
                          >
                            Class {item.tier}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-semibold text-foreground">{item.name}</td>
                        <td className="num py-3 px-3 text-right font-bold">{fmtMoney(item.revenue, currency)}</td>
                        <td className="num py-3 px-3 text-right text-muted-foreground">{item.cumulativePct}%</td>
                        <td className="py-3 pl-3 text-xs text-muted-foreground">{item.recommendation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </ExpandablePanel>
        </div>
      )}

      {/* TAB 2: WORKFORCE & TALENT */}
      {activeTab === "talent" && (
        <div className="space-y-6">
          {talent.reps.length > 0 ? (
            <>
              {/* Workforce Summary KPIs */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="panel p-4">
                  <p className="text-xs text-muted-foreground font-semibold">Revenue Per Representative</p>
                  <p className="num mt-2 text-2xl font-bold text-foreground">
                    {fmtMoney(talent.teamRevenuePerRep, currency)}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Average productivity benchmark</p>
                </div>

                <div className="panel p-4">
                  <p className="text-xs text-muted-foreground font-semibold">Team Win-Rate Average</p>
                  <p className="num mt-2 text-2xl font-bold text-primary">{talent.avgTeamWinRatePct}%</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Deal closure velocity</p>
                </div>

                <div className="panel p-4">
                  <p className="text-xs text-muted-foreground font-semibold">Average Customer CSAT</p>
                  <p className="num mt-2 text-2xl font-bold text-warning">{talent.avgTeamCsat} / 5.0</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Client satisfaction feedback</p>
                </div>

                <div className="panel p-4">
                  <p className="text-xs text-muted-foreground font-semibold">Top Quota Performer</p>
                  <p className="num mt-2 text-xl font-bold text-success truncate">{talent.topPerformer}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Highest revenue volume</p>
                </div>
              </div>

              {/* Rep Productivity Scorecard */}
              <ExpandablePanel
                title="Representative Productivity & Flight Risk Scorecard"
                subtitle="Assessment of sales velocity, win-rate, customer satisfaction, and retention indicators."
              >
                {() => (
                  <div className="overflow-x-auto max-h-96 overflow-y-auto pr-1">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground">
                          <th className="py-2.5 pr-3 font-medium">Representative</th>
                          <th className="py-2.5 px-3 text-right font-medium">Closed Revenue</th>
                          <th className="py-2.5 px-3 text-right font-medium">Deals</th>
                          <th className="py-2.5 px-3 text-right font-medium">Win Rate</th>
                          <th className="py-2.5 px-3 text-center font-medium">CSAT</th>
                          <th className="py-2.5 px-3 text-center font-medium">Attrition Risk</th>
                          <th className="py-2.5 pl-3 font-medium">Risk & Retention Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {talent.reps.map((rep) => (
                          <tr key={rep.repName} className="border-b border-border/50 hover:bg-secondary/40">
                            <td className="py-3 pr-3 font-semibold text-foreground flex items-center gap-2">
                              <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                                {rep.repName.slice(0, 2).toUpperCase()}
                              </span>
                              {rep.repName}
                            </td>
                            <td className="num py-3 px-3 text-right font-bold">{fmtMoney(rep.revenue, currency)}</td>
                            <td className="num py-3 px-3 text-right text-muted-foreground">{rep.dealCount}</td>
                            <td className="num py-3 px-3 text-right font-semibold text-foreground">{rep.winRatePct}%</td>
                            <td className="py-3 px-3 text-center font-semibold text-warning">{rep.csatScore} ★</td>
                            <td className="py-3 px-3 text-center">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  rep.flightRisk === "High"
                                    ? "bg-destructive/10 text-destructive"
                                    : rep.flightRisk === "Moderate"
                                      ? "bg-warning/10 text-warning"
                                      : "bg-success/10 text-success"
                                }`}
                              >
                                {rep.flightRisk} Risk
                              </span>
                            </td>
                            <td className="py-3 pl-3 text-xs text-muted-foreground">{rep.riskReason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </ExpandablePanel>
            </>
          ) : (
            <div className="panel p-8 text-center text-muted-foreground">
              <Users className="mx-auto size-8 text-muted-foreground/50" />
              <p className="mt-2 text-sm font-medium">No Sales Representative / Employee Column Found</p>
              <p className="mt-1 text-xs">Ensure your table has a Sales Rep, Owner, or Employee column.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MARKETING ATTRIBUTION & NPS */}
      {activeTab === "marketing" && (
        <div className="space-y-6">
          {/* Top NPS & Channel Stats */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="panel p-4">
              <p className="text-xs text-muted-foreground font-semibold">Net Promoter Score (NPS)</p>
              <p className="num mt-2 text-2xl font-bold text-primary">+{mkt.npsScore}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Promoters % minus Detractors %</p>
            </div>

            <div className="panel p-4">
              <p className="text-xs text-muted-foreground font-semibold">Promoter Advocates</p>
              <p className="num mt-2 text-2xl font-bold text-success">{mkt.promotersPct}%</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Score 5/5 satisfied champions</p>
            </div>

            <div className="panel p-4">
              <p className="text-xs text-muted-foreground font-semibold">Passive Accounts</p>
              <p className="num mt-2 text-2xl font-bold text-foreground">{mkt.passivesPct}%</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Score 4/5 neutral accounts</p>
            </div>

            <div className="panel p-4">
              <p className="text-xs text-muted-foreground font-semibold">Detractor Churn Risks</p>
              <p className="num mt-2 text-2xl font-bold text-destructive">{mkt.detractorsPct}%</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Score 1-3 friction alerts</p>
            </div>
          </div>

          {/* Channel Multi-Touch Attribution */}
          <ExpandablePanel
            title="Acquisition Channel & Regional Attribution"
            subtitle="Revenue contribution, deal conversions, and ROI multipliers across traffic & regional sources."
          >
            {(isExpanded) => (
              <div className="space-y-6">
                <div className={`w-full ${isExpanded ? "h-[540px]" : "h-[380px]"}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={mkt.channels} margin={{ top: 15, right: 15, left: 0, bottom: 25 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                      <XAxis dataKey="channel" stroke="var(--color-muted-foreground)" fontSize={11} />
                      <YAxis stroke="var(--color-muted-foreground)" fontSize={11} tickFormatter={(v) => fmtMoney(v, currency)} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--color-surface)",
                          borderColor: "var(--color-border)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                        formatter={(val: any) => [fmtMoney(Number(val ?? 0), currency), "Channel Revenue"]}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Bar name="Attributed Revenue" dataKey="revenue" fill="var(--color-primary)" radius={[6, 6, 0, 0]}>
                        {mkt.channels.map((_, idx) => (
                          <RechartsCell key={`cell-${idx}`} fill={PALETTE[idx % PALETTE.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {mkt.channels.map((ch, i) => (
                    <div key={ch.channel} className="rounded-xl border border-border bg-surface-strong p-3.5 space-y-1.5 shadow-2xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-foreground">{ch.channel}</span>
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                          {ch.roiMultiplier}x ROI
                        </span>
                      </div>
                      <p className="num text-base font-bold">{fmtMoney(ch.revenue, currency)}</p>
                      <p className="text-[11px] text-muted-foreground">{ch.dealCount} conversions · {ch.conversionRatePct}% conversion velocity</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </ExpandablePanel>
        </div>
      )}
    </div>
  );
}
