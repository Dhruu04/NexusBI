import { useRef, useState } from "react";
import {
  FileUp,
  Loader2,
  X,
  FileSpreadsheet,
  FileText,
  FileType2,
  Braces,
  Sparkles,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Plus,
  Trash2,
} from "lucide-react";
import type { ParsedDoc } from "@/lib/analyzer/types";
import {
  generateCrmSample,
  generateSupplyChainSample,
  generateFinancialDocSample,
  generateFintechLendingSample,
  generateHealthcareSample,
} from "@/lib/analyzer/samples";

const ICONS: Record<ParsedDoc["kind"], typeof FileText> = {
  spreadsheet: FileSpreadsheet,
  document: FileType2,
  pdf: FileText,
  data: Braces,
  text: FileText,
};

export function Dropzone({
  docs,
  busy,
  onFiles,
  onAddDoc,
  onRemove,
  onClear,
}: {
  docs: ParsedDoc[];
  busy: boolean;
  onFiles: (files: FileList | File[]) => void;
  onAddDoc: (doc: ParsedDoc) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  const [over, setOver] = useState(false);
  const [isExpanded, setIsExpanded] = useState(docs.length === 0);
  const [showSamplesMenu, setShowSamplesMenu] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const sampleDatasets = [
    { label: "Enterprise SaaS (Multi-Table)", count: "360 Rows · 2 Tables", fn: () => generateCrmSample() },
    { label: "FinTech Lending & Risk", count: "280 Rows", fn: () => generateFintechLendingSample() },
    { label: "Healthcare Clinical", count: "260 Rows", fn: () => generateHealthcareSample() },
    { label: "Global Supply Chain", count: "260 Rows", fn: () => generateSupplyChainSample() },
    { label: "Executive Board P&L + Memo", count: "Doc + Tables", fn: () => generateFinancialDocSample() },
  ];

  return (
    <div className="panel p-4 space-y-3">
      {/* Compact Top Bar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary shadow-2xs">
            <FileUp className="size-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-bold text-foreground">Data Sources & Documents</h2>
              <span className="rounded-full bg-secondary px-2 py-0.2 text-[10px] font-bold text-muted-foreground">
                {docs.length} active
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Preset Samples Dropdown Button */}
          <div className="relative">
            <button
              onClick={() => setShowSamplesMenu(!showSamplesMenu)}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-foreground transition-all hover:bg-secondary shadow-2xs"
            >
              <Sparkles className="size-3 text-primary" />
              <span>Sample Datasets</span>
              <ChevronDown className="size-3 text-muted-foreground" />
            </button>

            {showSamplesMenu && (
              <div className="absolute right-0 mt-1.5 z-50 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-lift animate-in fade-in zoom-in-95 duration-100">
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Load Pre-Built Sample
                </p>
                {sampleDatasets.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => {
                      onAddDoc(s.fn());
                      setShowSamplesMenu(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors text-left"
                  >
                    <span>{s.label}</span>
                    <span className="text-[10px] font-mono text-muted-foreground">{s.count}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => input.current?.click()}
            className="flex items-center gap-1.5 rounded-lg bg-primary/10 border border-primary/20 text-primary px-3 py-1.5 text-xs font-bold transition-all hover:bg-primary hover:text-primary-foreground shadow-2xs"
          >
            <Plus className="size-3.5" />
            <span>Upload File</span>
          </button>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="rounded-lg border border-border bg-surface p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            title={isExpanded ? "Collapse drag zone" : "Expand drag zone"}
          >
            {isExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
          </button>

          {docs.length > 1 && (
            <button
              onClick={onClear}
              className="rounded-lg border border-border bg-surface p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
              title="Clear all datasets"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Drop Zone */}
      {isExpanded && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
          }}
          onClick={() => input.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && input.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center transition-all ${
            over
              ? "border-primary bg-primary/5"
              : "border-border/80 bg-surface-strong/40 hover:border-primary/40 hover:bg-surface-strong/70"
          }`}
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-2xs mb-2">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />}
          </span>
          <p className="text-xs font-bold text-foreground">
            {busy ? "Parsing document structure & statistics…" : "Drop spreadsheet or document here (or click to browse)"}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Excel (.xlsx, .csv), Word (.docx), PDF, JSON. 100% processed offline in your browser.
          </p>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={input}
        type="file"
        multiple
        className="hidden"
        accept=".xlsx,.xls,.xlsm,.xlsb,.ods,.csv,.tsv,.docx,.pdf,.json,.txt,.md,.log"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Clean Document Badges Strip */}
      {docs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {docs.map((doc) => {
            const Icon = ICONS[doc.kind] ?? FileText;
            const rowCount = doc.tables?.reduce((sum, t) => sum + (t.rows?.length ?? 0), 0) ?? 0;

            return (
              <div
                key={doc.id}
                className="flex items-center gap-2 rounded-lg border border-border/80 bg-surface px-2.5 py-1 text-xs transition-colors shadow-2xs hover:border-primary/30"
              >
                <Icon className="size-3.5 text-primary" />
                <span className="truncate max-w-[180px] font-semibold text-foreground">{doc.name}</span>
                {rowCount > 0 && (
                  <span className="rounded-md bg-secondary px-1.5 py-0.2 text-[10px] font-mono text-muted-foreground">
                    {rowCount}
                  </span>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(doc.id);
                  }}
                  className="rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                  title="Remove file"
                >
                  <X className="size-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
