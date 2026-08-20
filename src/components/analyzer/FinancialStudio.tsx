import { useState, useMemo } from "react";
import {
  DollarSign,
  TrendingUp,
  Percent,
  Sparkles,
  ShieldAlert,
  PieChart as PieIcon,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  FileSpreadsheet,
} from "lucide-react";
import { toast } from "sonner";
import { MarkdownRenderer } from "@/components/ui/MarkdownRenderer";
import { ExpandablePanel } from "@/components/ui/ExpandablePanel";
import type { Analysis, TableProfile } from "@/lib/analyzer/types";
import { business, fmtMoney } from "@/lib/analyzer/business";
import {
  calculateUnitEconomics,
  type UnitEconomics,
} from "@/lib/analyzer/advancedAnalytics";
import { generateFinancialAudit } from "@/lib/ai/groqAdvanced";

export function FinancialStudio({
  analysis,
  table,
}: {
  analysis: Analysis;
  table: TableProfile;
}) {
  const report = useMemo(() => business(table), [table]);
  const currency = report.currency;

  const unitEcon = useMemo(() => calculateUnitEconomics(table), [table]);
  const [financialAudit, setFinancialAudit] = useState<string | null>(null);
  const [isLoadingAudit, setIsLoadingAudit] = useState(false);

  const handleGenerateAudit = async () => {
    setIsLoadingAudit(true);
    try {
      const audit = await generateFinancialAudit(analysis, table);
      setFinancialAudit(audit);
      toast.success("Financial Health & Unit Economics Audit generated");
    } catch (err) {
      toast.error("Failed to generate financial audit", {
        description: err instanceof Error ? err.message : "Error contacting Groq.",
      });
    } finally {
      setIsLoadingAudit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="panel p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <DollarSign className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight">
                Financial Health & Unit Economics Studio
              </h2>
              <p className="text-xs text-muted-foreground">
                LTV/CAC ratio, payback horizons, break-even thresholds, gross margin integrity & AI audit.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleGenerateAudit}
              disabled={isLoadingAudit}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 shadow-xs disabled:opacity-50"
            >
              {isLoadingAudit ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" /> Auditing…
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" />
                  {financialAudit ? "Regenerate Financial Audit" : "AI Financial Health Audit"}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Unit Economics KPI Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* LTV to CAC */}
        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            LTV to CAC Ratio
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="num text-2xl font-bold text-success">
              {unitEcon.ltvToCacRatio.toFixed(1)}x
            </p>
            <span className="text-xs font-semibold text-success">
              {unitEcon.ltvToCacRatio >= 3 ? "Healthy (>3x)" : "Moderate"}
            </span>
          </div>
          <p className="num mt-1 text-xs text-muted-foreground">
            Estimated LTV: {fmtMoney(unitEcon.customerLifetimeValue, currency)} vs CAC:{" "}
            {fmtMoney(unitEcon.estCac, currency)}
          </p>
        </div>

        {/* CAC Payback Period */}
        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Payback Horizon
          </span>
          <p className="num mt-1 text-2xl font-bold">
            {unitEcon.paybackMonths} Month{unitEcon.paybackMonths === 1 ? "" : "s"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Time required to recoup customer acquisition expenditure.
          </p>
        </div>

        {/* Gross Margin % */}
        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Gross Margin %
          </span>
          <p className="num mt-1 text-2xl font-bold text-primary">
            {unitEcon.grossMarginPct.toFixed(1)}%
          </p>
          <p className="num mt-1 text-xs text-muted-foreground">
            Average Order Value: {fmtMoney(unitEcon.averageOrderValue, currency)}
          </p>
        </div>

        {/* Break-Even Revenue */}
        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Break-Even Threshold
          </span>
          <p className="num mt-1 text-2xl font-bold">
            {fmtMoney(unitEcon.breakEvenRevenue, currency)}
          </p>
          <p className="num mt-1 text-xs text-muted-foreground">
            Requires ~{unitEcon.breakEvenOrders.toLocaleString()} orders to cover overhead
          </p>
        </div>
      </div>

      {/* Break-Even & Cost Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ExpandablePanel
          title="Cost Structure & Operating Margin Breakdown"
          subtitle="Estimated allocation of gross revenue across COGS, overhead, and operating contribution."
        >
          {() => (
            <div className="space-y-4">
              {[
                {
                  label: "Gross Profit Contribution",
                  share: unitEcon.grossMarginPct,
                  color: "bg-success",
                },
                {
                  label: "Direct Cost of Goods (COGS)",
                  share: 100 - unitEcon.grossMarginPct,
                  color: "bg-chart-2",
                },
                {
                  label: "Estimated Fixed Operating Expenses",
                  share: 28.0,
                  color: "bg-primary",
                },
                {
                  label: "Net Operating Margin (EBITDA Estimate)",
                  share: Math.max(0, unitEcon.grossMarginPct - 28.0),
                  color: "bg-chart-4",
                },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{item.label}</span>
                    <span className="num font-bold">{item.share.toFixed(1)}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div style={{ width: `${item.share}%` }} className={`h-full ${item.color}`} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </ExpandablePanel>

        <ExpandablePanel
          title="Customer Economics & Retention Health"
          subtitle="Key behavioral multipliers driving customer lifetime monetization."
        >
          {() => (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-surface-strong p-3.5 space-y-1">
                <span className="text-xs text-muted-foreground">Repeat Purchase Rate</span>
                <p className="num text-xl font-bold">{unitEcon.repeatPurchaseRatePct.toFixed(1)}%</p>
                <p className="text-[11px] text-muted-foreground">Accounts with 2+ transactions</p>
              </div>

              <div className="rounded-lg border border-border bg-surface-strong p-3.5 space-y-1">
                <span className="text-xs text-muted-foreground">Quick Liquidity Ratio</span>
                <p className="num text-xl font-bold">{unitEcon.quickRatio}x</p>
                <p className="text-[11px] text-muted-foreground">Working capital safety factor</p>
              </div>

              <div className="rounded-lg border border-border bg-surface-strong p-3.5 space-y-1">
                <span className="text-xs text-muted-foreground">Average Order Size</span>
                <p className="num text-xl font-bold">{fmtMoney(unitEcon.averageOrderValue, currency)}</p>
                <p className="text-[11px] text-muted-foreground">Blended revenue per transaction</p>
              </div>

              <div className="rounded-lg border border-border bg-surface-strong p-3.5 space-y-1">
                <span className="text-xs text-muted-foreground">Est. Lifetime Value</span>
                <p className="num text-xl font-bold text-success">{fmtMoney(unitEcon.customerLifetimeValue, currency)}</p>
                <p className="text-[11px] text-muted-foreground">Gross profit per customer</p>
              </div>
            </div>
          )}
        </ExpandablePanel>
      </div>

      {/* AI Financial Health Audit */}
      {financialAudit ? (
        <div className="panel p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <h3 className="text-sm font-bold">AI Financial & Margin Leakage Audit</h3>
            </div>
            <span className="text-xs text-muted-foreground">
              Powered by Enterprise AI Engine
            </span>
          </div>
              <div className="pt-2">
                <MarkdownRenderer content={financialAudit} />
              </div>
        </div>
      ) : (
        <div className="panel p-10 text-center border-dashed">
          <DollarSign className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm font-semibold">Run AI Financial Audit</p>
          <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
            Click "AI Financial Health Audit" above to perform DuPont Return analysis, margin leakage scans, and capital allocation recommendations.
          </p>
        </div>
      )}
    </div>
  );
}
