import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  SlidersHorizontal,
  Table as TableIcon,
  CheckSquare,
  Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatNumber, toNumber } from "@/lib/analyzer/analyze";
import type { TableProfile } from "@/lib/analyzer/types";
import { ExpandablePanel } from "@/components/ui/ExpandablePanel";

const PAGE_SIZES = [25, 50, 100];

const TYPE_LABEL: Record<string, string> = {
  number: "Number",
  date: "Date",
  boolean: "Boolean",
  category: "Category",
  text: "Text",
};

type Density = "compact" | "comfortable" | "spacious";

export function TableExplorer({ table }: { table: TableProfile }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ index: number; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [density, setDensity] = useState<Density>("comfortable");
  const [visible, setVisible] = useState<Set<number>>(new Set(table.columns.map((c) => c.index)));

  const cols = table.columns.filter((c) => visible.has(c.index));

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = q
      ? table.rows.filter((r) => r.some((c) => String(c ?? "").toLowerCase().includes(q)))
      : table.rows;
    if (sort) {
      const { index, dir } = sort;
      out = [...out].sort((a, b) => {
        const av = a[index] ?? null;
        const bv = b[index] ?? null;
        const an = toNumber(av);
        const bn = toNumber(bv);
        if (an !== null && bn !== null) return (an - bn) * dir;
        return String(av ?? "").localeCompare(String(bv ?? "")) * dir;
      });
    }
    return out;
  }, [table.rows, query, sort]);

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages - 1);
  const slice = rows.slice(current * pageSize, current * pageSize + pageSize);

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [
      cols.map((c) => esc(c.name)).join(","),
      ...rows.map((r) => cols.map((c) => esc(r[c.index])).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${table.name.replace(/\W+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const densityClasses: Record<Density, { cell: string; text: string }> = {
    compact: { cell: "px-2.5 py-1", text: "text-[11px]" },
    comfortable: { cell: "px-3 py-2", text: "text-xs" },
    spacious: { cell: "px-4 py-3", text: "text-sm" },
  };

  return (
    <div className="space-y-4">
      <ExpandablePanel
        title={`Data Records Grid · ${table.name}`}
        subtitle={`${table.rowCount.toLocaleString()} total rows · ${table.columns.length} columns · ${Math.round(table.completeness * 100)}% completeness`}
        actionButtons={
          <Button variant="outline" size="sm" onClick={exportCsv} className="gap-1.5 font-semibold">
            <Download className="size-3.5 text-primary" /> Export CSV
          </Button>
        }
      >
        {(isExpanded) => (
          <div className="space-y-4">
            {/* Top Toolbar: Search, Density & Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(0);
                    }}
                    placeholder="Filter records..."
                    className="w-56 pl-8 h-8 text-xs"
                  />
                </div>

                {/* Density Switcher */}
                <div className="flex items-center rounded-lg border border-border bg-surface-strong p-0.5 text-xs">
                  {(["compact", "comfortable", "spacious"] as Density[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => setDensity(d)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold capitalize transition-all ${
                        density === d
                          ? "bg-primary text-primary-foreground shadow-2xs font-bold"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="num text-xs font-medium text-muted-foreground">
                  Page <span className="font-bold text-foreground">{current + 1}</span> of {pages} ({rows.length.toLocaleString()} rows)
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={current === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="h-8 px-2"
                  >
                    <ChevronLeft className="size-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={current >= pages - 1}
                    onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
                    className="h-8 px-2"
                  >
                    <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Column Visibility Filter Chips */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="font-semibold uppercase tracking-wider">Visible Columns ({cols.length}/{table.columns.length})</span>
                <button
                  onClick={() => {
                    if (visible.size === table.columns.length) {
                      setVisible(new Set([table.columns[0]?.index ?? 0]));
                    } else {
                      setVisible(new Set(table.columns.map((c) => c.index)));
                    }
                  }}
                  className="font-bold text-primary hover:underline"
                >
                  {visible.size === table.columns.length ? "Deselect All" : "Select All"}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {table.columns.map((c) => {
                  const on = visible.has(c.index);
                  return (
                    <button
                      key={c.index}
                      onClick={() =>
                        setVisible((prev) => {
                          const next = new Set(prev);
                          if (next.has(c.index)) {
                            if (next.size > 1) next.delete(c.index);
                          } else next.add(c.index);
                          return next;
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                        on
                          ? "border-primary/40 bg-primary/10 text-primary font-bold shadow-2xs"
                          : "border-border bg-surface-strong/60 text-muted-foreground hover:bg-secondary"
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Data Table */}
            <div className={`overflow-auto rounded-xl border border-border bg-surface shadow-2xs ${isExpanded ? "max-h-[70vh]" : "max-h-[520px]"}`}>
              <table className={`w-full border-collapse ${densityClasses[density].text}`}>
                <thead className="sticky top-0 bg-surface-strong/95 backdrop-blur-md z-10 border-b border-border">
                  <tr>
                    {cols.map((c) => {
                      const active = sort?.index === c.index;
                      return (
                        <th key={c.index} className="border-b border-border p-0 text-left">
                          <button
                            onClick={() =>
                              setSort(
                                active && sort.dir === 1
                                  ? { index: c.index, dir: -1 }
                                  : { index: c.index, dir: 1 },
                              )
                            }
                            className={`flex w-full items-center gap-1.5 ${densityClasses[density].cell} font-bold text-foreground hover:bg-secondary transition-colors`}
                          >
                            <span className="truncate">{c.name}</span>
                            {active &&
                              (sort.dir === 1 ? (
                                <ArrowUp className="size-3 text-primary shrink-0" />
                              ) : (
                                <ArrowDown className="size-3 text-primary shrink-0" />
                              ))}
                            <span className="ml-auto rounded bg-secondary px-1 py-0.2 text-[9px] font-mono text-muted-foreground uppercase">
                              {TYPE_LABEL[c.type]}
                            </span>
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {slice.map((row, i) => (
                    <tr key={i} className="even:bg-surface-strong/30 hover:bg-primary/5 transition-colors">
                      {cols.map((c) => (
                        <td
                          key={c.index}
                          className={`max-w-[22rem] truncate ${densityClasses[density].cell} ${
                            c.type === "number" ? "num text-right font-medium text-foreground" : "text-foreground"
                          }`}
                        >
                          {row[c.index] === null || row[c.index] === undefined
                            ? "—"
                            : String(row[c.index])}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {!slice.length && (
                    <tr>
                      <td
                        colSpan={cols.length}
                        className="px-3 py-12 text-center text-xs text-muted-foreground"
                      >
                        No rows match this search filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </ExpandablePanel>
    </div>
  );
}