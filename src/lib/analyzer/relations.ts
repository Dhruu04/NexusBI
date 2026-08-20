import type { Analysis, ColumnProfile, TableProfile } from "./types";
import { toNumber, toDate } from "./analyze";

export interface Pair {
  a: string;
  b: string;
  ai: number;
  bi: number;
  r: number;
  n: number;
}

export function pearson(xs: number[], ys: number[]): number | null {
  const n = xs.length;
  if (n < 3) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = (xs[i] as number) - mx;
    const b = (ys[i] as number) - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const den = Math.sqrt(dx * dy);
  if (!den) return null;
  const r = num / den;
  return Number.isFinite(r) ? r : null;
}

function paired(table: TableProfile, a: ColumnProfile, b: ColumnProfile) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const row of table.rows) {
    const x = toNumber(row[a.index] ?? null);
    const y = toNumber(row[b.index] ?? null);
    if (x !== null && y !== null) {
      xs.push(x);
      ys.push(y);
    }
  }
  return { xs, ys };
}

export function correlations(table: TableProfile): { cols: ColumnProfile[]; matrix: (number | null)[][]; pairs: Pair[] } {
  const cols = table.columns.filter((c) => c.type === "number" && c.unique > 1).slice(0, 12);
  const matrix: (number | null)[][] = cols.map(() => cols.map(() => null));
  const pairs: Pair[] = [];
  for (let i = 0; i < cols.length; i++) {
    matrix[i]![i] = 1;
    for (let j = i + 1; j < cols.length; j++) {
      const { xs, ys } = paired(table, cols[i]!, cols[j]!);
      const r = pearson(xs, ys);
      matrix[i]![j] = r;
      matrix[j]![i] = r;
      if (r !== null)
        pairs.push({ a: cols[i]!.name, b: cols[j]!.name, ai: cols[i]!.index, bi: cols[j]!.index, r, n: xs.length });
    }
  }
  pairs.sort((p, q) => Math.abs(q.r) - Math.abs(p.r));
  return { cols, matrix, pairs };
}

export function scatterPoints(table: TableProfile, ai: number, bi: number) {
  const pts: { x: number; y: number }[] = [];
  for (const row of table.rows) {
    const x = toNumber(row[ai] ?? null);
    const y = toNumber(row[bi] ?? null);
    if (x !== null && y !== null) pts.push({ x, y });
  }
  return pts.slice(0, 1000);
}

export function regression(pts: { x: number; y: number }[]) {
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((a, p) => a + p.x, 0) / n;
  const my = pts.reduce((a, p) => a + p.y, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of pts) {
    num += (p.x - mx) * (p.y - my);
    den += (p.x - mx) ** 2;
  }
  if (!den) return null;
  const slope = num / den;
  return { slope, intercept: my - slope * mx };
}

export interface Trend {
  table: string;
  dateColumn: string;
  metric: string;
  points: { t: number; label: string; value: number }[];
  granularPoints: { t: number; label: string; value: number }[];
  changePct: number | null;
  direction: "up" | "down" | "flat";
  slope: number;
}

export function trends(table: TableProfile): Trend[] {
  const dateCol = table.columns.find((c) => c.type === "date");
  if (!dateCol) return [];
  const metrics = table.columns.filter((c) => c.type === "number").slice(0, 4);
  const out: Trend[] = [];
  for (const m of metrics) {
    const buckets = new Map<number, { label: string; values: number[] }>();
    const granularList: { t: number; label: string; value: number }[] = [];

    for (let rIdx = 0; rIdx < table.rows.length; rIdx++) {
      const row = table.rows[rIdx];
      const t = toDate(row[dateCol.index] ?? null);
      const v = toNumber(row[m.index] ?? null);
      if (t === null || v === null) continue;
      const d = new Date(t);
      const key = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
      const label = `${d.toLocaleString("en-US", { month: "short" })} ${d.getUTCFullYear()}`;
      const b = buckets.get(key) ?? { label, values: [] };
      b.values.push(v);
      buckets.set(key, b);

      const dayLabel = `${d.toLocaleString("en-US", { month: "short", day: "numeric" })} (#${rIdx + 1})`;
      granularList.push({ t, label: dayLabel, value: v });
    }

    const points = [...buckets.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([t, b]) => ({ t, label: b.label, value: b.values.reduce((a, c) => a + c, 0) }));
    if (points.length < 2 && granularList.length < 2) continue;

    const sortedGranular = granularList.sort((a, b) => a.t - b.t);

    const reg = regression(points.map((p, i) => ({ x: i, y: p.value })));
    const first = points[0]?.value ?? 0;
    const last = points[points.length - 1]?.value ?? 0;
    const changePct = first !== 0 ? ((last - first) / Math.abs(first)) * 100 : null;
    const slope = reg?.slope ?? 0;
    out.push({
      table: table.name,
      dateColumn: dateCol.name,
      metric: m.name,
      points,
      granularPoints: sortedGranular,
      changePct,
      direction: Math.abs(slope) < 1e-9 ? "flat" : slope > 0 ? "up" : "down",
      slope,
    });
  }
  return out;
}

export interface QualityReport {
  table: string;
  score: number;
  completeness: number;
  duplicateRows: number;
  constantColumns: string[];
  highCardinality: string[];
  emptyColumns: string[];
  columns: { name: string; fill: number; type: string; unique: number }[];
}

export function quality(table: TableProfile): QualityReport {
  const rows = Math.max(1, table.rowCount);
  const emptyColumns = table.columns.filter((c) => c.filled === 0).map((c) => c.name);
  const constantColumns = table.columns.filter((c) => c.filled > 0 && c.unique === 1).map((c) => c.name);
  const highCardinality = table.columns
    .filter((c) => c.type !== "number" && c.filled > 8 && c.unique === c.filled)
    .map((c) => c.name);
  let score = 100;
  score -= (1 - table.completeness) * 45;
  score -= Math.min(25, (table.duplicateRows / rows) * 100);
  score -= emptyColumns.length * 6;
  score -= constantColumns.length * 3;
  return {
    table: table.name,
    score: Math.max(0, Math.round(score)),
    completeness: table.completeness,
    duplicateRows: table.duplicateRows,
    constantColumns,
    highCardinality,
    emptyColumns,
    columns: table.columns.map((c) => ({
      name: c.name,
      fill: c.filled / rows,
      type: c.type,
      unique: c.unique,
    })),
  };
}

export interface SearchHit {
  table: string;
  docName: string;
  rowIndex: number;
  column: string;
  value: string;
  row: string[];
  columns: string[];
}

export function searchAll(analysis: Analysis, query: string, limit = 200): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const hits: SearchHit[] = [];
  for (const t of analysis.tables) {
    const names = t.columns.map((c) => c.name);
    for (let r = 0; r < t.rows.length && hits.length < limit; r++) {
      const row = t.rows[r]!;
      for (let c = 0; c < row.length; c++) {
        const raw = row[c];
        if (raw === null || raw === undefined) continue;
        const s = String(raw);
        if (s.toLowerCase().includes(q)) {
          hits.push({
            table: t.name,
            docName: t.docName,
            rowIndex: r + 1,
            column: names[c] ?? `Column ${c + 1}`,
            value: s,
            row: row.map((v) => (v === null || v === undefined ? "" : String(v))),
            columns: names,
          });
          break;
        }
      }
    }
  }
  return hits;
}
