import { useState, useMemo } from "react";
import {
  PieChart as PieIcon,
  TrendingUp,
  Award,
  Sparkles,
  Shield,
  Layers,
  Globe,
  Loader2,
  Download,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import { toast } from "sonner";
import { MarkdownRenderer } from "@/components/ui/MarkdownRenderer";
import { ExpandablePanel } from "@/components/ui/ExpandablePanel";
import type { Analysis, TableProfile } from "@/lib/analyzer/types";
import { business, fmtMoney } from "@/lib/analyzer/business";
import { calculateBcgMatrix, type BcgItem } from "@/lib/analyzer/advancedAnalytics";
import { generateStrategyFrameworks } from "@/lib/ai/groqAdvanced";

const QUADRANT_COLORS: Record<BcgItem["quadrant"], string> = {
  Star: "oklch(0.55 0.14 155)",
  "Cash Cow": "oklch(0.48 0.13 225)",
  "Question Mark": "oklch(0.7 0.14 65)",
  Dog: "oklch(0.56 0.19 28)",
};

export function StrategyStudio({
  analysis,
  table,
}: {
  analysis: Analysis;
  table: TableProfile;
}) {
  const report = useMemo(() => business(table), [table]);
  const currency = report.currency;

  const bcgItems = useMemo(() => calculateBcgMatrix(table), [table]);
  const [strategyReport, setStrategyReport] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"bcg" | "frameworks">("bcg");

  const handleGenerateStrategy = async () => {
    setIsLoading(true);
    try {
      const rep = await generateStrategyFrameworks(analysis, table);
      setStrategyReport(rep);
      toast.success("Strategic Management Report generated");
    } catch (err) {
      toast.error("Failed to generate strategic analysis", {
        description: err instanceof Error ? err.message : "Error contacting Groq.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="panel p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Layers className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight">
                Market Strategy & Management Frameworks
              </h2>
              <p className="text-xs text-muted-foreground">
                BCG Growth-Share Portfolio Matrix, Porter's Five Forces, Ansoff Vectors & PESTLE Macro Scanning.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleGenerateStrategy}
              disabled={isLoading}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 shadow-xs disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" /> Synthesizing…
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" />
                  {strategyReport ? "Regenerate Strategic Report" : "Generate AI Strategic Report"}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sub-nav */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
          <button
            onClick={() => setActiveTab("bcg")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              activeTab === "bcg"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-border bg-surface hover:bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            <Award className="size-3.5" />
            BCG Growth-Share Matrix
          </button>
          <button
            onClick={() => setActiveTab("frameworks")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              activeTab === "frameworks"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-border bg-surface hover:bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            <Globe className="size-3.5" />
            Porter's 5 Forces, Ansoff & PESTLE
          </button>
        </div>
      </div>

      {/* Tab 1: BCG Growth-Share Matrix */}
      {activeTab === "bcg" && (
        <div className="space-y-6">
          {bcgItems.length > 0 ? (
            <>
              {/* 4 Quadrants Summary Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {(["Star", "Cash Cow", "Question Mark", "Dog"] as const).map((quad) => {
                  const matching = bcgItems.filter((b) => b.quadrant === quad);
                  const totalRev = matching.reduce((a, b) => a + b.revenue, 0);
                  return (
                    <div
                      key={quad}
                      className="panel p-4 space-y-2 transition-all hover:border-primary/40"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          style={{ color: QUADRANT_COLORS[quad] }}
                          className="text-xs font-bold uppercase tracking-wider"
                        >
                          {quad}s ({matching.length})
                        </span>
                        <span
                          style={{ backgroundColor: `${QUADRANT_COLORS[quad]}15` }}
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        >
                          {fmtMoney(totalRev, currency)}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {matching.map((m) => (
                          <div key={m.category} className="text-xs flex items-center justify-between">
                            <span className="font-medium truncate">{m.category}</span>
                            <span className="num font-semibold text-muted-foreground">
                              {Math.round(m.sharePct)}% share
                            </span>
                          </div>
                        ))}
                        {!matching.length && (
                          <p className="text-xs italic text-muted-foreground">No categories in this quadrant</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* BCG Items Detail Table & Visual Quadrant Chart */}
              <ExpandablePanel
                title="BCG Growth-Share Matrix Scatter Visualizer"
                subtitle="Positioning of business units based on relative market share (X-axis) and growth velocity rate (Y-axis)."
              >
                {(isExpanded) => (
                  <div className="space-y-6">
                    <div className={`w-full ${isExpanded ? "h-96" : "h-64"}`}>
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                          <XAxis
                            type="number"
                            dataKey="sharePct"
                            name="Market Share %"
                            unit="%"
                            stroke="var(--color-muted-foreground)"
                            fontSize={11}
                          />
                          <YAxis
                            type="number"
                            dataKey="growthRatePct"
                            name="Growth Rate %"
                            unit="%"
                            stroke="var(--color-muted-foreground)"
                            fontSize={11}
                          />
                          <ZAxis type="number" dataKey="revenue" range={[80, 450]} name="Revenue" />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "var(--color-surface)",
                              borderColor: "var(--color-border)",
                              borderRadius: "8px",
                              fontSize: "12px",
                            }}
                            formatter={(val: any, name: any) => [
                              name === "Revenue" ? fmtMoney(Number(val ?? 0), currency) : `${val}%`,
                              name,
                            ]}
                          />
                          <Scatter name="Offerings" data={bcgItems}>
                            {bcgItems.map((item) => (
                              <Cell
                                key={item.category}
                                fill={QUADRANT_COLORS[item.quadrant]}
                              />
                            ))}
                          </Scatter>
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border text-muted-foreground">
                            <th className="py-2.5 pr-4 font-medium">Category / Product Line</th>
                            <th className="py-2.5 px-3 font-medium">Quadrant</th>
                            <th className="py-2.5 px-3 text-right font-medium">Revenue</th>
                            <th className="py-2.5 px-3 text-right font-medium">Market Share</th>
                            <th className="py-2.5 px-3 text-right font-medium">Growth Rate</th>
                            <th className="py-2.5 pl-4 font-medium">Prescriptive Strategy</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bcgItems.map((item) => (
                            <tr key={item.category} className="border-b border-border/50 hover:bg-secondary/40">
                              <td className="py-3 pr-4 font-semibold">{item.category}</td>
                              <td className="py-3 px-3">
                                <span
                                  style={{
                                    backgroundColor: `${QUADRANT_COLORS[item.quadrant]}15`,
                                    color: QUADRANT_COLORS[item.quadrant],
                                  }}
                                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                >
                                  {item.quadrant}
                                </span>
                              </td>
                              <td className="num py-3 px-3 text-right font-semibold">
                                {fmtMoney(item.revenue, currency)}
                              </td>
                              <td className="num py-3 px-3 text-right text-muted-foreground">
                                {item.sharePct.toFixed(1)}%
                              </td>
                              <td className="num py-3 px-3 text-right text-muted-foreground">
                                {item.growthRatePct >= 0 ? "+" : ""}
                                {item.growthRatePct.toFixed(1)}%
                              </td>
                              <td className="py-3 pl-4 text-muted-foreground leading-relaxed">
                                {item.recommendation}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </ExpandablePanel>
            </>
          ) : (
            <div className="panel p-8 text-center text-muted-foreground">
              <PieIcon className="mx-auto size-8 text-muted-foreground" />
              <p className="mt-2 text-sm font-medium">BCG Matrix requires Category/Product data</p>
              <p className="mt-1 text-xs">
                Ensure a category column is present or mapped in the Business & CRM tab.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Strategy Frameworks & AI Synthesis */}
      {activeTab === "frameworks" && (
        <div className="space-y-6">
          {strategyReport ? (
            <div className="panel p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-primary" />
                  <h3 className="text-sm font-bold">Comprehensive Strategic Management Report</h3>
                </div>
                <span className="text-xs text-muted-foreground">
                  Synthesized by Enterprise AI Engine
                </span>
              </div>
              <div className="pt-2">
                <MarkdownRenderer content={strategyReport} />
              </div>
            </div>
          ) : (
            <div className="panel p-12 text-center border-dashed">
              <Globe className="mx-auto size-10 text-muted-foreground/40" />
              <p className="mt-3 text-sm font-semibold">Generate Strategic Frameworks</p>
              <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
                Click "Generate AI Strategic Report" above to automatically evaluate Porter's Five Forces, Ansoff Growth Vectors, and PESTLE macro environment.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
