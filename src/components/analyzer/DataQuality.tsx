import { quality } from "@/lib/analyzer/relations";
import type { Analysis } from "@/lib/analyzer/types";
import { ShieldCheck } from "lucide-react";

function tone(score: number) {
  if (score >= 85) return "text-success";
  if (score >= 65) return "text-primary";
  return "text-warning";
}

export function DataQuality({ analysis }: { analysis: Analysis }) {
  const reports = analysis.tables.map(quality);
  if (!reports.length) return null;

  return (
    <div className="panel p-5">
      <div className="flex items-center gap-2">
        <ShieldCheck className="size-4 text-primary" />
        <h2 className="text-lg font-semibold">Data quality</h2>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Fill rate, duplicates and column health scored for every table.
      </p>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {reports.map((q) => (
          <div key={q.table} className="rounded-lg border border-border bg-surface-strong p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate text-sm font-medium">{q.table}</p>
              <p className={`num text-2xl font-semibold ${tone(q.score)}`}>{q.score}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {Math.round(q.completeness * 100)}% filled · {q.duplicateRows} duplicate rows ·{" "}
              {q.columns.length} fields
            </p>
            <ul className="mt-3 space-y-1.5">
              {q.columns.slice(0, 10).map((c) => (
                <li key={c.name} className="flex items-center gap-2 text-xs">
                  <span className="w-28 shrink-0 truncate" title={c.name}>
                    {c.name}
                  </span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                    <span
                      className="block h-full rounded-full bg-primary"
                      style={{ width: `${Math.round(c.fill * 100)}%` }}
                    />
                  </span>
                  <span className="num w-10 shrink-0 text-right text-muted-foreground">
                    {Math.round(c.fill * 100)}%
                  </span>
                </li>
              ))}
            </ul>
            {(q.emptyColumns.length > 0 ||
              q.constantColumns.length > 0 ||
              q.highCardinality.length > 0) && (
              <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                {q.emptyColumns.length > 0 && <li>Empty fields: {q.emptyColumns.join(", ")}</li>}
                {q.constantColumns.length > 0 && (
                  <li>Single-value fields: {q.constantColumns.join(", ")}</li>
                )}
                {q.highCardinality.length > 0 && (
                  <li>Likely identifiers: {q.highCardinality.join(", ")}</li>
                )}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
