import type { TableProfile, Cell } from "./types";
import { toNumber } from "./analyze";

export interface SqlQueryResult {
  columns: string[];
  rows: Cell[][];
  executionMs: number;
  rowCount: number;
  error?: string;
}

// In-Memory SQL Execution Engine for TableProfile datasets
export function executeClientSql(
  query: string,
  tables: TableProfile[],
): SqlQueryResult {
  const start = performance.now();
  const rawQ = query.trim().replace(/;+$/, "");
  if (!rawQ) {
    return { columns: [], rows: [], executionMs: 0, rowCount: 0, error: "Empty query string." };
  }

  try {
    // Basic SQL tokenizer and clause extractor
    const selectMatch = rawQ.match(/SELECT\s+(.+?)\s+FROM\s+([a-zA-Z0-9_]+)(?:\s+(?:AS\s+)?([a-zA-Z0-9_]+))?(?:\s+LEFT\s+JOIN\s+([a-zA-Z0-9_]+)(?:\s+(?:AS\s+)?([a-zA-Z0-9_]+))?\s+ON\s+(.+?))?(?:\s+WHERE\s+(.+?))?(?:\s+GROUP\s+BY\s+(.+?))?(?:\s+HAVING\s+(.+?))?(?:\s+ORDER\s+BY\s+(.+?))?(?:\s+LIMIT\s+(\d+))?$/i);

    // Fallback: simple table matching if complex regex misses
    const tableNameMatch = rawQ.match(/FROM\s+([a-zA-Z0-9_]+)/i);
    const targetTableName = tableNameMatch ? tableNameMatch[1]!.toLowerCase() : "";

    // Find table matching sanitized name
    const findTable = (name: string) => {
      const clean = name.toLowerCase().replace(/[^a-z0-9]/g, "");
      return tables.find((t) => {
        const tClean = t.name.toLowerCase().replace(/[^a-z0-9]/g, "");
        return tClean === clean || tClean.includes(clean) || clean.includes(tClean);
      }) || tables[0];
    };

    const mainTable = findTable(targetTableName);
    if (!mainTable) {
      throw new Error(`Table "${targetTableName}" not found in loaded datasets.`);
    }

    // Build unified schema and rows
    const colNames = mainTable.columns.map((c) => c.name);
    let workingRows: Record<string, Cell>[] = mainTable.rows.map((r, rIdx) => {
      const obj: Record<string, Cell> = { __row_id__: rIdx + 1 };
      colNames.forEach((cn, ci) => {
        obj[cn] = r[ci] ?? null;
        obj[cn.toLowerCase()] = r[ci] ?? null;
        obj[cn.toLowerCase().replace(/[^a-z0-9]/g, "_")] = r[ci] ?? null;
      });
      return obj;
    });

    // Check for JOIN
    const joinMatch = rawQ.match(/JOIN\s+([a-zA-Z0-9_]+)\s+ON\s+([a-zA-Z0-9_\.]+)\s*=\s*([a-zA-Z0-9_\.]+)/i);
    if (joinMatch) {
      const joinTableName = joinMatch[1]!;
      const joinTable = findTable(joinTableName);
      if (joinTable) {
        const leftKey = joinMatch[2]!.split(".").pop()!.toLowerCase().replace(/[^a-z0-9]/g, "_");
        const rightKey = joinMatch[3]!.split(".").pop()!.toLowerCase().replace(/[^a-z0-9]/g, "_");

        const joinedRows: Record<string, Cell>[] = [];
        const rightCols = joinTable.columns.map((c) => c.name);

        workingRows.forEach((lRow) => {
          const lVal = String(lRow[leftKey] ?? "").toLowerCase().trim();
          const matchR = joinTable.rows.find((r) => {
            const rVal = String(r[joinTable.columns.findIndex((c) => c.name.toLowerCase().replace(/[^a-z0-9]/g, "_") === rightKey)] ?? "").toLowerCase().trim();
            return rVal === lVal;
          });

          const merged = { ...lRow };
          if (matchR) {
            rightCols.forEach((rc, rci) => {
              const k = `${joinTable.name}_${rc}`;
              merged[k] = matchR[rci] ?? null;
              merged[rc.toLowerCase()] = matchR[rci] ?? null;
            });
          }
          joinedRows.push(merged);
        });
        workingRows = joinedRows;
      }
    }

    // Process WHERE clause
    const whereMatch = rawQ.match(/\s+WHERE\s+(.+?)(?:\s+GROUP|\s+ORDER|\s+LIMIT|$)/i);
    if (whereMatch) {
      const whereCond = whereMatch[1]!.trim();
      workingRows = workingRows.filter((row) => {
        try {
          // Simple condition evaluator
          return evaluateWhere(whereCond, row);
        } catch {
          return true;
        }
      });
    }

    // Process GROUP BY and Aggregations
    const selectClause = (rawQ.match(/SELECT\s+(.+?)\s+FROM/i)?.[1] ?? "*").trim();
    const groupByMatch = rawQ.match(/\s+GROUP\s+BY\s+(.+?)(?:\s+HAVING|\s+ORDER|\s+LIMIT|$)/i);

    let resultCols: string[] = [];
    let resultRows: Cell[][] = [];

    if (groupByMatch || hasAggregates(selectClause)) {
      const groupFields = groupByMatch
        ? groupByMatch[1]!.split(",").map((s) => s.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""))
        : [];

      // Group rows
      const groups = new Map<string, Record<string, Cell>[]>();
      workingRows.forEach((row) => {
        const key = groupFields.map((f) => String(row[f] ?? "NULL")).join(" |-| ");
        const list = groups.get(key) || [];
        list.push(row);
        groups.set(key, list);
      });

      // Parse SELECT items
      const selectItems = parseSelectItems(selectClause);
      resultCols = selectItems.map((item) => item.alias || item.raw);

      for (const [_, rowsInGroup] of groups) {
        const outRow: Cell[] = [];
        selectItems.forEach((item) => {
          outRow.push(computeSelectItem(item, rowsInGroup));
        });
        resultRows.push(outRow);
      }

      // Process HAVING clause
      const havingMatch = rawQ.match(/\s+HAVING\s+(.+?)(?:\s+ORDER|\s+LIMIT|$)/i);
      if (havingMatch) {
        const havingCond = havingMatch[1]!.trim();
        resultRows = resultRows.filter((r) => {
          const rowObj: Record<string, Cell> = {};
          resultCols.forEach((c, ci) => {
            rowObj[c.toLowerCase()] = r[ci] ?? null;
          });
          return evaluateWhere(havingCond, rowObj);
        });
      }
    } else {
      // Non-grouped SELECT
      if (selectClause === "*") {
        resultCols = mainTable.columns.map((c) => c.name);
        resultRows = workingRows.map((r) => resultCols.map((c) => r[c] ?? null));
      } else {
        const selectItems = parseSelectItems(selectClause);
        resultCols = selectItems.map((item) => item.alias || item.raw);
        resultRows = workingRows.map((r) => {
          return selectItems.map((item) => {
            const key = item.raw.toLowerCase().replace(/[^a-z0-9_]/g, "");
            return r[key] ?? r[item.raw] ?? null;
          });
        });
      }
    }

    // Process ORDER BY
    const orderMatch = rawQ.match(/\s+ORDER\s+BY\s+(.+?)(?:\s+LIMIT|$)/i);
    if (orderMatch) {
      const orderParts = orderMatch[1]!.trim().split(",");
      const firstOrder = orderParts[0]!.trim();
      const isDesc = /desc$/i.test(firstOrder);
      const orderColName = firstOrder.replace(/\s+(asc|desc)$/i, "").trim().toLowerCase();

      const colIdx = resultCols.findIndex(
        (c) => c.toLowerCase() === orderColName || c.toLowerCase().replace(/[^a-z0-9_]/g, "") === orderColName
      );

      if (colIdx >= 0) {
        resultRows.sort((a, b) => {
          const va = a[colIdx];
          const vb = b[colIdx];
          const na = toNumber(va);
          const nb = toNumber(vb);

          if (na !== null && nb !== null) {
            return isDesc ? nb - na : na - nb;
          }
          const sa = String(va ?? "");
          const sb = String(vb ?? "");
          return isDesc ? sb.localeCompare(sa) : sa.localeCompare(sb);
        });
      }
    }

    // Process LIMIT
    const limitMatch = rawQ.match(/\s+LIMIT\s+(\d+)/i);
    if (limitMatch) {
      const lim = parseInt(limitMatch[1]!, 10);
      if (!isNaN(lim) && lim > 0) {
        resultRows = resultRows.slice(0, lim);
      }
    }

    const duration = Math.round((performance.now() - start) * 100) / 100;
    return {
      columns: resultCols,
      rows: resultRows,
      executionMs: duration,
      rowCount: resultRows.length,
    };
  } catch (err) {
    const duration = Math.round((performance.now() - start) * 100) / 100;
    return {
      columns: [],
      rows: [],
      executionMs: duration,
      rowCount: 0,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

// ---------------- Helper Functions ----------------

function hasAggregates(select: string): boolean {
  return /\b(SUM|AVG|COUNT|MIN|MAX|COUNT_DISTINCT)\b/i.test(select);
}

interface SelectItem {
  raw: string;
  aggFunc?: "SUM" | "AVG" | "COUNT" | "MIN" | "MAX";
  targetCol?: string;
  alias?: string;
}

function parseSelectItems(selectClause: string): SelectItem[] {
  const items: SelectItem[] = [];
  const parts = splitCommasSafe(selectClause);

  for (const part of parts) {
    const p = part.trim();
    const asMatch = p.match(/^(.+?)\s+AS\s+([a-zA-Z0-9_]+)$/i);
    const expr = asMatch ? asMatch[1]!.trim() : p;
    const alias = asMatch ? asMatch[2]!.trim() : undefined;

    const aggMatch = expr.match(/^(SUM|AVG|COUNT|MIN|MAX)\s*\(\s*(.+?)\s*\)$/i);
    if (aggMatch) {
      items.push({
        raw: expr,
        aggFunc: aggMatch[1]!.toUpperCase() as any,
        targetCol: aggMatch[2]!.trim(),
        alias: alias || expr,
      });
    } else {
      items.push({
        raw: expr,
        alias: alias || expr,
      });
    }
  }
  return items;
}

function splitCommasSafe(str: string): string[] {
  const res: string[] = [];
  let current = "";
  let depth = 0;

  for (let i = 0; i < str.length; i++) {
    const char = str[i]!;
    if (char === "(") depth++;
    else if (char === ")") depth--;
    else if (char === "," && depth === 0) {
      res.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  if (current.trim()) res.push(current);
  return res;
}

function computeSelectItem(item: SelectItem, rows: Record<string, Cell>[]): Cell {
  if (!rows.length) return null;

  if (item.aggFunc) {
    if (item.aggFunc === "COUNT") {
      if (item.targetCol === "*") return rows.length;
      const colKey = item.targetCol!.toLowerCase().replace(/[^a-z0-9_]/g, "");
      return rows.filter((r) => r[colKey] !== null && r[colKey] !== undefined).length;
    }

    const colKey = item.targetCol!.toLowerCase().replace(/[^a-z0-9_]/g, "");
    const nums = rows
      .map((r) => toNumber(r[colKey] ?? r[item.targetCol!]))
      .filter((n): n is number => n !== null);

    if (!nums.length) return 0;

    switch (item.aggFunc) {
      case "SUM":
        return Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100;
      case "AVG":
        return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
      case "MIN":
        return Math.min(...nums);
      case "MAX":
        return Math.max(...nums);
    }
  }

  // Non-aggregate item: take value from first row in group
  const key = item.raw.toLowerCase().replace(/[^a-z0-9_]/g, "");
  return rows[0]![key] ?? rows[0]![item.raw] ?? null;
}

function evaluateWhere(cond: string, row: Record<string, Cell>): boolean {
  // Support AND / OR
  if (/\s+AND\s+/i.test(cond)) {
    const parts = cond.split(/\s+AND\s+/i);
    return parts.every((p) => evaluateWhere(p.trim(), row));
  }
  if (/\s+OR\s+/i.test(cond)) {
    const parts = cond.split(/\s+OR\s+/i);
    return parts.some((p) => evaluateWhere(p.trim(), row));
  }

  // Operator parsing: >=, <=, !=, <>, =, >, <, LIKE, ILIKE, IS NOT NULL, IS NULL
  if (/IS\s+NOT\s+NULL/i.test(cond)) {
    const col = cond.replace(/IS\s+NOT\s+NULL/i, "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    return row[col] !== null && row[col] !== undefined && row[col] !== "";
  }
  if (/IS\s+NULL/i.test(cond)) {
    const col = cond.replace(/IS\s+NULL/i, "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    return row[col] === null || row[col] === undefined || row[col] === "";
  }

  const opMatch = cond.match(/^(.+?)\s*(=|!=|<>|>=|<=|>|<|LIKE)\s*(.+)$/i);
  if (!opMatch) return true;

  const rawCol = opMatch[1]!.trim();
  const op = opMatch[2]!.toUpperCase();
  const rawTarget = opMatch[3]!.trim().replace(/^['"]|['"]$/g, "");

  const colKey = rawCol.toLowerCase().replace(/[^a-z0-9_]/g, "");
  const val = row[colKey] ?? row[rawCol];

  const numVal = toNumber(val);
  const numTarget = toNumber(rawTarget);

  if (numVal !== null && numTarget !== null) {
    switch (op) {
      case "=": return numVal === numTarget;
      case "!=":
      case "<>": return numVal !== numTarget;
      case ">": return numVal > numTarget;
      case ">=": return numVal >= numTarget;
      case "<": return numVal < numTarget;
      case "<=": return numVal <= numTarget;
    }
  }

  const sVal = String(val ?? "").toLowerCase();
  const sTarget = rawTarget.toLowerCase();

  switch (op) {
    case "=": return sVal === sTarget;
    case "!=":
    case "<>": return sVal !== sTarget;
    case "LIKE": {
      const regex = new RegExp(`^${sTarget.replace(/%/g, ".*")}$`, "i");
      return regex.test(sVal);
    }
    default: return sVal.includes(sTarget);
  }
}
