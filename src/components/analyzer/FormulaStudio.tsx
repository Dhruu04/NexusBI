import { useState, useMemo } from "react";
import {
  Code2,
  Copy,
  Check,
  FileSpreadsheet,
  Database,
  Terminal,
  Sparkles,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import type { TableProfile } from "@/lib/analyzer/types";
import { generateDynamicFormulas } from "@/lib/analyzer/enterpriseAnalytics";

let persistentFormulaCategory: "All" | "Excel & Sheets" | "SQL Query" | "Python Pandas" = "All";

export function FormulaStudio({ table }: { table: TableProfile }) {
  const [selectedCategory, setSelectedCategoryState] = useState<"All" | "Excel & Sheets" | "SQL Query" | "Python Pandas">(() => persistentFormulaCategory);

  const setSelectedCategory = (cat: "All" | "Excel & Sheets" | "SQL Query" | "Python Pandas") => {
    persistentFormulaCategory = cat;
    setSelectedCategoryState(cat);
  };
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const formulas = useMemo(() => generateDynamicFormulas(table), [table]);

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return formulas;
    return formulas.filter((f) => f.category === selectedCategory);
  }, [formulas, selectedCategory]);

  const handleCopy = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIdx(idx);
    toast.success("Formula copied to clipboard");
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="panel p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Code2 className="size-5" />
            </span>
            <h1 className="text-xl font-bold text-foreground">Dynamic Formula & Code Generator</h1>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Production-ready Excel/Google Sheets, SQL queries, and Python Pandas transformations tailored dynamically to table: <span className="font-semibold text-foreground">{table.name}</span>.
          </p>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface-strong p-1.5 shadow-2xs">
          {[
            { id: "All" as const, label: "All Formats", icon: Sparkles },
            { id: "Excel & Sheets" as const, label: "Excel & Sheets", icon: FileSpreadsheet },
            { id: "SQL Query" as const, label: "SQL Query", icon: Database },
            { id: "Python Pandas" as const, label: "Python Pandas", icon: Terminal },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setSelectedCategory(id)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                selectedCategory === id
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Formulas Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((item, idx) => {
          const isCopied = copiedIdx === idx;
          const CategoryIcon =
            item.category === "Excel & Sheets"
              ? FileSpreadsheet
              : item.category === "SQL Query"
                ? Database
                : Terminal;

          return (
            <div
              key={idx}
              className="panel flex flex-col justify-between p-5 space-y-3.5 border-border hover:border-primary/40 transition-all shadow-2xs"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <CategoryIcon className="size-3.5" />
                    </span>
                    <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                  </div>
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                    {item.category}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.explanation}
                </p>
              </div>

              {/* Code Snippet Box */}
              <div className="relative rounded-xl border border-border bg-black/90 p-3.5 text-emerald-400 font-mono text-xs overflow-x-auto">
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2 text-[11px] text-white/50">
                  <span>Syntax</span>
                  <button
                    onClick={() => handleCopy(item.formula, idx)}
                    className="flex items-center gap-1 text-white/80 hover:text-white transition-colors"
                  >
                    {isCopied ? <Check className="size-3 text-success" /> : <Copy className="size-3" />}
                    <span>{isCopied ? "Copied!" : "Copy"}</span>
                  </button>
                </div>
                <pre className="whitespace-pre-wrap break-words">{item.formula}</pre>
              </div>

              <div className="flex items-center justify-between text-[11px] text-muted-foreground border-t border-border/50 pt-2">
                <span className="flex items-center gap-1">
                  <Info className="size-3 text-primary" />
                  Expected output:
                </span>
                <span className="font-semibold text-foreground">{item.sampleResult}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
