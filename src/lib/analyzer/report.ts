import type { Analysis } from "./types";
import { formatNumber } from "./analyze";
import { correlations, quality, trends } from "./relations";

function download(name: string, mime: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportJson(analysis: Analysis) {
  const payload = {
    generatedAt: new Date().toISOString(),
    totals: analysis.totals,
    files: analysis.docs.map((d) => ({ name: d.name, kind: d.kind, size: d.size, meta: d.meta })),
    insights: analysis.insights,
    tables: analysis.tables.map((t) => ({
      name: t.name,
      document: t.docName,
      rows: t.rowCount,
      completeness: t.completeness,
      duplicateRows: t.duplicateRows,
      quality: quality(t).score,
      correlations: correlations(t).pairs.slice(0, 10),
      trends: trends(t).map((x) => ({
        metric: x.metric,
        direction: x.direction,
        changePct: x.changePct,
      })),
      columns: t.columns.map((c) => ({
        name: c.name,
        type: c.type,
        filled: c.filled,
        missing: c.missing,
        unique: c.unique,
        stats: c.stats,
        top: c.top.slice(0, 5),
      })),
    })),
    text: analysis.text,
  };
  download("analytics-doc-summary.json", "application/json", JSON.stringify(payload, null, 2));
}

export function exportCsvSummary(analysis: Analysis) {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [
    ["Table", "Column", "Type", "Filled", "Missing", "Unique", "Sum", "Mean", "Median", "Min", "Max"],
  ];
  for (const t of analysis.tables)
    for (const c of t.columns)
      rows.push([
        t.name,
        c.name,
        c.type,
        String(c.filled),
        String(c.missing),
        String(c.unique),
        c.stats ? String(c.stats.sum) : "",
        c.stats ? String(c.stats.mean) : "",
        c.stats ? String(c.stats.median) : "",
        c.stats ? String(c.stats.min) : "",
        c.stats ? String(c.stats.max) : "",
      ]);
  download("analytics-column-summary.csv", "text/csv", rows.map((r) => r.map(esc).join(",")).join("\n"));
}

export function buildMarkdown(analysis: Analysis): string {
  const L: string[] = [];
  L.push(`# Analysis report`, "", `Generated ${new Date().toLocaleString()}`, "");
  L.push(
    `**${analysis.totals.files}** files · **${analysis.totals.rows}** rows · **${analysis.totals.columns}** fields · **${analysis.totals.words}** words`,
    "",
  );
  L.push("## Key findings", "");
  for (const i of analysis.insights) L.push(`- **${i.title}** — ${i.detail}`);
  for (const t of analysis.tables) {
    const q = quality(t);
    L.push("", `## ${t.name} (${t.docName})`, "");
    L.push(
      `${t.rowCount} rows · ${t.columns.length} fields · quality score ${q.score}/100 · ${Math.round(t.completeness * 100)}% filled`,
      "",
    );
    L.push("| Field | Type | Filled | Unique | Sum | Mean |", "| --- | --- | --- | --- | --- | --- |");
    for (const c of t.columns)
      L.push(
        `| ${c.name} | ${c.type} | ${c.filled} | ${c.unique} | ${c.stats ? formatNumber(c.stats.sum, c.currency) : "-"} | ${c.stats ? formatNumber(c.stats.mean, c.currency) : "-"} |`,
      );
    const pairs = correlations(t).pairs.slice(0, 5);
    if (pairs.length) {
      L.push("", "**Strongest relationships**", "");
      for (const p of pairs) L.push(`- ${p.a} vs ${p.b}: r = ${p.r.toFixed(2)} (${p.n} points)`);
    }
  }
  if (analysis.text) {
    L.push("", "## Narrative summary", "");
    for (const h of analysis.text.highlights) L.push(`- ${h}`);
    L.push(
      "",
      `Themes: ${analysis.text.keywords.slice(0, 12).map((k) => k.label).join(", ")}`,
    );
  }
  return L.join("\n");
}

export function exportMarkdown(analysis: Analysis) {
  download("analytics-report.md", "text/markdown", buildMarkdown(analysis));
}

export function printReport() {
  window.print();
}
