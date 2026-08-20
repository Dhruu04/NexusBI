import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { formatNumber } from "@/lib/analyzer/analyze";
import type { TableProfile } from "@/lib/analyzer/types";
import { ExpandablePanel } from "@/components/ui/ExpandablePanel";

function histogram(values: number[], bins = 10) {
  if (!values.length) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return [{ name: formatNumber(min), value: values.length }];
  const step = (max - min) / bins;
  const buckets = Array.from({ length: bins }, (_, i) => ({
    name: `${formatNumber(min + i * step)}–${formatNumber(min + (i + 1) * step)}`,
    value: 0,
  }));
  for (const v of values) {
    const idx = Math.min(bins - 1, Math.floor((v - min) / step));
    const b = buckets[idx];
    if (b) b.value++;
  }
  return buckets;
}

export function DistributionGrid({ table }: { table: TableProfile }) {
  const numeric = table.columns.filter((c) => c.type === "number" && c.numbers?.length);
  const categorical = table.columns.filter(
    (c) => (c.type === "category" || c.type === "boolean") && c.top.length > 1,
  );
  if (!numeric.length && !categorical.length) return null;

  const axis = {
    stroke: "var(--color-muted-foreground)",
    fontSize: 10,
    tickLine: false,
    axisLine: false,
  } as const;
  const tooltipStyle = {
    background: "var(--color-surface)",
    border: "1px solid var(--color-border)",
    borderRadius: "0.5rem",
    fontSize: 12,
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {numeric.slice(0, 8).map((c) => {
        const histData = histogram(c.numbers ?? []);
        return (
          <ExpandablePanel
            key={c.index}
            title={`${c.name} Distribution Histogram`}
            subtitle={`Sum ${formatNumber(c.stats!.sum, c.currency)} · Mean ${formatNumber(c.stats!.mean, c.currency)} · Median ${formatNumber(c.stats!.median, c.currency)} · σ ${formatNumber(c.stats!.stddev)}`}
          >
            {(isExpanded) => {
              const h = isExpanded ? 540 : 340;
              return (
                <div className="w-full overflow-x-auto overflow-y-hidden pb-2" style={{ height: `${h}px` }}>
                  <div style={{ height: "100%", minWidth: "380px" }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={histData} margin={{ top: 10, right: 15, left: 0, bottom: 25 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} opacity={0.6} />
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} opacity={0.6} />
                        <XAxis dataKey="name" {...axis} interval={0} angle={-25} textAnchor="end" height={56} />
                        <YAxis {...axis} width={40} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [v, "Record Frequency"]} />
                        <Legend verticalAlign="top" height={32} />
                        <Bar name="Record Frequency" dataKey="value" radius={[4, 4, 0, 0]} fill="var(--color-chart-1)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            }}
          </ExpandablePanel>
        );
      })}

      {categorical.slice(0, 6).map((c) => {
        const max = c.top[0]?.count ?? 1;
        return (
          <div key={c.index} className="panel p-5">
            <h3 className="text-base font-semibold">{c.name} Category Spread</h3>
            <p className="num mt-1 text-xs text-muted-foreground">
              {c.unique} distinct values · {c.missing} blank records
            </p>
            <ul className="mt-4 space-y-2.5">
              {c.top.slice(0, 10).map((t) => (
                <li key={t.label} className="flex items-center gap-3">
                  <span className="w-36 shrink-0 truncate text-xs font-semibold">{t.label}</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-secondary">
                    <span
                      className="block h-full rounded-full bg-primary"
                      style={{ width: `${(t.count / max) * 100}%` }}
                    />
                  </span>
                  <span className="num w-14 text-right text-xs font-bold text-muted-foreground">
                    {Math.round((t.count / Math.max(1, c.filled)) * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}