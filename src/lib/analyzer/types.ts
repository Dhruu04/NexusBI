export type Cell = string | number | boolean | null;

export interface RawTable {
  id: string;
  name: string;
  columns: string[];
  rows: Cell[][];
}

export interface ParsedDoc {
  id: string;
  name: string;
  size: number;
  kind: "spreadsheet" | "document" | "pdf" | "text" | "data";
  tables: RawTable[];
  text: string;
  meta: Record<string, string | number>;
}

export type ColumnType = "number" | "date" | "boolean" | "category" | "text";

export interface NumericStats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  stddev: number;
  p25: number;
  p75: number;
  negatives: number;
  outliers: number[];
}

export interface ColumnProfile {
  name: string;
  index: number;
  type: ColumnType;
  filled: number;
  missing: number;
  unique: number;
  values: Cell[];
  numbers?: number[] | undefined;
  dates?: number[] | undefined;
  stats?: NumericStats | undefined;
  top: { label: string; count: number }[];
  currency?: string | undefined;
}

export interface TableProfile {
  id: string;
  name: string;
  docName: string;
  columns: ColumnProfile[];
  rowCount: number;
  rows: Cell[][];
  completeness: number;
  duplicateRows: number;
}

export interface TextProfile {
  words: number;
  sentences: number;
  readingMinutes: number;
  keywords: { label: string; count: number }[];
  highlights: string[];
  entities: {
    amounts: string[];
    percentages: string[];
    dates: string[];
    emails: string[];
    urls: string[];
  };
  sentiment: { positive: number; negative: number; score: number };
}

export interface Insight {
  kind: "info" | "positive" | "warning";
  title: string;
  detail: string;
}

export interface Analysis {
  docs: ParsedDoc[];
  tables: TableProfile[];
  text: TextProfile | null;
  insights: Insight[];
  totals: { files: number; rows: number; columns: number; words: number };
}
