import { useState, useMemo } from "react";
import {
  Sliders,
  TrendingUp,
  DollarSign,
  Percent,
  Sparkles,
  RotateCcw,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Zap,
  BarChart3,
  Loader2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  Cell as RechartsCell,
  Legend,
} from "recharts";
import { toast } from "sonner";
import { MarkdownRenderer } from "@/components/ui/MarkdownRenderer";
import { ExpandablePanel } from "@/components/ui/ExpandablePanel";
import type { Analysis, TableProfile } from "@/lib/analyzer/types";
import { business, fmtMoney } from "@/lib/analyzer/business";
import {
  calculateScenario,
  type ScenarioParams,
} from "@/lib/analyzer/advancedAnalytics";
import { generateScenarioAdvice } from "@/lib/ai/groqAdvanced";

export function ScenarioStudio({
  analysis,
  table,
}: {
  analysis: Analysis;
  table: TableProfile;
}) {
  const report = useMemo(() => business(table), [table]);
  const currency = report.currency;

  const defaultParams: ScenarioParams = {
    priceChangePct: 10,
    conversionChangePct: 15,
    churnReductionPct: 20,
    cogsReductionPct: 8,
    acquisitionGrowthPct: 25,
  };

  const [params, setParams] = useState<ScenarioParams>(defaultParams);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [isLoadingAdvice, setIsLoadingAdvice] = useState(false);

  const results = useMemo(
    () => calculateScenario(report, params),
    [report, params],
  );

  const handleReset = () => {
    setParams(defaultParams);
    toast.info("Reset scenario levers to defaults");
  };

  const handleGenerateAdvice = async () => {
    setIsLoadingAdvice(true);
    try {
      const advice = await generateScenarioAdvice(analysis, params, results, table);
      setAiAdvice(advice);
      toast.success("AI Strategic Scenario Advice generated");
    } catch (err) {
      toast.error("Failed to generate scenario advice", {
        description: err instanceof Error ? err.message : "Error contacting Groq.",
      });
    } finally {
      setIsLoadingAdvice(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="panel p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sliders className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight">
                What-If Scenario & Financial Simulation Modeler
              </h2>
              <p className="text-xs text-muted-foreground">
                Stress-test revenue, margin, pricing elasticity, and retention levers with instant recalculation.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-secondary"
            >
              <RotateCcw className="size-3.5" />
              Reset Levers
            </button>
            <button
              onClick={handleGenerateAdvice}
              disabled={isLoadingAdvice}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 shadow-xs disabled:opacity-50"
            >
              {isLoadingAdvice ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" /> Evaluating…
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" />
                  AI Scenario Evaluation
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sliders Grid */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5 border-t border-border pt-4">
          {/* Price Change */}
          <div className="space-y-1.5 rounded-lg border border-border bg-surface-strong p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Price Adjustment</span>
              <span className="num font-bold text-primary">
                {params.priceChangePct >= 0 ? "+" : ""}
                {params.priceChangePct}%
              </span>
            </div>
            <input
              type="range"
              min="-25"
              max="50"
              step="1"
              value={params.priceChangePct}
              onChange={(e) =>
                setParams((p) => ({ ...p, priceChangePct: Number(e.target.value) }))
              }
              className="w-full accent-primary"
            />
            <p className="text-[10px] text-muted-foreground">Average order/deal price change</p>
          </div>

          {/* Conversion Uplift */}
          <div className="space-y-1.5 rounded-lg border border-border bg-surface-strong p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Conversion Uplift</span>
              <span className="num font-bold text-primary">
                {params.conversionChangePct >= 0 ? "+" : ""}
                {params.conversionChangePct}%
              </span>
            </div>
            <input
              type="range"
              min="-20"
              max="60"
              step="1"
              value={params.conversionChangePct}
              onChange={(e) =>
                setParams((p) => ({
                  ...p,
                  conversionChangePct: Number(e.target.value),
                }))
              }
              className="w-full accent-primary"
            />
            <p className="text-[10px] text-muted-foreground">Lead-to-win pipeline efficiency</p>
          </div>

          {/* Churn Reduction */}
          <div className="space-y-1.5 rounded-lg border border-border bg-surface-strong p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Churn Reduction</span>
              <span className="num font-bold text-success">
                -{params.churnReductionPct}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="50"
              step="1"
              value={params.churnReductionPct}
              onChange={(e) =>
                setParams((p) => ({
                  ...p,
                  churnReductionPct: Number(e.target.value),
                }))
              }
              className="w-full accent-primary"
            />
            <p className="text-[10px] text-muted-foreground">Slipping account retention save</p>
          </div>

          {/* COGS Reduction */}
          <div className="space-y-1.5 rounded-lg border border-border bg-surface-strong p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Cost Optimization</span>
              <span className="num font-bold text-success">
                -{params.cogsReductionPct}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="35"
              step="1"
              value={params.cogsReductionPct}
              onChange={(e) =>
                setParams((p) => ({
                  ...p,
                  cogsReductionPct: Number(e.target.value),
                }))
              }
              className="w-full accent-primary"
            />
            <p className="text-[10px] text-muted-foreground">Unit cost & operational savings</p>
          </div>

          {/* Acquisition Growth */}
          <div className="space-y-1.5 rounded-lg border border-border bg-surface-strong p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">New Acquisition</span>
              <span className="num font-bold text-primary">
                +{params.acquisitionGrowthPct}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={params.acquisitionGrowthPct}
              onChange={(e) =>
                setParams((p) => ({
                  ...p,
                  acquisitionGrowthPct: Number(e.target.value),
                }))
              }
              className="w-full accent-primary"
            />
            <p className="text-[10px] text-muted-foreground">New inbound customer growth</p>
          </div>
        </div>
      </div>

      {/* KPI Delta Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Projected Revenue
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="num text-2xl font-bold">{fmtMoney(results.projectedRevenue, currency)}</p>
            <span
              className={`flex items-center text-xs font-semibold ${
                results.revenueDelta >= 0 ? "text-success" : "text-destructive"
              }`}
            >
              {results.revenueDelta >= 0 ? (
                <ArrowUpRight className="size-3.5" />
              ) : (
                <ArrowDownRight className="size-3.5" />
              )}
              {results.revenueDelta >= 0 ? "+" : ""}
              {Math.round(results.revenueDeltaPct)}%
            </span>
          </div>
          <p className="num mt-1 text-xs text-muted-foreground">
            Baseline: {fmtMoney(results.baselineRevenue, currency)} (Delta: +
            {fmtMoney(results.revenueDelta, currency)})
          </p>
        </div>

        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Gross Profit Impact
          </span>
          <p className="num mt-1 text-2xl font-bold text-success">
            {fmtMoney(results.projectedGrossProfit, currency)}
          </p>
          <p className="num mt-1 text-xs text-muted-foreground">
            Profit Delta: +{fmtMoney(results.grossProfitDelta, currency)}
          </p>
        </div>

        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Gross Margin %
          </span>
          <p className="num mt-1 text-2xl font-bold">
            {results.projectedMarginPct.toFixed(1)}%
          </p>
          <p className="num mt-1 text-xs text-muted-foreground">
            Baseline: {results.baselineMarginPct.toFixed(1)}% (
            {results.projectedMarginPct >= results.baselineMarginPct ? "+" : ""}
            {(results.projectedMarginPct - results.baselineMarginPct).toFixed(1)} pts)
          </p>
        </div>

        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Leading Growth Driver
          </span>
          <p className="text-sm font-bold mt-1 text-primary">
            {results.waterfallImpacts[0]?.lever}
          </p>
          <p className="num mt-1 text-xs text-muted-foreground">
            Generates {Math.round(results.waterfallImpacts[0]?.percentageOfGain ?? 0)}% of total upside (+
            {fmtMoney(results.waterfallImpacts[0]?.impact ?? 0, currency)})
          </p>
        </div>
      </div>

      {/* Visual Projections: Monthly Trajectory & Waterfall */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Baseline vs Projected */}
        <ExpandablePanel
          title="Monthly Baseline vs Projected Trajectory"
          subtitle="Simulated revenue comparison across chronological periods."
        >
          {(isExpanded) => (
            <div className={`w-full ${isExpanded ? "h-[540px]" : "h-[380px]"}`}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={results.monthlyProjections} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} />
                  <XAxis dataKey="month" stroke="var(--color-muted-foreground)" fontSize={11} />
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
                  <Legend verticalAlign="top" height={36} />
                  <Line
                    type="monotone"
                    dataKey="baseline"
                    name="Baseline Revenue"
                    stroke="var(--color-muted-foreground)"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="projected"
                    name="Simulated Revenue"
                    stroke="var(--color-primary)"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "var(--color-primary)" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </ExpandablePanel>

        {/* Value Creation Waterfall */}
        <ExpandablePanel
          title="Value Creation by Strategic Lever"
          subtitle="Dollar contribution breakdown of each individual optimization lever."
        >
          {() => (
            <div className="space-y-4">
              {results.waterfallImpacts.map((w) => (
                <div key={w.lever} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{w.lever}</span>
                    <span className="num font-bold text-primary">
                      +{fmtMoney(w.impact, currency)}{" "}
                      <span className="font-normal text-muted-foreground">
                        ({Math.round(w.percentageOfGain)}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      style={{ width: `${Math.max(4, Math.round(w.percentageOfGain))}%` }}
                      className="h-full bg-primary"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </ExpandablePanel>
      </div>

      {/* AI Scenario Evaluation Output */}
      {aiAdvice && (
        <div className="panel p-5 space-y-3 border-primary/30 bg-primary/5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <h3 className="text-sm font-bold text-primary">
              AI Strategic Scenario Analysis & Feasibility Playbook
            </h3>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5 shadow-2xs">
            <MarkdownRenderer content={aiAdvice} />
          </div>
        </div>
      )}
    </div>
  );
}
