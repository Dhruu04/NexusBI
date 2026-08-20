import type {
  Analysis,
  Cell,
  ColumnProfile,
  ColumnType,
  Insight,
  NumericStats,
  ParsedDoc,
  RawTable,
  TableProfile,
  TextProfile,
} from "./types";

const CURRENCY = /[$€£¥₹]/;

export function toNumber(value: Cell): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  let s = value.trim();
  if (!s) return null;
  let sign = 1;
  if (/^\(.*\)$/.test(s)) {
    sign = -1;
    s = s.slice(1, -1);
  }
  const percent = s.endsWith("%");
  s = s.replace(/[%\s,_]/g, "").replace(CURRENCY, "");
  if (!/^-?\d*\.?\d+([eE][-+]?\d+)?$/.test(s)) return null;
  const n = Number(s) * sign;
  if (!Number.isFinite(n)) return null;
  return percent ? n : n;
}

export function toDate(value: Cell): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const s = String(value).trim();
  if (s.length < 6) return null;
  // Reject pure numbers without date separators or month names
  if (/^\d{1,6}$/.test(s)) return null;
  if (!/[-/.:T]|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(s)) return null;
  const t = Date.parse(s);
  // Sanity check: must be a valid date between 1970 and 2100
  if (!Number.isFinite(t)) return null;
  const yr = new Date(t).getUTCFullYear();
  if (yr < 1970 || yr > 2100) return null;
  return t;
}

function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const a = sorted[base] ?? 0;
  const b = sorted[base + 1] ?? a;
  return a + rest * (b - a);
}

function numericStats(nums: number[]): NumericStats {
  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((a, b) => a + b, 0);
  const mean = sum / nums.length;
  const variance = nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length;
  const stddev = Math.sqrt(variance);
  const p25 = quantile(sorted, 0.25);
  const p75 = quantile(sorted, 0.75);
  const iqr = p75 - p25;
  const outliers = nums.filter((n) => iqr > 0 && (n < p25 - 1.5 * iqr || n > p75 + 1.5 * iqr));
  return {
    count: nums.length,
    sum,
    mean,
    median: quantile(sorted, 0.5),
    min: sorted[0] ?? 0,
    max: sorted[sorted.length - 1] ?? 0,
    stddev,
    p25,
    p75,
    negatives: nums.filter((n) => n < 0).length,
    outliers: outliers.slice(0, 12),
  };
}

function profileColumn(name: string, index: number, values: Cell[]): ColumnProfile {
  const filledValues = values.filter((v) => v !== null && v !== "");
  const filled = filledValues.length;
  const missing = values.length - filled;

  const nums: number[] = [];
  const dates: number[] = [];
  let boolCount = 0;
  let currency: string | undefined;

  for (const v of filledValues) {
    const n = toNumber(v);
    if (n !== null) {
      nums.push(n);
      if (typeof v === "string") {
        const m = v.match(CURRENCY);
        if (m) currency = m[0];
      }
      continue;
    }
    const d = toDate(v);
    if (d !== null) dates.push(d);
    if (typeof v === "boolean" || /^(true|false|yes|no)$/i.test(String(v))) boolCount++;
  }

  const counts = new Map<string, number>();
  for (const v of filledValues) {
    const key = String(v);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const top = [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 30);
  const unique = counts.size;

  let type: ColumnType = "text";
  if (filled > 0) {
    if (nums.length >= filled * 0.7) type = "number";
    else if (dates.length >= filled * 0.7) type = "date";
    else if (boolCount >= filled * 0.9) type = "boolean";
    else if (unique <= Math.max(12, filled * 0.3)) type = "category";
  }

  return {
    name,
    index,
    type,
    filled,
    missing,
    unique,
    values,
    numbers: type === "number" ? nums : undefined,
    dates: type === "date" ? dates : undefined,
    stats: type === "number" && nums.length ? numericStats(nums) : undefined,
    top,
    currency,
  };
}

export function profileTable(table: RawTable, docName: string): TableProfile {
  const columns = table.columns.map((name, i) =>
    profileColumn(name, i, table.rows.map((r) => r[i] ?? null)),
  );
  const cells = table.rows.length * Math.max(1, table.columns.length);
  const filled = columns.reduce((a, c) => a + c.filled, 0);
  const seen = new Set<string>();
  let duplicateRows = 0;
  for (const row of table.rows) {
    const key = row.map((c) => String(c ?? "")).join("\u0001");
    if (seen.has(key)) duplicateRows++;
    else seen.add(key);
  }
  return {
    id: table.id,
    name: table.name,
    docName,
    columns,
    rows: table.rows,
    rowCount: table.rows.length,
    completeness: cells ? filled / cells : 0,
    duplicateRows,
  };
}

const STOPWORDS = new Set(
  `a about above after again against all am an and any are aren't as at be because been before being below between both but by can cannot could couldn't did didn't do does doesn't doing don't down during each few for from further had hadn't has hasn't have haven't having he her here hers herself him himself his how i if in into is isn't it its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own same shan't she should shouldn't so some such than that the their theirs them themselves then there these they this those through to too under until up very was wasn't we were weren't what when where which while who whom why with won't would wouldn't you your yours yourself yourselves will may also shall upon per within one two three page`.split(
    /\s+/,
  ),
);

const POSITIVE =
  `growth increase profit gain strong improved improvement exceeded surplus positive record outperform efficient success successful expansion upside robust favorable`.split(
    " ",
  );
const NEGATIVE =
  `loss decline decrease risk deficit weak negative shortfall delay failure penalty liability downturn adverse breach unfavorable impairment`.split(
    " ",
  );

export function profileText(text: string): TextProfile | null {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length < 40) return null;

  const prose = clean
    .replace(/https?:\/\/[^\s)]+/g, " ")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, " ");
  const wordList = prose.toLowerCase().match(/[a-z][a-z'-]{1,}/g) ?? [];
  const freq = new Map<string, number>();
  for (const w of wordList) {
    if (w.length < 3 || STOPWORDS.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  const keywords = [...freq.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 24);

  const sentences = clean
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.split(" ").length > 5 && s.length < 400);

  const weights = new Map(keywords.map((k, i) => [k.label, keywords.length - i]));
  const scored = sentences.map((s, i) => {
    const words = s.toLowerCase().match(/[a-z][a-z'-]{1,}/g) ?? [];
    let score = words.reduce((a, w) => a + (weights.get(w) ?? 0), 0) / Math.sqrt(words.length || 1);
    if (/\d/.test(s)) score *= 1.15;
    if (i < 3) score *= 1.1;
    return { s, score, i };
  });
  const seenSentences = new Set<string>();
  const highlights = scored
    .sort((a, b) => b.score - a.score)
    .filter((x) => {
      const key = x.s.toLowerCase().replace(/\W+/g, " ").trim();
      if (seenSentences.has(key)) return false;
      seenSentences.add(key);
      return true;
    })
    .slice(0, 6)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s);

  const uniq = (arr: string[]) => Array.from(new Set(arr)).slice(0, 20);
  const entities = {
    amounts: uniq(clean.match(/[$€£¥₹]\s?\d[\d,.]*\s?(?:k|m|bn|billion|million|thousand)?/gi) ?? []),
    percentages: uniq(clean.match(/-?\d+(?:\.\d+)?\s?%/g) ?? []),
    dates: uniq(
      clean.match(
        /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4})\b/gi,
      ) ?? [],
    ),
    emails: uniq(clean.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? []),
    urls: uniq(clean.match(/https?:\/\/[^\s)]+/g) ?? []),
  };

  const positive = POSITIVE.reduce((a, w) => a + (freq.get(w) ?? 0), 0);
  const negative = NEGATIVE.reduce((a, w) => a + (freq.get(w) ?? 0), 0);
  const total = positive + negative;

  return {
    words: wordList.length,
    sentences: sentences.length,
    readingMinutes: Math.max(1, Math.round(wordList.length / 220)),
    keywords,
    highlights,
    entities,
    sentiment: { positive, negative, score: total ? (positive - negative) / total : 0 },
  };
}

export function formatNumber(n: number, currency?: string): string {
  const abs = Math.abs(n);
  const opts: Intl.NumberFormatOptions =
    abs >= 1000 ? { maximumFractionDigits: 0 } : { maximumFractionDigits: 2 };
  const s = new Intl.NumberFormat("en-US", opts).format(n);
  return currency ? `${currency}${s}` : s;
}

function buildInsights(tables: TableProfile[], text: TextProfile | null): Insight[] {
  const out: Insight[] = [];

  for (const t of tables) {
    if (t.completeness < 0.9) {
      out.push({
        kind: "warning",
        title: `${t.name}: ${Math.round((1 - t.completeness) * 100)}% of cells are empty`,
        detail: `Missing values can skew totals and averages. ${t.columns
          .filter((c) => c.missing > 0)
          .slice(0, 3)
          .map((c) => `${c.name} (${c.missing} blank)`)
          .join(", ")}`,
      });
    }
    if (t.duplicateRows > 0) {
      out.push({
        kind: "warning",
        title: `${t.name}: ${t.duplicateRows} duplicate row${t.duplicateRows > 1 ? "s" : ""}`,
        detail: "Identical rows were detected and may double-count in any aggregation.",
      });
    }

    for (const c of t.columns) {
      if (c.type !== "number" || !c.stats) continue;
      const s = c.stats;
      out.push({
        kind: "info",
        title: `${c.name}: total ${formatNumber(s.sum, c.currency)}`,
        detail: `Average ${formatNumber(s.mean, c.currency)}, median ${formatNumber(
          s.median,
          c.currency,
        )}, range ${formatNumber(s.min, c.currency)} to ${formatNumber(s.max, c.currency)} across ${
          s.count
        } values.`,
      });
      if (s.outliers.length) {
        out.push({
          kind: "warning",
          title: `${c.name}: ${s.outliers.length} outlier${s.outliers.length > 1 ? "s" : ""} detected`,
          detail: `Values far outside the interquartile range: ${s.outliers
            .slice(0, 5)
            .map((n) => formatNumber(n, c.currency))
            .join(", ")}.`,
        });
      }
      if (s.negatives > 0) {
        out.push({
          kind: "info",
          title: `${c.name}: ${s.negatives} negative value${s.negatives > 1 ? "s" : ""}`,
          detail: "Negative entries often signal refunds, costs or corrections.",
        });
      }
      if (s.mean !== 0 && s.stddev / Math.abs(s.mean) > 0.75) {
        out.push({
          kind: "info",
          title: `${c.name} is highly variable`,
          detail: `Standard deviation is ${Math.round(
            (s.stddev / Math.abs(s.mean)) * 100,
          )}% of the mean, so averages alone hide the spread.`,
        });
      }
    }

    const cat = t.columns.find((c) => c.type === "category" && c.top.length > 1);
    if (cat) {
      const first = cat.top[0];
      if (first) {
        const share = Math.round((first.count / Math.max(1, cat.filled)) * 100);
        out.push({
          kind: share > 60 ? "warning" : "positive",
          title: `${cat.name} is dominated by "${first.label}"`,
          detail: `${share}% of rows share this value across ${cat.unique} distinct categories.`,
        });
      }
    }
  }

  if (text) {
    if (text.sentiment.score > 0.2)
      out.push({
        kind: "positive",
        title: "Narrative tone reads positive",
        detail: `${text.sentiment.positive} growth-oriented terms versus ${text.sentiment.negative} risk terms.`,
      });
    if (text.sentiment.score < -0.2)
      out.push({
        kind: "warning",
        title: "Narrative tone reads cautious",
        detail: `${text.sentiment.negative} risk terms versus ${text.sentiment.positive} growth terms.`,
      });
    if (text.entities.amounts.length)
      out.push({
        kind: "info",
        title: `${text.entities.amounts.length} monetary figures referenced in the text`,
        detail: text.entities.amounts.slice(0, 6).join(", "),
      });
  }

  return out.slice(0, 24);
}

export function analyze(docs: ParsedDoc[]): Analysis {
  const tables = docs.flatMap((d) => d.tables.map((t) => profileTable(t, d.name)));
  const combinedText = docs.map((d) => d.text).filter(Boolean).join("\n\n");
  const text = profileText(combinedText);
  return {
    docs,
    tables,
    text,
    insights: buildInsights(tables, text),
    totals: {
      files: docs.length,
      rows: tables.reduce((a, t) => a + t.rowCount, 0),
      columns: tables.reduce((a, t) => a + t.columns.length, 0),
      words: text?.words ?? 0,
    },
  };
}
