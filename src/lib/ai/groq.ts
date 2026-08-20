import type { Analysis, TableProfile } from "../analyzer/types";
import { business } from "../analyzer/business";

export const DEFAULT_GROQ_API_KEY = (import.meta as any).env?.VITE_GROQ_API_KEY || "";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

export const SUPPORTED_MODELS = [
  { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B (Flagship Deep Intelligence)" },
  { id: "openai/gpt-oss-20b", label: "GPT-OSS 20B (Ultra-Fast Inference)" },
  { id: "qwen/qwen3.6-27b", label: "Qwen 3.6 27B (High-Precision Analytics)" },
  { id: "groq/compound", label: "Compound Neural Engine (Multi-Agent)" },
  { id: "groq/compound-mini", label: "Compound Fast (Instant Inference)" },
];

export const FALLBACK_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.6-27b",
  "groq/compound",
  "groq/compound-mini",
];

export function getGroqApiKey(): string {
  if (typeof window !== "undefined") {
    const customKey = localStorage.getItem("lumen_groq_api_key") || localStorage.getItem("nexus_groq_api_key");
    if (customKey && customKey.trim().length > 0) {
      return customKey.trim();
    }
  }
  return DEFAULT_GROQ_API_KEY;
}

export function setGroqApiKey(key: string) {
  if (typeof window !== "undefined") {
    if (key.trim()) {
      localStorage.setItem("nexus_groq_api_key", key.trim());
      localStorage.setItem("lumen_groq_api_key", key.trim());
    } else {
      localStorage.removeItem("nexus_groq_api_key");
      localStorage.removeItem("lumen_groq_api_key");
    }
  }
}
    }
  }
}

export function getSelectedModel(): string {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("lumen_groq_model");
    if (saved && SUPPORTED_MODELS.some((m) => m.id === saved)) {
      return saved;
    }
  }
  return "openai/gpt-oss-120b";
}

export function setSelectedModel(modelId: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem("lumen_groq_model", modelId);
  }
}

export interface GroqMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function callGroqChat(
  messages: GroqMessage[],
  options: {
    model?: string;
    temperature?: number;
    max_tokens?: number;
  } = {},
): Promise<string> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    throw new Error("No Groq API key configured.");
  }

  const primaryModel = options.model ?? getSelectedModel();
  const modelsToTry = [
    primaryModel,
    ...FALLBACK_MODELS.filter((m) => m !== primaryModel),
  ];

  let lastError = "";

  for (const model of modelsToTry) {
    try {
      const res = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: options.temperature ?? 0.2,
          max_tokens: options.max_tokens ?? 1800,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        let parsedMsg = errText;
        try {
          const json = JSON.parse(errText);
          parsedMsg = json.error?.message ?? errText;
        } catch {
          // ignore
        }
        lastError = `Groq API Error (${res.status}) on ${model}: ${parsedMsg}`;

        // If it's a 404 (model not found), 400 (decommissioned / model issue), or 429 (rate limit), try next fallback
        if (
          res.status === 404 ||
          res.status === 400 ||
          res.status === 429 ||
          parsedMsg.toLowerCase().includes("model") ||
          parsedMsg.toLowerCase().includes("rate limit") ||
          parsedMsg.toLowerCase().includes("tokens per minute") ||
          parsedMsg.toLowerCase().includes("decommissioned") ||
          parsedMsg.toLowerCase().includes("not found")
        ) {
          console.warn(`Model ${model} issue (${res.status}), retrying with fallback model...`, parsedMsg);
          continue;
        }
        throw new Error(lastError);
      }

      const data = await res.json();
      return data.choices?.[0]?.message?.content ?? "No response generated.";
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(`Attempt with ${model} failed, testing next model...`, lastError);
    }
  }

  throw new Error(lastError || "Failed to contact Groq API across all active models.");
}

/** Formats current analysis and tables into a compact, high-density context for the LLM */
export function buildDocumentContext(analysis: Analysis, activeTable?: TableProfile | null): string {
  const parts: string[] = [];

  parts.push(`DOCUMENTS: ${analysis.totals.files} files loaded (${analysis.totals.rows} rows, ${analysis.totals.columns} columns total).`);

  for (const doc of analysis.docs) {
    if (doc.text) {
      // Compact text summary
      parts.push(`DOCUMENT "${doc.name}" SUMMARY: ${doc.text.slice(0, 1000).replace(/\s+/g, " ")}`);
    }
  }

  const tablesToInclude = activeTable ? [activeTable] : analysis.tables.slice(0, 2);

  for (const table of tablesToInclude) {
    parts.push(`TABLE "${table.name}" (${table.rowCount} rows):`);
    parts.push(`Schema: ${table.columns.map((c) => `${c.name} (${c.type})`).join(", ")}`);

    // Column metrics
    const stats = table.columns
      .filter((c) => c.stats)
      .map((c) => `${c.name}: sum=${c.stats!.sum.toLocaleString()}, mean=${c.stats!.mean.toFixed(1)}, min=${c.stats!.min}, max=${c.stats!.max}`)
      .slice(0, 5)
      .join("; ");
    if (stats) parts.push(`Metrics: ${stats}`);

    // Business KPIs
    try {
      const rep = business(table);
      if (rep.kpis.length) {
        parts.push(`KPIs: ${rep.kpis.map((k) => `${k.label}=${k.value}`).join(", ")}`);
      }
      if (rep.segments.length) {
        parts.push(`Top Segments: ${rep.segments.slice(0, 4).map((s) => `${s.name} (${s.count} accounts, $${s.revenue.toLocaleString()})`).join(", ")}`);
      }
      if (rep.categories.length) {
        parts.push(`Categories: ${rep.categories.slice(0, 5).map((c) => `${c.label} ($${c.revenue.toLocaleString()})`).join(", ")}`);
      }
    } catch {
      // ignore
    }

    // Sample data rows (3 rows max to conserve tokens)
    const samples = table.rows.slice(0, 3).map((r) =>
      table.columns.slice(0, 7).map((c, i) => `${c.name}:${r[i] ?? ""}`).join("|"),
    );
    parts.push(`Samples: ${samples.join(" || ")}`);
  }

  return parts.join("\n");
}

export async function generateExecutiveBriefing(analysis: Analysis, activeTable?: TableProfile | null): Promise<string> {
  const context = buildDocumentContext(analysis, activeTable);
  const systemPrompt = `You are a Principal Business Intelligence & Strategy Consultant.
Produce an executive C-Suite Briefing from the provided document context.
Be direct, quantitative, and actionable. Format with clean Markdown (tables, headings, bullet points). Do not use emojis.`;

  const userPrompt = `Context:
${context}

Provide:
1. **Executive Summary & Financial Trajectory** (core drivers, total volume/revenue, health assessment)
2. **Key Performance Indicators & Growth Catalysts** (quantitative highlights, unit economics)
3. **Strategic SWOT Analysis** (Strengths, Weaknesses, Opportunities, Threats tailored to this data)
4. **Customer & Market Dynamics** (retention risks, cohort behaviors, customer concentration)
5. **Immediate Prioritized Action Plan** (Top 3-5 high-impact business recommendations)`;

  return callGroqChat([
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ], { max_tokens: 2200 });
}

export async function generateMarketIntelligence(analysis: Analysis, activeTable?: TableProfile | null): Promise<string> {
  const context = buildDocumentContext(analysis, activeTable);
  const systemPrompt = `You are a Market Research Director and Competitive Strategy Advisor.
Analyze the provided organizational data and synthesize market positioning, demand elasticity, and competitive landscape intelligence.
Format with clean professional Markdown without emojis.`;

  const userPrompt = `Context:
${context}

Generate a **Market Intelligence & Competitive Strategy Report**:
1. **Industry Positioning & Value Proposition Analysis**
2. **Customer Segmentation & Demand Signals** (RFM trends, buying patterns, pricing leverage)
3. **Market Expansion & Uncaptured Revenue Opportunities** (white-spaces, underperforming segments)
4. **Competitive Defense & Churn Mitigation Strategy**
5. **Growth Vectors & 12-Month Outlook**`;

  return callGroqChat([
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ], { max_tokens: 2200 });
}

export async function askDataAssistant(
  question: string,
  analysis: Analysis,
  history: GroqMessage[] = [],
  activeTable?: TableProfile | null,
): Promise<string> {
  const context = buildDocumentContext(analysis, activeTable);

  const systemPrompt = `You are Nexus AI, a high-precision Data and Business Intelligence Analyst.
Answer the user's question directly, accurately, and concisely using the exact metrics, cohorts, categories, and figures from their uploaded data.
Give EXACTLY what is asked for — no extra conversational fluff or repetitive pleasantries.
Format with clean markdown tables, bullet points, numbers, or formula snippets where applicable. Do not use emojis.

Active Document Context:
${context}`;

  // Keep only last 4 turns and compress assistant messages in history to prevent token explosion
  const compressedHistory: GroqMessage[] = history.slice(-4).map((m) => ({
    role: m.role,
    content:
      m.role === "assistant" && m.content.length > 500
        ? m.content.slice(0, 500) + "..."
        : m.content,
  }));

  const messages: GroqMessage[] = [
    { role: "system", content: systemPrompt },
    ...compressedHistory,
    { role: "user", content: question },
  ];

  return callGroqChat(messages, { max_tokens: 1400, temperature: 0.1 });
}
