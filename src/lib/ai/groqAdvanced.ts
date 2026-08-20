import { callGroqChat, buildDocumentContext } from "./groq";
import type { Analysis, TableProfile } from "../analyzer/types";
import { type ScenarioParams, type ScenarioResults } from "../analyzer/advancedAnalytics";

export async function generateScenarioAdvice(
  analysis: Analysis,
  params: ScenarioParams,
  results: ScenarioResults,
  activeTable?: TableProfile | null,
): Promise<string> {
  const context = buildDocumentContext(analysis, activeTable);
  const systemPrompt = `You are a Chief Financial Officer and Strategic Revenue Architect.
Analyze the following What-If simulation model results and organizational context.
Provide crisp, strategic guidance on lever sensitivity, operational execution feasibility, risk mitigations, and expected ROI.
Format with clean Markdown without emojis.`;

  const userPrompt = `Dataset Context:
${context}

What-If Simulation Inputs:
- Price Adjustment: ${params.priceChangePct >= 0 ? "+" : ""}${params.priceChangePct}%
- Conversion Rate Uplift: ${params.conversionChangePct >= 0 ? "+" : ""}${params.conversionChangePct}%
- Churn Reduction: ${params.churnReductionPct}%
- COGS / Cost Reduction: ${params.cogsReductionPct}%
- Customer Acquisition Volume: +${params.acquisitionGrowthPct}%

Simulation Results:
- Baseline Revenue: $${results.baselineRevenue.toLocaleString()} -> Projected: $${results.projectedRevenue.toLocaleString()} (Delta: +$${results.revenueDelta.toLocaleString()} / +${results.revenueDeltaPct.toFixed(1)}%)
- Baseline Gross Margin: ${results.baselineMarginPct.toFixed(1)}% -> Projected: ${results.projectedMarginPct.toFixed(1)}%
- Top Value Drivers: ${results.waterfallImpacts.map((w) => `${w.lever} ($${w.impact.toLocaleString()})`).join(", ")}

Please provide:
1. **Executive Evaluation of the Scenario**: Feasibility, expected runway impact, and top margin catalysts.
2. **Lever Sensitivity Ranking**: Which lever produces the greatest non-linear return with lowest operational friction.
3. **Execution Playbook & Milestones**: Step-by-step 90-day execution milestones.
4. **Key Risk Mitigations & Downside Protections**: What could go wrong (e.g. price elasticity resistance) and how to hedge.`;

  return callGroqChat([
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ]);
}

export async function generateStrategyFrameworks(
  analysis: Analysis,
  activeTable?: TableProfile | null,
): Promise<string> {
  const context = buildDocumentContext(analysis, activeTable);
  const systemPrompt = `You are a Senior Partner at a Tier-1 Management Consulting Firm (McKinsey/BCG/Bain).
Synthesize a comprehensive Strategic Analysis using established frameworks (Porter's Five Forces, BCG Matrix, Ansoff Growth Matrix, and PESTLE analysis).
Ground every insight in the exact metrics, categories, customer behaviors, and numbers provided.
Format with clean, professional Markdown without emojis.`;

  const userPrompt = `Dataset Context:
${context}

Please generate a structured **Strategic Management & Market Dominance Report**:

### 1. Porter's Five Forces Industry Evaluation
- **Threat of New Entrants**: (Barriers to entry, economies of scale)
- **Bargaining Power of Buyers**: (Customer concentration, price sensitivity)
- **Bargaining Power of Suppliers**: (Vendor lock-in, switching costs)
- **Threat of Substitute Products**: (Alternative technologies, low-cost options)
- **Competitive Rivalry**: (Market fragmentation, differentiation)

### 2. BCG Growth-Share Matrix Positioning
- Categorize the categories/offerings into **Stars**, **Cash Cows**, **Question Marks**, and **Dogs** with specific strategic capital allocation advice.

### 3. Ansoff Growth Matrix Vectors
- **Market Penetration**: Maximizing existing customers & repeat purchase rates.
- **Product Development**: Cross-selling higher-tier modules or services.
- **Market Expansion**: Geographic or vertical category extension.
- **Diversification**: Exploring adjacent revenue streams.

### 4. PESTLE Macro Scan & Future Readiness
- Political, Economic, Social, Technological (AI/automation), Legal/Regulatory, and Environmental impacts.`;

  return callGroqChat([
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ]);
}

export async function generateFinancialAudit(
  analysis: Analysis,
  activeTable?: TableProfile | null,
): Promise<string> {
  const context = buildDocumentContext(analysis, activeTable);
  const systemPrompt = `You are a Principal Financial Auditor and Venture Capital Partner.
Perform a rigorous Financial Audit & Unit Economics Assessment on the provided organizational data.
Analyze unit economics (LTV/CAC, Payback, Margins), identify margin leakage, and recommend working capital optimizations.
Use clean Markdown without emojis.`;

  const userPrompt = `Dataset Context:
${context}

Generate a comprehensive **Financial Health & Unit Economics Audit**:
1. **Unit Economics & Margin Integrity**: Analysis of gross margins, average deal sizes, and customer value distribution.
2. **DuPont Return on Investment Decomposition**: Asset turnover, profit margin efficiency, and revenue velocity.
3. **Margin Leakage & Cost Anomaly Detection**: Where are hidden costs or discounts hurting EBITDA?
4. **Capital Allocation & Runway Optimization**: Recommendations to maximize return on invested capital (ROIC).`;

  return callGroqChat([
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ]);
}
