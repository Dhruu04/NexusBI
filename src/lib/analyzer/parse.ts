import type { Cell, ParsedDoc, RawTable } from "./types";

const uid = () => Math.random().toString(36).slice(2, 10);

function coerce(value: unknown): Cell {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const s = String(value).trim();
  return s === "" ? null : s;
}

export function matrixToTable(matrix: unknown[][], name: string): RawTable | null {
  const grid = matrix.map((r) => (Array.isArray(r) ? r.map(coerce) : [coerce(r)]));
  const nonEmpty = grid.filter((r) => r.some((c) => c !== null));
  if (nonEmpty.length < 2) return null;

  // Pick the first row that looks like a header (mostly text, mostly filled).
  let headerIdx = 0;
  for (let i = 0; i < Math.min(nonEmpty.length, 8); i++) {
    const row = nonEmpty[i];
    if (!row) continue;
    const filled = row.filter((c) => c !== null).length;
    const textual = row.filter((c) => typeof c === "string").length;
    if (filled >= Math.max(2, row.length * 0.5) && textual >= filled * 0.6) {
      headerIdx = i;
      break;
    }
  }

  const width = Math.max(...nonEmpty.map((r) => r.length));
  const seen = new Map<string, number>();
  const columns = Array.from({ length: width }, (_, i) => {
    const raw = nonEmpty[headerIdx]?.[i];
    let label = raw === null || raw === undefined ? `Column ${i + 1}` : String(raw);
    label = label.replace(/\s+/g, " ").trim() || `Column ${i + 1}`;
    const n = seen.get(label) ?? 0;
    seen.set(label, n + 1);
    return n ? `${label} (${n + 1})` : label;
  });

  const rows = nonEmpty
    .slice(headerIdx + 1)
    .map((r) => Array.from({ length: width }, (_, i) => r[i] ?? null))
    .filter((r) => r.some((c) => c !== null));

  if (!rows.length) return null;
  return { id: uid(), name, columns, rows };
}

async function parseSpreadsheet(file: File): Promise<RawTable[]> {
  const XLSX = await import("xlsx");
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { cellDates: true });
  const tables: RawTable[] = [];
  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName];
    if (!sheet) continue;
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      blankrows: false,
      defval: null,
    });
    const table = matrixToTable(matrix, sheetName);
    if (table) tables.push(table);
  }
  return tables;
}

async function parseDelimited(file: File): Promise<RawTable[]> {
  const Papa = (await import("papaparse")).default;
  const text = await file.text();
  const result = Papa.parse<string[]>(text, { skipEmptyLines: true });
  const table = matrixToTable(result.data as unknown[][], file.name);
  return table ? [table] : [];
}

async function parseDocx(file: File): Promise<{ text: string; tables: RawTable[] }> {
  const mammoth = await import("mammoth/mammoth.browser.js");
  const buf = await file.arrayBuffer();
  const html = (await mammoth.convertToHtml({ arrayBuffer: buf })).value as string;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const tables: RawTable[] = [];
  doc.querySelectorAll("table").forEach((el, i) => {
    const matrix = Array.from(el.querySelectorAll("tr")).map((tr) =>
      Array.from(tr.querySelectorAll("th,td")).map((td) => td.textContent ?? ""),
    );
    const t = matrixToTable(matrix, `Table ${i + 1}`);
    if (t) tables.push(t);
    el.remove();
  });
  const text = (doc.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
  return { text, tables };
}

async function parsePdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const buf = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let lastY: number | null = null;
    let line = "";
    const lines: string[] = [];
    for (const item of content.items as { str: string; transform: number[] }[]) {
      const y = Math.round(item.transform[5] ?? 0);
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        lines.push(line.trim());
        line = "";
      }
      line += item.str + " ";
      lastY = y;
    }
    if (line.trim()) lines.push(line.trim());
    pages.push(lines.filter(Boolean).join("\n"));
  }
  return pages.join("\n\n");
}

export function tablesFromText(text: string, label: string): RawTable[] {
  const lines = text.split("\n").map((l) => l.trimEnd());
  const blocks: string[][] = [];
  let current: string[] = [];
  const isRowLike = (l: string) => {
    const parts = l.split(/\s{2,}|\t|\s\|\s/).filter(Boolean);
    return parts.length >= 3 && l.trim().length > 0;
  };
  for (const line of lines) {
    if (isRowLike(line)) current.push(line);
    else {
      if (current.length >= 3) blocks.push(current);
      current = [];
    }
  }
  if (current.length >= 3) blocks.push(current);

  return blocks
    .slice(0, 6)
    .map((block, i) => {
      const matrix = block.map((l) => l.split(/\s{2,}|\t|\s\|\s/).map((c) => c.trim()));
      return matrixToTable(matrix, `${label} — detected table ${i + 1}`);
    })
    .filter(Boolean) as RawTable[];
}

export async function parseFile(file: File): Promise<ParsedDoc> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const base: ParsedDoc = {
    id: uid(),
    name: file.name,
    size: file.size,
    kind: "text",
    tables: [],
    text: "",
    meta: {},
  };

  if (["xlsx", "xls", "xlsm", "xlsb", "ods"].includes(ext)) {
    return { ...base, kind: "spreadsheet", tables: await parseSpreadsheet(file) };
  }
  if (["csv", "tsv"].includes(ext)) {
    return { ...base, kind: "data", tables: await parseDelimited(file) };
  }
  if (ext === "docx") {
    const { text, tables } = await parseDocx(file);
    return { ...base, kind: "document", text, tables };
  }
  if (ext === "pdf") {
    const text = await parsePdf(file);
    return { ...base, kind: "pdf", text, tables: tablesFromText(text, file.name) };
  }
  if (ext === "json") {
    const raw = JSON.parse(await file.text());
    const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : null;
    if (arr && arr.length && typeof arr[0] === "object") {
      const cols: string[] = Array.from(
        new Set(arr.flatMap((o: object) => Object.keys(o ?? {}))),
      );
      const matrix = [cols, ...arr.map((o: Record<string, unknown>) => cols.map((c) => o?.[c] ?? null))];
      const table = matrixToTable(matrix, file.name);
      return { ...base, kind: "data", tables: table ? [table] : [], text: "" };
    }
    return { ...base, kind: "data", text: JSON.stringify(raw, null, 2) };
  }
  if (ext === "doc") {
    throw new Error("Legacy .doc files are not supported — save as .docx and retry.");
  }

  const text = await file.text();
  return { ...base, kind: "text", text, tables: tablesFromText(text, file.name) };
}
