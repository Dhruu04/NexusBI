import { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  Bot,
  Send,
  Loader2,
  FileText,
  TrendingUp,
  Key,
  Copy,
  Check,
  Download,
  RotateCcw,
  Zap,
  CheckCircle2,
  HelpCircle,
  BarChart3,
  Lightbulb,
} from "lucide-react";
import { toast } from "sonner";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { MarkdownRenderer } from "@/components/ui/MarkdownRenderer";
import type { Analysis, TableProfile } from "@/lib/analyzer/types";
import {
  generateExecutiveBriefing,
  generateMarketIntelligence,
  askDataAssistant,
  getGroqApiKey,
  setGroqApiKey,
  getSelectedModel,
  setSelectedModel,
  SUPPORTED_MODELS,
  type GroqMessage,
} from "@/lib/ai/groq";

interface ChatEntry {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

const QUICK_QUESTIONS = [
  "What are our top 3 growth opportunities and main risk factors?",
  "Analyze our customer cohort retention and recommend improvements.",
  "Which customer segments generate the highest ROI and which are at risk?",
  "What Excel formulas or SQL queries should I run on this table?",
  "Provide a breakdown of product category performance and margins.",
];

export function AiStudio({
  analysis,
  activeTable,
}: {
  analysis: Analysis;
  activeTable: TableProfile | null;
}) {
  const [activeMode, setActiveMode] = useState<"chat" | "briefing" | "market">("chat");
  const [apiKey, setApiKey] = useState(getGroqApiKey());
  const [currentModel, setCurrentModel] = useState(getSelectedModel());
  const [showKeyModal, setShowKeyModal] = useState(false);

  // Chat State
  const [chatHistory, setChatHistory] = useState<ChatEntry[]>([
    {
      role: "assistant",
      content:
        "Hello! I am your Nexus AI Business & Data Intelligence Advisor. I have analyzed your active documents and tables. Ask me any question, request forecasting formulas, cohort explanations, or market insights!",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [inputQuery, setInputQuery] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Reports State
  const [executiveReport, setExecutiveReport] = useState<string | null>(null);
  const [isBriefingLoading, setIsBriefingLoading] = useState(false);

  const [marketReport, setMarketReport] = useState<string | null>(null);
  const [isMarketLoading, setIsMarketLoading] = useState(false);

  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isChatLoading]);

  const handleSaveApiKey = (newKey: string) => {
    setGroqApiKey(newKey);
    setApiKey(newKey);
    setShowKeyModal(false);
    toast.success("Groq API key updated successfully");
  };

  const handleSendMessage = async (queryToSend?: string) => {
    const text = (queryToSend ?? inputQuery).trim();
    if (!text || isChatLoading) return;

    const userEntry: ChatEntry = {
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setChatHistory((prev) => [...prev, userEntry]);
    if (!queryToSend) setInputQuery("");
    setIsChatLoading(true);

    try {
      const groqHistory: GroqMessage[] = chatHistory.map((c) => ({
        role: c.role,
        content: c.content,
      }));

      const reply = await askDataAssistant(text, analysis, groqHistory, activeTable);
      setChatHistory((prev) => [
        ...prev,
        {
          role: "assistant",
          content: reply,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch (err) {
      toast.error("Failed to generate AI response", {
        description: err instanceof Error ? err.message : "Network error.",
      });
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleGenerateBriefing = async () => {
    setIsBriefingLoading(true);
    try {
      const report = await generateExecutiveBriefing(analysis, activeTable);
      setExecutiveReport(report);
      toast.success("Executive C-Suite Briefing generated");
    } catch (err) {
      toast.error("Briefing generation failed", {
        description: err instanceof Error ? err.message : "Error contacting Groq.",
      });
    } finally {
      setIsBriefingLoading(false);
    }
  };

  const handleGenerateMarket = async () => {
    setIsMarketLoading(true);
    try {
      const report = await generateMarketIntelligence(analysis, activeTable);
      setMarketReport(report);
      toast.success("Market Intelligence Report generated");
    } catch (err) {
      toast.error("Market analysis failed", {
        description: err instanceof Error ? err.message : "Error contacting Groq.",
      });
    } finally {
      setIsMarketLoading(false);
    }
  };

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const downloadMarkdown = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${filename}`);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with AI Engine Status & Settings */}
      <div className="panel p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Zap className="size-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">
                  Nexus AI Business & Market Intelligence Studio
                </h2>
                <span className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
                  <CheckCircle2 className="size-3" /> Enterprise AI Engine Active
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Ultra-low latency AI analytics, market SWOT synthesis, predictive briefings & natural language data queries.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-48 sm:w-56">
              <CustomSelect
                value={currentModel}
                onChange={(m) => {
                  setCurrentModel(m);
                  setSelectedModel(m);
                  toast.success(`Active model switched to ${m}`);
                }}
                options={SUPPORTED_MODELS.map((m) => ({ value: m.id, label: m.label }))}
              />
            </div>

            <button
              onClick={() => setShowKeyModal(true)}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary shadow-2xs"
            >
              <Key className="size-3.5 text-muted-foreground" />
              API Key Config
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
          {[
            { id: "chat" as const, label: "AI Data Assistant & Q&A", icon: Bot },
            { id: "briefing" as const, label: "Executive C-Suite Briefing", icon: FileText },
            { id: "market" as const, label: "Market & Competitive Intelligence", icon: TrendingUp },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveMode(id)}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                activeMode === id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "border border-border bg-surface hover:bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Mode 1: Interactive Chat with Data */}
      {activeMode === "chat" && (
        <div className="panel flex flex-col p-5 h-[650px]">
          {/* Chat Messages Log */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {chatHistory.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.role === "assistant" && (
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary mt-1">
                    <Sparkles className="size-3.5" />
                  </span>
                )}
                <div
                  className={`rounded-xl p-4 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "max-w-2xl bg-primary text-primary-foreground rounded-br-none"
                      : "w-full max-w-4xl border border-border bg-surface-strong text-foreground rounded-tl-none shadow-xs"
                  }`}
                >
                  {msg.role === "user" ? (
                    <div className="whitespace-pre-wrap font-sans">{msg.content}</div>
                  ) : (
                    <MarkdownRenderer content={msg.content} />
                  )}
                  <div className="mt-2 flex items-center justify-between gap-4 text-[10px] opacity-70">
                    <span>{msg.timestamp}</span>
                    {msg.role === "assistant" && (
                      <button
                        onClick={() => copyToClipboard(msg.content, idx)}
                        className="hover:underline flex items-center gap-1"
                      >
                        {copiedIndex === idx ? (
                          <>
                            <Check className="size-2.5" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="size-2.5" /> Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {isChatLoading && (
              <div className="flex items-center gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Loader2 className="size-3.5 animate-spin" />
                </span>
                <div className="rounded-xl border border-border bg-surface-strong p-3 text-xs text-muted-foreground">
                  Nexus AI is analyzing dataset context and calculating answers…
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Quick Prompts */}
          <div className="mt-4 border-t border-border pt-3">
            <p className="mb-2 text-[11px] font-medium text-muted-foreground flex items-center gap-1">
              <Lightbulb className="size-3 text-primary" /> Suggested Questions:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_QUESTIONS.map((q, i) => (
                <button
                  key={i}
                  disabled={isChatLoading}
                  onClick={() => handleSendMessage(q)}
                  className="rounded-full border border-border bg-surface px-3 py-1 text-[11px] text-muted-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Input Bar */}
          <div className="mt-3 flex items-center gap-2">
            <input
              type="text"
              placeholder="Ask anything about your documents, cohorts, metrics, or market strategy…"
              value={inputQuery}
              disabled={isChatLoading}
              onChange={(e) => setInputQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              className="flex-1 rounded-xl border border-input bg-surface px-4 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={!inputQuery.trim() || isChatLoading}
              className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-40"
            >
              {isChatLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Mode 2: Executive C-Suite Briefing */}
      {activeMode === "briefing" && (
        <div className="panel p-5 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold">Executive Strategic Briefing</h3>
              <p className="text-xs text-muted-foreground">
                Automated multi-dimensional C-level report synthesizing financial performance, unit economics, SWOT, and prioritized actions.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleGenerateBriefing}
                disabled={isBriefingLoading}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {isBriefingLoading ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" /> Analyzing…
                  </>
                ) : (
                  <>
                    <Sparkles className="size-3.5" />
                    {executiveReport ? "Regenerate Briefing" : "Generate Executive Briefing"}
                  </>
                )}
              </button>

              {executiveReport && (
                <button
                  onClick={() => downloadMarkdown(executiveReport, "Executive_Strategic_Briefing.md")}
                  className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium hover:bg-secondary"
                >
                  <Download className="size-3.5" />
                  Export .MD
                </button>
              )}
            </div>
          </div>

          {executiveReport ? (
            <div className="rounded-xl border border-border bg-surface-strong p-6 shadow-2xs">
              <MarkdownRenderer content={executiveReport} />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <FileText className="mx-auto size-10 text-muted-foreground/40" />
              <p className="mt-3 text-sm font-semibold">No Briefing Generated Yet</p>
              <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
                Click the "Generate Executive Briefing" button above to run deep strategic analysis across all active documents and tables.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Mode 3: Market & Competitive Intelligence */}
      {activeMode === "market" && (
        <div className="panel p-5 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold">Market Intelligence & Competitive Strategy</h3>
              <p className="text-xs text-muted-foreground">
                In-depth market positioning, pricing leverage, demand signals, and expansion roadmap.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleGenerateMarket}
                disabled={isMarketLoading}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {isMarketLoading ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" /> Synthesizing…
                  </>
                ) : (
                  <>
                    <TrendingUp className="size-3.5" />
                    {marketReport ? "Regenerate Market Report" : "Generate Market Report"}
                  </>
                )}
              </button>

              {marketReport && (
                <button
                  onClick={() => downloadMarkdown(marketReport, "Market_Intelligence_Report.md")}
                  className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium hover:bg-secondary"
                >
                  <Download className="size-3.5" />
                  Export .MD
                </button>
              )}
            </div>
          </div>

          {marketReport ? (
            <div className="rounded-xl border border-border bg-surface-strong p-6 shadow-2xs">
              <MarkdownRenderer content={marketReport} />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <TrendingUp className="mx-auto size-10 text-muted-foreground/40" />
              <p className="mt-3 text-sm font-semibold">No Market Report Generated Yet</p>
              <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
                Click "Generate Market Report" to evaluate industry positioning, RFM demand elasticity, and competitive defensive vectors.
              </p>
            </div>
          )}
        </div>
      )}

      {/* AI API Key Configuration Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="panel max-w-md w-full p-6 space-y-4 shadow-lift animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Key className="size-4 text-primary" />
                <h3 className="text-sm font-bold">Neural AI Engine API Key</h3>
              </div>
              <button
                onClick={() => setShowKeyModal(false)}
                className="text-muted-foreground hover:text-foreground text-xs"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-muted-foreground">
              Your API key is stored locally in your browser and used exclusively for direct requests to the high-speed inference engine.
            </p>

            <div className="space-y-1">
              <label className="text-xs font-medium">Inference API Key</label>
              <input
                type="password"
                defaultValue={apiKey}
                id="groq-key-input"
                placeholder="gsk_..."
                className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-xs font-mono focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowKeyModal(false)}
                className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-secondary"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const val = (
                    document.getElementById("groq-key-input") as HTMLInputElement
                  )?.value;
                  handleSaveApiKey(val);
                }}
                className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Save & Connect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
