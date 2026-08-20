import type { Cell, TableProfile } from "./types";
import { toDate, toNumber } from "./analyze";

export interface RoleMap {
  entity: number | null;
  date: number | null;
  amount: number | null;
  quantity: number | null;
  category: number | null;
  status: number | null;
  cost: number | null;
}

export interface Txn {
  entity: string;
  time: number | null;
  month: string;
  amount: number;
  quantity: number;
  category: string;
  status: string;
}

const RX = {
  entity: /(customer|client|account|user|member|contact|buyer|company|organi[sz]ation|lead|subscriber|patient|student|employee|vendor|supplier|email|name)/i,
  date: /(date|time|created|ordered|period|month|day|invoice.?date|closed|signup|joined|timestamp)/i,
  amount: /(amount|revenue|sales|total|price|value|net|gross|spend|payment|income|deal|arr|mrr|turnover|cost|charge|fee|balance|profit)/i,
  cost: /(cost|cogs|expense|spend|cost.?of)/i,
  quantity: /(qty|quantity|units|count|volume|items|seats|licen[cs]es)/i,
  category: /(category|product|segment|type|region|country|channel|plan|tier|department|industry|source|campaign|sku|service|branch|city|state)/i,
  status: /(status|stage|state|outcome|result|disposition|phase|pipeline|won|lost|churn|active|priority)/i,
};

export function detectRoles(t: TableProfile): RoleMap {
  const cols = t.columns;
  const find = (
    test: (c: (typeof cols)[number]) => boolean,
    score: (c: (typeof cols)[number]) => number,
  ) => {
    const hits = cols.filter(test);
    if (!hits.length) return null;
    return hits.sort((a, b) => score(b) - score(a))[0]!.index;
  };

  const date =
    find(
      (c) => c.type === "date" || (RX.date.test(c.name) && c.filled > 0),
      (c) => (c.type === "date" ? 100 : 0) + (RX.date.test(c.name) ? 50 : 0) + c.filled / 1e6,
    ) ?? null;

  const amountCols = cols.filter((c) => c.type === "number" && !!c.stats);
  const amount =
    amountCols
      .slice()
      .sort(
        (a, b) =>
          (RX.amount.test(b.name) ? 100 : 0) -
          (RX.amount.test(a.name) ? 100 : 0) +
          (RX.cost.test(a.name) ? 40 : 0) -
          (RX.cost.test(b.name) ? 40 : 0) +
          (!!b.currency ? 30 : 0) -
          (!!a.currency ? 30 : 0) +
          (b.stats!.sum - a.stats!.sum) / (1 + Math.abs(b.stats!.sum) + Math.abs(a.stats!.sum)),
      )[0]?.index ?? null;

  const cost = amountCols.find((c) => RX.cost.test(c.name) && c.index !== amount)?.index ?? null;
  const quantity =
    amountCols.find((c) => RX.quantity.test(c.name) && c.index !== amount)?.index ?? null;

  const entity =
    find(
      (c) => c.type !== "number" && c.filled > 0 && c.unique > 1,
      (c) =>
        (RX.entity.test(c.name) ? 100 : 0) +
        (c.unique > 1 && c.unique < c.filled ? 30 : 0) +
        (c.unique / Math.max(1, c.filled)) * 10,
    ) ?? null;

  const status =
    find(
      (c) => c.index !== entity && c.unique <= 24 && c.unique > 1 && c.type !== "number",
      (c) => (RX.status.test(c.name) ? 100 : 0) + (24 - c.unique),
    ) ?? null;

  const category =
    find(
      (c) =>
        c.index !== entity &&
        c.index !== status &&
        c.type !== "number" &&
        c.unique > 1 &&
        c.unique <= Math.max(40, c.filled * 0.5),
      (c) => (RX.category.test(c.name) ? 100 : 0) + (c.type === "category" ? 40 : 0) - c.unique / 50,
    ) ?? null;

  return { entity, date, amount, quantity, category, status, cost };
}

const monthKey = (t: number) => {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};
const monthIndex = (k: string) => {
  const [y, m] = k.split("-").map(Number);
  return (y ?? 0) * 12 + (m ?? 1) - 1;
};
export const monthLabel = (k: string) => {
  const [y, m] = k.split("-").map(Number);
  return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][(m ?? 1) - 1]} ${String(y).slice(2)}`;
};

const str = (v: Cell) => (v === null || v === undefined ? "" : String(v).trim());

export function buildTxns(table: TableProfile, roles: RoleMap): Txn[] {
  const out: Txn[] = [];
  for (const row of table.rows) {
    const rawTime = roles.date !== null ? row[roles.date] ?? null : null;
    let time: number | null = null;
    if (rawTime !== null) {
      if (typeof rawTime === "number" && rawTime > 20000 && rawTime < 60000) {
        time = Date.UTC(1899, 11, 30) + rawTime * 86400000;
      } else time = toDate(rawTime);
    }
    const amount = roles.amount !== null ? toNumber(row[roles.amount] ?? null) ?? 0 : 0;
    const quantity = roles.quantity !== null ? toNumber(row[roles.quantity] ?? null) ?? 0 : 0;
    out.push({
      entity: roles.entity !== null ? str(row[roles.entity] ?? null) : "",
      time,
      month: time !== null ? monthKey(time) : "",
      amount,
      quantity,
      category: roles.category !== null ? str(row[roles.category] ?? null) : "",
      status: roles.status !== null ? str(row[roles.status] ?? null) : "",
    });
  }
  return out;
}

export interface Kpi {
  label: string;
  value: string;
  hint: string;
  delta?: number;
}

export interface MonthPoint {
  month: string;
  label: string;
  revenue: number;
  orders: number;
  customers: number;
  newCustomers: number;
  returning: number;
  newRevenue: number;
  returningRevenue: number;
}

export interface CohortRow {
  cohort: string;
  label: string;
  size: number;
  values: (number | null)[];
  revenue: (number | null)[];
}

export interface RfmCustomer {
  entity: string;
  recencyDays: number;
  frequency: number;
  monetary: number;
  avgOrder: number;
  r: number;
  f: number;
  m: number;
  segment: string;
  firstMonth: string;
  lastMonth: string;
}

export interface SegmentRow {
  name: string;
  count: number;
  revenue: number;
  share: number;
  advice: string;
}

export interface FunnelRow {
  stage: string;
  count: number;
  revenue: number;
  share: number;
}

export interface ParetoRow {
  label: string;
  revenue: number;
  orders: number;
  share: number;
  cumulative: number;
}

export interface RepPerformance {
  name: string;
  deals: number;
  revenue: number;
  wonDeals: number;
  winRatePct: number;
  avgDealSize: number;
  avgCsat?: number;
}

export interface RegionBreakdown {
  region: string;
  deals: number;
  revenue: number;
  sharePct: number;
}

export interface CategoryMargin {
  category: string;
  revenue: number;
  cost: number;
  grossProfit: number;
  marginPct: number;
  deals: number;
}

export interface CsatDistribution {
  rating: number;
  count: number;
  pct: number;
}

export interface BusinessReport {
  roles: RoleMap;
  hasDate: boolean;
  hasEntity: boolean;
  hasAmount: boolean;
  currency: string | undefined;
  kpis: Kpi[];
  months: MonthPoint[];
  cohorts: CohortRow[];
  cohortSpan: number;
  retentionCurve: { period: number; rate: number }[];
  rfm: RfmCustomer[];
  segments: SegmentRow[];
  funnel: FunnelRow[];
  winRate: number | null;
  pareto: ParetoRow[];
  paretoTop20: number;
  categories: ParetoRow[];
  churnRisk: RfmCustomer[];
  forecast: { label: string; revenue: number; projected: boolean }[];
  insights: { kind: "info" | "positive" | "warning"; title: string; detail: string }[];
  repLeaderboard: RepPerformance[];
  regionalBreakdown: RegionBreakdown[];
  marginByCategory: CategoryMargin[];
  csatDistribution: CsatDistribution[];
}

const WON = /(won|closed won|complete|completed|paid|success|active|delivered|converted|approved)/i;
const LOST = /(lost|closed lost|cancel|churn|failed|refund|rejected|declined|inactive|expired)/i;

const SEGMENTS: Record<string, string> = {
  Champions: "Recent, frequent, high spend — reward and ask for referrals.",
  "Loyal customers": "Buy consistently — upsell and keep engaged.",
  "Potential loyalists": "Recent buyers with promise — nurture into habit.",
  "New customers": "First purchase made — onboard and drive a second order.",
  "Needs attention": "Above-average value but slipping — re-engage now.",
  "At risk": "Used to spend well, have gone quiet — win-back campaign.",
  "Can't lose them": "High value, long silent — priority personal outreach.",
  Hibernating: "Low activity and value — low-cost automated nurture.",
};

function scoreBucket(value: number, sorted: number[], invert = false): number {
  if (!sorted.length) return 3;
  const idx = sorted.findIndex((v) => v >= value);
  const pos = idx < 0 ? sorted.length - 1 : idx;
  const pct = pos / Math.max(1, sorted.length - 1);
  const s = Math.min(5, Math.max(1, Math.ceil(pct * 5) || 1));
  return invert ? 6 - s : s;
}

function segmentOf(r: number, f: number, m: number): string {
  const fm = (f + m) / 2;
  if (r >= 4 && fm >= 4) return "Champions";
  if (r >= 3 && fm >= 3) return "Loyal customers";
  if (r >= 4 && fm >= 2) return "Potential loyalists";
  if (r >= 4) return "New customers";
  if (r === 3) return "Needs attention";
  if (r <= 2 && fm >= 4) return "Can't lose them";
  if (r <= 2 && fm >= 2.5) return "At risk";
  return "Hibernating";
}

export function fmtMoney(n: number, currency?: string) {
  const abs = Math.abs(n);
  const unit = abs >= 1e9 ? 1e9 : abs >= 1e6 ? 1e6 : abs >= 1e4 ? 1e3 : 1;
  const suffix = unit === 1e9 ? "B" : unit === 1e6 ? "M" : unit === 1e3 ? "K" : "";
  const v = n / unit;
  return `${currency ?? "$"}${v.toLocaleString("en-US", {
    maximumFractionDigits: unit === 1 ? (abs < 100 ? 2 : 0) : 1,
  })}${suffix}`;
}

export function business(table: TableProfile, override?: Partial<RoleMap>): BusinessReport {
  const roles: RoleMap = { ...detectRoles(table), ...override };
  const txns = buildTxns(table, roles);
  const currency =
    roles.amount !== null ? table.columns[roles.amount]?.currency ?? undefined : undefined;

  const hasDate = roles.date !== null && txns.some((t) => t.time !== null);
  const hasEntity = roles.entity !== null && txns.some((t) => t.entity);
  const hasAmount = roles.amount !== null;

  const revenue = txns.reduce((a, t) => a + t.amount, 0);
  const orders = txns.length;
  const customerMap = new Map<string, Txn[]>();
  for (const t of txns) {
    if (!t.entity) continue;
    const list = customerMap.get(t.entity);
    if (list) list.push(t);
    else customerMap.set(t.entity, [t]);
  }
  const customers = customerMap.size;
  const repeat = [...customerMap.values()].filter((v) => v.length > 1).length;

  // ---- monthly series
  const monthMap = new Map<string, MonthPoint>();
  const firstSeen = new Map<string, string>();
  if (hasDate) {
    const ordered = txns.filter((t) => t.month).sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
    for (const t of ordered) {
      if (t.entity && !firstSeen.has(t.entity)) firstSeen.set(t.entity, t.month);
    }
    const perMonthCustomers = new Map<string, Set<string>>();
    for (const t of ordered) {
      let p = monthMap.get(t.month);
      if (!p) {
        p = {
          month: t.month,
          label: monthLabel(t.month),
          revenue: 0,
          orders: 0,
          customers: 0,
          newCustomers: 0,
          returning: 0,
          newRevenue: 0,
          returningRevenue: 0,
        };
        monthMap.set(t.month, p);
        perMonthCustomers.set(t.month, new Set());
      }
      p.revenue += t.amount;
      p.orders += 1;
      if (t.entity) {
        perMonthCustomers.get(t.month)!.add(t.entity);
        if (firstSeen.get(t.entity) === t.month) p.newRevenue += t.amount;
        else p.returningRevenue += t.amount;
      }
    }
    for (const [m, set] of perMonthCustomers) {
      const p = monthMap.get(m)!;
      p.customers = set.size;
      p.newCustomers = [...set].filter((e) => firstSeen.get(e) === m).length;
      p.returning = set.size - p.newCustomers;
    }
  }
  const months = [...monthMap.values()].sort((a, b) => monthIndex(a.month) - monthIndex(b.month));

  // ---- cohorts
  const cohorts: CohortRow[] = [];
  const retentionCurve: { period: number; rate: number }[] = [];
  let cohortSpan = 0;
  if (hasDate && hasEntity && months.length > 1) {
    const byCohort = new Map<string, Map<number, Set<string>>>();
    const revByCohort = new Map<string, Map<number, number>>();
    const sizes = new Map<string, Set<string>>();
    for (const t of txns) {
      if (!t.entity || !t.month) continue;
      const c = firstSeen.get(t.entity);
      if (!c) continue;
      const off = monthIndex(t.month) - monthIndex(c);
      if (off < 0) continue;
      cohortSpan = Math.max(cohortSpan, off);
      if (!byCohort.has(c)) {
        byCohort.set(c, new Map());
        revByCohort.set(c, new Map());
        sizes.set(c, new Set());
      }
      const m = byCohort.get(c)!;
      if (!m.has(off)) m.set(off, new Set());
      m.get(off)!.add(t.entity);
      const rm = revByCohort.get(c)!;
      rm.set(off, (rm.get(off) ?? 0) + t.amount);
      if (off === 0) sizes.get(c)!.add(t.entity);
    }
    cohortSpan = Math.min(cohortSpan, 12);
    const totals = new Map<number, { ret: number; size: number }>();
    for (const c of [...byCohort.keys()].sort((a, b) => monthIndex(a) - monthIndex(b))) {
      const size = sizes.get(c)?.size ?? 0;
      if (!size) continue;
      const m = byCohort.get(c)!;
      const rm = revByCohort.get(c)!;
      const values: (number | null)[] = [];
      const rev: (number | null)[] = [];
      const maxOff = monthIndex(months[months.length - 1]!.month) - monthIndex(c);
      for (let i = 0; i <= cohortSpan; i++) {
        if (i > maxOff) {
          values.push(null);
          rev.push(null);
          continue;
        }
        const n = m.get(i)?.size ?? 0;
        values.push(n / size);
        rev.push(rm.get(i) ?? 0);
        const agg = totals.get(i) ?? { ret: 0, size: 0 };
        agg.ret += n;
        agg.size += size;
        totals.set(i, agg);
      }
      cohorts.push({ cohort: c, label: monthLabel(c), size, values, revenue: rev });
    }
    for (const [period, agg] of [...totals.entries()].sort((a, b) => a[0] - b[0])) {
      retentionCurve.push({ period, rate: agg.size ? agg.ret / agg.size : 0 });
    }
  }

  // ---- RFM
  const now = hasDate
    ? Math.max(...txns.map((t) => t.time ?? 0).filter(Boolean), 0)
    : Date.now();
  const rfmRaw = [...customerMap.entries()].map(([entity, list]) => {
    const times = list.map((t) => t.time).filter((t): t is number => t !== null);
    const last = times.length ? Math.max(...times) : now;
    const first = times.length ? Math.min(...times) : now;
    const monetary = list.reduce((a, t) => a + t.amount, 0);
    return {
      entity,
      recencyDays: Math.max(0, Math.round((now - last) / 86400000)),
      frequency: list.length,
      monetary,
      avgOrder: monetary / list.length,
      firstMonth: times.length ? monthKey(first) : "",
      lastMonth: times.length ? monthKey(last) : "",
    };
  });
  const sortedR = rfmRaw.map((c) => c.recencyDays).sort((a, b) => a - b);
  const sortedF = rfmRaw.map((c) => c.frequency).sort((a, b) => a - b);
  const sortedM = rfmRaw.map((c) => c.monetary).sort((a, b) => a - b);
  const rfm: RfmCustomer[] = rfmRaw
    .map((c) => {
      const r = hasDate ? scoreBucket(c.recencyDays, sortedR, true) : 3;
      const f = scoreBucket(c.frequency, sortedF);
      const m = scoreBucket(c.monetary, sortedM);
      return { ...c, r, f, m, segment: segmentOf(r, f, m) };
    })
    .sort((a, b) => b.monetary - a.monetary);

  const segMap = new Map<string, { count: number; revenue: number }>();
  for (const c of rfm) {
    const s = segMap.get(c.segment) ?? { count: 0, revenue: 0 };
    s.count++;
    s.revenue += c.monetary;
    segMap.set(c.segment, s);
  }
  const segments: SegmentRow[] = [...segMap.entries()]
    .map(([name, v]) => ({
      name,
      count: v.count,
      revenue: v.revenue,
      share: revenue ? v.revenue / revenue : 0,
      advice: SEGMENTS[name] ?? "",
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const churnRisk = rfm
    .filter((c) => hasDate && c.r <= 2 && c.monetary > 0)
    .sort((a, b) => b.monetary - a.monetary)
    .slice(0, 12);

  // ---- pipeline / funnel
  const funnelMap = new Map<string, { count: number; revenue: number }>();
  for (const t of txns) {
    if (!t.status) continue;
    const s = funnelMap.get(t.status) ?? { count: 0, revenue: 0 };
    s.count++;
    s.revenue += t.amount;
    funnelMap.set(t.status, s);
  }
  const funnelTotal = [...funnelMap.values()].reduce((a, v) => a + v.count, 0);
  const funnel: FunnelRow[] = [...funnelMap.entries()]
    .map(([stage, v]) => ({
      stage,
      count: v.count,
      revenue: v.revenue,
      share: funnelTotal ? v.count / funnelTotal : 0,
    }))
    .sort((a, b) => b.count - a.count);
  const won = funnel.filter((f) => WON.test(f.stage)).reduce((a, f) => a + f.count, 0);
  const lost = funnel.filter((f) => LOST.test(f.stage)).reduce((a, f) => a + f.count, 0);
  const winRate = won + lost > 0 ? won / (won + lost) : null;

  // ---- pareto
  const buildPareto = (map: Map<string, { revenue: number; orders: number }>): ParetoRow[] => {
    const rows = [...map.entries()]
      .map(([label, v]) => ({ label, ...v, share: 0, cumulative: 0 }))
      .sort((a, b) => b.revenue - a.revenue);
    const total = rows.reduce((a, r) => a + r.revenue, 0) || 1;
    let cum = 0;
    for (const r of rows) {
      r.share = r.revenue / total;
      cum += r.share;
      r.cumulative = cum;
    }
    return rows;
  };
  const custAgg = new Map<string, { revenue: number; orders: number }>();
  for (const [e, list] of customerMap)
    custAgg.set(e, {
      revenue: list.reduce((a, t) => a + t.amount, 0),
      orders: list.length,
    });
  const pareto = buildPareto(custAgg);
  const top20n = Math.max(1, Math.ceil(pareto.length * 0.2));
  const paretoTop20 = pareto.slice(0, top20n).reduce((a, r) => a + r.share, 0);

  const catAgg = new Map<string, { revenue: number; orders: number }>();
  for (const t of txns) {
    if (!t.category) continue;
    const v = catAgg.get(t.category) ?? { revenue: 0, orders: 0 };
    v.revenue += t.amount;
    v.orders += 1;
    catAgg.set(t.category, v);
  }
  const categories = buildPareto(catAgg);

  // ---- forecast (least squares on monthly revenue)
  const forecast: { label: string; revenue: number; projected: boolean }[] = [];
  if (months.length >= 4) {
    const n = months.length;
    const xs = months.map((_, i) => i);
    const ys = months.map((m) => m.revenue);
    const mx = xs.reduce((a, b) => a + b, 0) / n;
    const my = ys.reduce((a, b) => a + b, 0) / n;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      num += (xs[i]! - mx) * (ys[i]! - my);
      den += (xs[i]! - mx) ** 2;
    }
    const slope = den ? num / den : 0;
    const intercept = my - slope * mx;
    for (const m of months) forecast.push({ label: m.label, revenue: m.revenue, projected: false });
    const lastIdx = monthIndex(months[n - 1]!.month);
    for (let k = 1; k <= 3; k++) {
      const idx = lastIdx + k;
      const key = `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
      forecast.push({
        label: monthLabel(key),
        revenue: Math.max(0, intercept + slope * (n - 1 + k)),
        projected: true,
      });
    }
  }

  // ---- KPIs
  const last = months[months.length - 1];
  const prev = months[months.length - 2];
  const mom = last && prev && prev.revenue ? (last.revenue - prev.revenue) / prev.revenue : undefined;
  const kpis: Kpi[] = [];
  if (hasAmount) {
    kpis.push({
      label: "Total value",
      value: fmtMoney(revenue, currency),
      hint: `${table.columns[roles.amount!]?.name ?? "amount"} across ${orders.toLocaleString()} records`,
      ...(mom !== undefined ? { delta: mom } : {}),
    });
    kpis.push({
      label: "Average order value",
      value: fmtMoney(orders ? revenue / orders : 0, currency),
      hint: "Value per record",
    });
  }
  kpis.push({
    label: "Records",
    value: orders.toLocaleString(),
    hint: hasDate ? `${months.length} month${months.length === 1 ? "" : "s"} of history` : "No date field",
  });
  if (hasEntity) {
    kpis.push({
      label: "Unique customers",
      value: customers.toLocaleString(),
      hint: `${(orders / Math.max(1, customers)).toFixed(2)} records each`,
    });
    kpis.push({
      label: "Repeat rate",
      value: `${Math.round((repeat / Math.max(1, customers)) * 100)}%`,
      hint: `${repeat.toLocaleString()} customers bought more than once`,
    });
    if (hasAmount)
      kpis.push({
        label: "Value per customer",
        value: fmtMoney(revenue / Math.max(1, customers), currency),
        hint: "Lifetime value to date",
      });
    kpis.push({
      label: "Top 20% share",
      value: `${Math.round(paretoTop20 * 100)}%`,
      hint: "Revenue concentration in your best customers",
    });
  }
  if (winRate !== null)
    kpis.push({
      label: "Win rate",
      value: `${Math.round(winRate * 100)}%`,
      hint: `${won} won vs ${lost} lost`,
    });
  if (retentionCurve[1])
    kpis.push({
      label: "Month-1 retention",
      value: `${Math.round(retentionCurve[1].rate * 100)}%`,
      hint: "Customers returning the month after their first",
    });
  if (roles.cost !== null && hasAmount) {
    const cost = txns.reduce(
      (a, _t, i) => a + (toNumber(table.rows[i]?.[roles.cost!] ?? null) ?? 0),
      0,
    );
    if (cost)
      kpis.push({
        label: "Gross margin",
        value: `${Math.round(((revenue - cost) / (revenue || 1)) * 100)}%`,
        hint: `${fmtMoney(revenue - cost, currency)} after ${table.columns[roles.cost]?.name}`,
      });
  }

  // ---- insights
  const insights: BusinessReport["insights"] = [];
  if (mom !== undefined)
    insights.push({
      kind: mom >= 0 ? "positive" : "warning",
      title: `${last!.label} value ${mom >= 0 ? "grew" : "fell"} ${Math.abs(Math.round(mom * 100))}% vs ${prev!.label}`,
      detail: `${fmtMoney(last!.revenue, currency)} versus ${fmtMoney(prev!.revenue, currency)} the month before.`,
    });
  if (hasEntity && pareto.length > 4)
    insights.push({
      kind: paretoTop20 > 0.8 ? "warning" : "info",
      title: `Top ${top20n} customers drive ${Math.round(paretoTop20 * 100)}% of value`,
      detail:
        paretoTop20 > 0.8
          ? "Revenue is highly concentrated — losing one key account would hurt materially."
          : "Concentration is within a healthy range for a diversified book.",
    });
  if (segments.length) {
    const top = segments[0]!;
    insights.push({
      kind: "info",
      title: `"${top.name}" hold ${Math.round(top.share * 100)}% of value`,
      detail: `${top.count} customers. ${top.advice}`,
    });
  }
  if (churnRisk.length)
    insights.push({
      kind: "warning",
      title: `${churnRisk.length} high-value customers have gone quiet`,
      detail: `Combined value at risk: ${fmtMoney(
        churnRisk.reduce((a, c) => a + c.monetary, 0),
        currency,
      )}. Oldest gap: ${Math.max(...churnRisk.map((c) => c.recencyDays))} days.`,
    });
  if (retentionCurve[1])
    insights.push({
      kind: retentionCurve[1].rate >= 0.3 ? "positive" : "warning",
      title: `Month-1 retention is ${Math.round(retentionCurve[1].rate * 100)}%`,
      detail:
        retentionCurve[1].rate >= 0.3
          ? "Customers are forming a repeat habit early."
          : "Most customers do not come back the following month — onboarding and follow-up are the highest-leverage fixes.",
    });
  if (winRate !== null)
    insights.push({
      kind: winRate >= 0.4 ? "positive" : "warning",
      title: `Pipeline win rate ${Math.round(winRate * 100)}%`,
      detail: `${won} closed-won against ${lost} closed-lost across ${funnel.length} stages.`,
    });
  if (categories.length > 1) {
    const top = categories[0]!;
    insights.push({
      kind: "info",
      title: `${top.label} is the leading ${table.columns[roles.category!]?.name ?? "category"}`,
      detail: `${fmtMoney(top.revenue, currency)} (${Math.round(top.share * 100)}% of value) from ${top.orders} records, across ${categories.length} values.`,
    });
  }
  const projTail = forecast[forecast.length - 1];
  if (projTail?.projected)
    insights.push({
      kind: "info",
      title: `Trend projects ${fmtMoney(projTail.revenue, currency)} by ${projTail.label}`,
      detail: "Straight-line projection from the monthly trend — directional, not a commitment.",
    });

  // ---- Rep Leaderboard
  const repCol = table.columns.find(
    (c) =>
      /(rep|sales.?rep|owner|agent|manager|specialist|consultant|employee|seller)/i.test(c.name) &&
      c.index !== roles.entity,
  );
  const repLeaderboard: RepPerformance[] = [];
  const csatCol = table.columns.find((c) =>
    /(csat|satisfaction|rating|score|nps|stars|feedback)/i.test(c.name),
  );

  if (repCol) {
    const repMap = new Map<
      string,
      { deals: number; revenue: number; won: number; csatSum: number; csatCount: number }
    >();

    table.rows.forEach((r) => {
      const name = str(r[repCol.index] ?? null);
      if (!name) return;
      const amt = roles.amount !== null ? toNumber(r[roles.amount] ?? null) ?? 0 : 0;
      const stat = roles.status !== null ? str(r[roles.status] ?? null) : "";
      const isWon = WON.test(stat);
      const csatVal = csatCol ? toNumber(r[csatCol.index] ?? null) : null;

      const cur = repMap.get(name) ?? { deals: 0, revenue: 0, won: 0, csatSum: 0, csatCount: 0 };
      cur.deals += 1;
      cur.revenue += amt;
      if (isWon) cur.won += 1;
      if (csatVal !== null && csatVal !== undefined) {
        cur.csatSum += csatVal;
        cur.csatCount += 1;
      }
      repMap.set(name, cur);
    });

    for (const [name, d] of repMap.entries()) {
      repLeaderboard.push({
        name,
        deals: d.deals,
        revenue: d.revenue,
        wonDeals: d.won,
        winRatePct: Math.round((d.won / Math.max(1, d.deals)) * 100),
        avgDealSize: Math.round(d.revenue / Math.max(1, d.deals)),
        avgCsat: d.csatCount > 0 ? Number((d.csatSum / d.csatCount).toFixed(1)) : undefined,
      });
    }
    repLeaderboard.sort((a, b) => b.revenue - a.revenue);
  }

  // ---- Regional Breakdown
  const regionCol = table.columns.find((c) =>
    /(region|territory|geography|country|market|location|zone)/i.test(c.name),
  );
  const regionalBreakdown: RegionBreakdown[] = [];
  if (regionCol) {
    const regMap = new Map<string, { deals: number; revenue: number }>();
    table.rows.forEach((r) => {
      const reg = str(r[regionCol.index] ?? null);
      if (!reg) return;
      const amt = roles.amount !== null ? toNumber(r[roles.amount] ?? null) ?? 0 : 0;
      const cur = regMap.get(reg) ?? { deals: 0, revenue: 0 };
      cur.deals += 1;
      cur.revenue += amt;
      regMap.set(reg, cur);
    });
    for (const [region, d] of regMap.entries()) {
      regionalBreakdown.push({
        region,
        deals: d.deals,
        revenue: d.revenue,
        sharePct: Number(((d.revenue / Math.max(1, revenue)) * 100).toFixed(1)),
      });
    }
    regionalBreakdown.sort((a, b) => b.revenue - a.revenue);
  }

  // ---- Margin by Category
  const marginByCategory: CategoryMargin[] = [];
  if (roles.category !== null && roles.amount !== null) {
    const catMarginMap = new Map<string, { revenue: number; cost: number; deals: number }>();
    table.rows.forEach((r) => {
      const cat = str(r[roles.category!] ?? null);
      if (!cat) return;
      const amt = toNumber(r[roles.amount!] ?? null) ?? 0;
      const c = roles.cost !== null ? toNumber(r[roles.cost] ?? null) ?? 0 : amt * 0.28;
      const cur = catMarginMap.get(cat) ?? { revenue: 0, cost: 0, deals: 0 };
      cur.revenue += amt;
      cur.cost += c;
      cur.deals += 1;
      catMarginMap.set(cat, cur);
    });
    for (const [category, d] of catMarginMap.entries()) {
      const gp = d.revenue - d.cost;
      marginByCategory.push({
        category,
        revenue: d.revenue,
        cost: d.cost,
        grossProfit: gp,
        marginPct: Number(((gp / Math.max(1, d.revenue)) * 100).toFixed(1)),
        deals: d.deals,
      });
    }
    marginByCategory.sort((a, b) => b.revenue - a.revenue);
  }

  // ---- CSAT Distribution
  const csatDistribution: CsatDistribution[] = [];
  if (csatCol) {
    const counts = [0, 0, 0, 0, 0, 0];
    let totalCsat = 0;
    table.rows.forEach((r) => {
      const val = Math.round(toNumber(r[csatCol.index] ?? null) ?? 0);
      if (val >= 1 && val <= 5) {
        counts[val] = (counts[val] || 0) + 1;
        totalCsat += 1;
      }
    });
    for (let s = 1; s <= 5; s++) {
      csatDistribution.push({
        rating: s,
        count: counts[s] ?? 0,
        pct: Number((((counts[s] ?? 0) / Math.max(1, totalCsat)) * 100).toFixed(1)),
      });
    }
  }

  return {
    roles,
    hasDate,
    hasEntity,
    hasAmount,
    currency,
    kpis,
    months,
    cohorts,
    cohortSpan,
    retentionCurve,
    rfm,
    segments,
    funnel,
    winRate,
    pareto,
    paretoTop20,
    categories,
    churnRisk,
    forecast,
    insights,
    repLeaderboard,
    regionalBreakdown,
    marginByCategory,
    csatDistribution,
  };
}
