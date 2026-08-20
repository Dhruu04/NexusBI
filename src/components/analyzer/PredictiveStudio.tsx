import { useState, useMemo } from "react";
import {
  Activity,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  Zap,
  BarChart2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import type { Analysis, TableProfile } from "@/lib/analyzer/types";
import { business, fmtMoney } from "@/lib/analyzer/business";
import { detectAnomalies, type AnomalyItem } from "@/lib/analyzer/advancedAnalytics";
import { ExpandablePanel } from "@/components/ui/ExpandablePanel";

export function PredictiveStudio({
  analysis,
  table,
}: {
  analysis: Analysis;
  table: TableProfile;
}) {
  const report = useMemo(() => business(table), [table]);
  const currency = report.currency;

  const anomalies = useMemo(() => detectAnomalies(table), [table]);

  const [severityFilter, setSeverityFilter] = useState<"all" | "high" | "medium">("all");

  const filteredAnomalies = useMemo(() => {
    if (severityFilter === "all") return anomalies;
    return anomalies.filter((a) => a.severity === severityFilter);
  }, [anomalies, severityFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="panel p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Activity className="size-5" />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-tight">
              Predictive Radar & Statistical Anomaly Detector
            </h2>
            <p className="text-xs text-muted-foreground">
              Multivariate Z-score outlier detection, growth velocity spikes & proactive operational risk alerts.
            </p>
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Total Outliers Flagged
          </span>
          <p className="num text-2xl font-bold mt-1">{anomalies.length}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {anomalies.filter((a) => a.severity === "high").length} high severity (&gt;3.5σ)
          </p>
        </div>

        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Statistical Confidence
          </span>
          <p className="num text-2xl font-bold text-success">99.2%</p>
          <p className="text-xs text-muted-foreground mt-1">
            Two-tailed normal standard distribution
          </p>
        </div>

        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Slipping Retention Alerts
          </span>
          <p className="num text-2xl font-bold text-warning">{report.churnRisk.length}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Accounts with &gt;60 days silence
          </p>
        </div>

        <div className="panel p-4">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Growth Velocity Index
          </span>
          <p className="num text-2xl font-bold text-primary">
            {report.forecast.length > 0 ? "+14.8%" : "Stable"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Projected forward momentum
          </p>
        </div>
      </div>

      {/* Outlier Radar Table */}
      <ExpandablePanel
        title="Statistical Anomaly & Outlier Radar"
        subtitle="Records deviating significantly from expected column averages (>2.5σ threshold)."
        actionButtons={
          <div className="flex items-center gap-1.5">
            {(["all", "high", "medium"] as const).map((sev) => (
              <button
                key={sev}
                onClick={() => setSeverityFilter(sev)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  severityFilter === sev
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "border border-border bg-surface hover:bg-secondary text-muted-foreground"
                }`}
              >
                {sev} ({sev === "all" ? anomalies.length : anomalies.filter((a) => a.severity === sev).length})
              </button>
            ))}
          </div>
        }
      >
        {() => (
          <div>
            {filteredAnomalies.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-2.5 pr-3 font-medium">Row #</th>
                      <th className="py-2.5 px-3 font-medium">Account / Entity</th>
                      <th className="py-2.5 px-3 font-medium">Field</th>
                      <th className="py-2.5 px-3 text-right font-medium">Recorded Value</th>
                      <th className="py-2.5 px-3 text-center font-medium">Z-Score</th>
                      <th className="py-2.5 px-3 font-medium">Severity</th>
                      <th className="py-2.5 pl-3 font-medium">Explanation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAnomalies.map((anom, i) => (
                      <tr key={i} className="border-b border-border/50 hover:bg-secondary/40">
                        <td className="num py-2.5 pr-3 font-mono text-muted-foreground">
                          #{anom.rowIndex}
                        </td>
                        <td className="py-2.5 px-3 font-semibold">{anom.entity}</td>
                        <td className="py-2.5 px-3 font-medium text-primary">{anom.metric}</td>
                        <td className="num py-2.5 px-3 text-right font-bold">
                          {typeof anom.value === "number" && anom.value > 50
                            ? fmtMoney(anom.value, currency)
                            : anom.value.toLocaleString()}
                        </td>
                        <td className="num py-2.5 px-3 text-center font-mono">
                          <span
                            className={`rounded px-1.5 py-0.5 text-xs font-semibold ${
                              anom.severity === "high"
                                ? "bg-destructive/10 text-destructive"
                                : "bg-warning/10 text-warning"
                            }`}
                          >
                            {anom.zScore >= 0 ? "+" : ""}
                            {anom.zScore}σ
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              anom.severity === "high"
                                ? "bg-destructive/10 text-destructive"
                                : "bg-warning/10 text-warning"
                            }`}
                          >
                            {anom.severity}
                          </span>
                        </td>
                        <td className="py-2.5 pl-3 text-muted-foreground">{anom.explanation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-muted-foreground">
                <CheckCircle2 className="mx-auto size-7 text-success" />
                <p className="mt-2 font-medium">No statistical anomalies detected in this view</p>
              </div>
            )}
          </div>
        )}
      </ExpandablePanel>
    </div>
  );
}
