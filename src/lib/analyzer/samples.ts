import type { ParsedDoc, RawTable } from "./types";
import { matrixToTable } from "./parse";

const CUSTOMERS = [
  { id: "CUST-101", name: "Acme Cloud Corp", segment: "Enterprise", category: "Cloud Infrastructure", country: "United States", city: "San Francisco", arr: 185000 },
  { id: "CUST-102", name: "Starlight Media Ltd", segment: "Mid-Market", category: "Media & Content", country: "United Kingdom", city: "London", arr: 74000 },
  { id: "CUST-103", name: "Apex Financial Systems", segment: "Enterprise", category: "Financial Services", country: "United States", city: "New York", arr: 240000 },
  { id: "CUST-104", name: "NovaTech Solutions", segment: "Mid-Market", category: "AI & ML Tooling", country: "Germany", city: "Berlin", arr: 62000 },
  { id: "CUST-105", name: "Zenith Retail Partners", segment: "SMB", category: "E-Commerce", country: "Canada", city: "Toronto", arr: 28000 },
  { id: "CUST-106", name: "Hyperion Health Tech", segment: "Enterprise", category: "Healthcare IT", country: "United States", city: "Boston", arr: 195000 },
  { id: "CUST-107", name: "Beacon Logistics Global", segment: "Enterprise", category: "Supply Chain", country: "Singapore", city: "Singapore", arr: 160000 },
  { id: "CUST-108", name: "Vanguard Design Co", segment: "SMB", category: "Creative Services", country: "Australia", city: "Sydney", arr: 22000 },
  { id: "CUST-109", name: "Pulse Analytics Inc", segment: "Mid-Market", category: "Data Platform", country: "United States", city: "Austin", arr: 88000 },
  { id: "CUST-110", name: "Crestview Capital", segment: "Enterprise", category: "Financial Services", country: "Switzerland", city: "Zurich", arr: 310000 },
  { id: "CUST-111", name: "Quantum Security Labs", segment: "Enterprise", category: "Cybersecurity", country: "Israel", city: "Tel Aviv", arr: 145000 },
  { id: "CUST-112", name: "Elevate Talent Hub", segment: "SMB", category: "HR & Recruitment", country: "United States", city: "Chicago", arr: 34000 },
  { id: "CUST-113", name: "Meridian Dynamics", segment: "Mid-Market", category: "Robotics & IoT", country: "Japan", city: "Tokyo", arr: 92000 },
  { id: "CUST-114", name: "Solstice Clean Energy", segment: "Enterprise", category: "Clean Tech", country: "Sweden", city: "Stockholm", arr: 175000 },
  { id: "CUST-115", name: "Prism Interactive", segment: "SMB", category: "Gaming & Media", country: "United States", city: "Los Angeles", arr: 41000 },
  { id: "CUST-116", name: "Terra Agro Tech", segment: "Mid-Market", category: "AgriTech", country: "Netherlands", city: "Amsterdam", arr: 68000 },
  { id: "CUST-117", name: "Atlas Fleet Logistics", segment: "Enterprise", category: "Supply Chain", country: "United States", city: "Dallas", arr: 155000 },
  { id: "CUST-118", name: "Veritas Compliance", segment: "Mid-Market", category: "Legal & RegTech", country: "France", city: "Paris", arr: 84000 },
  { id: "CUST-119", name: "AeroSpace Systems", segment: "Enterprise", category: "Aerospace", country: "United States", city: "Seattle", arr: 290000 },
  { id: "CUST-120", name: "BlueSky Networks", segment: "SMB", category: "Telecom", country: "India", city: "Bengaluru", arr: 36000 },
];

const CATEGORIES = [
  "Cloud Infrastructure",
  "AI & ML Tooling",
  "Cybersecurity",
  "Data Platform",
  "Financial Services",
  "Enterprise Support",
  "Robotics & IoT",
  "Healthcare IT",
];

const STAGES = [
  "Lead Discovery",
  "Discovery Call",
  "Technical Proof of Concept",
  "Commercial Proposal",
  "Negotiation & Legal",
  "Closed Won",
  "Closed Won",
  "Closed Won",
  "Closed Won",
  "Closed Lost",
];

// =========================================================================
// 1. GLOBAL ENTERPRISE SAAS & REVENUE TRANSACTIONS (Multi-Table Relational)
// =========================================================================
export function generateCrmSample(): ParsedDoc {
  // Table 1: Primary Transactions (360 rows) with intentional realistic flaws for ETL/Outlier testing
  const txnHeader = [
    "Transaction ID",
    "Customer ID",
    "Customer Account",
    "Transaction Date",
    "Product Category",
    "Gross Revenue ($)",
    "Cost of Goods ($)",
    "Units / Licences",
    "Deal Stage",
    "Sales Representative",
    "Country",
    "City",
    "Fulfillment Days",
    "Customer Satisfaction (1-5)",
  ];

  const reps = ["Sarah Jenkins", "Michael Chang", "Elena Rostova", "David Vance", "Amara Okafor", "Liam Gallagher"];
  const txnMatrix: (string | number | null)[][] = [txnHeader];

  const startDate = new Date(Date.UTC(2024, 0, 10)).getTime();
  const endDate = new Date(Date.UTC(2025, 2, 1)).getTime();
  const span = endDate - startDate;

  let txnId = 1001;

  for (let i = 0; i < 360; i++) {
    const cust = CUSTOMERS[Math.floor(Math.pow(Math.random(), 1.2) * CUSTOMERS.length)]!;
    const randOffset = Math.random() * span;
    const dateObj = new Date(startDate + randOffset);
    const dateStr = dateObj.toISOString().slice(0, 10);
    const cat = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)]!;

    const base = cust.segment === "Enterprise" ? 16000 : cust.segment === "Mid-Market" ? 6400 : 2200;
    let amount = Math.round(base * (0.6 + Math.random() * 2.2));

    // Intentional Statistical Outliers (Z-score > 3.2) for Anomaly Studio
    if (i === 14) amount = 148000;
    if (i === 92) amount = 185000;

    const costFactor = cat === "Cybersecurity" ? 0.35 : cat === "Cloud Infrastructure" ? 0.30 : 0.22;
    let cost: number | null = Math.round(amount * (costFactor + (Math.random() * 0.08 - 0.04)));

    const qty = Math.max(1, Math.round(amount / 950));
    const stage = STAGES[Math.floor(Math.random() * STAGES.length)]!;
    const rep = reps[Math.floor(Math.random() * reps.length)]!;
    let country = cust.country;
    const city = cust.city;
    const fulfillmentDays = Math.max(1, Math.round(2 + Math.random() * 12));
    let csat: number | null = Math.min(5, Math.max(1, Math.round(3.9 + (Math.random() * 2 - 0.9))));

    // Intentional Flaws for Smart ETL Cleanser & Data Quality Showcase:
    // 1. Inconsistent Text Casing
    if (i % 25 === 0) country = country.toLowerCase();
    if (i % 40 === 0) country = country.toUpperCase();

    // 2. Missing Values / Nulls
    if (i === 7 || i === 44 || i === 112) cost = null;
    if (i === 18 || i === 89) csat = null;

    txnMatrix.push([
      `TXN-${txnId++}`,
      cust.id,
      cust.name,
      dateStr,
      cat,
      amount,
      cost,
      qty,
      stage,
      rep,
      country,
      city,
      fulfillmentDays,
      csat,
    ]);

    // 3. Intentional Duplicate Row (Rows 50 and 51 are duplicate)
    if (i === 50) {
      txnMatrix.push([
        `TXN-${txnId - 1}`,
        cust.id,
        cust.name,
        dateStr,
        cat,
        amount,
        cost,
        qty,
        stage,
        rep,
        country,
        city,
        fulfillmentDays,
        csat,
      ]);
    }
  }

  // Table 2: Customer Master Accounts (For Multi-Table Relational Joins)
  const custHeader = [
    "Customer ID",
    "Company Account Name",
    "Industry Segment",
    "Account Tier",
    "Billing Country",
    "Annual Contract Value ($)",
    "Customer Health Score (0-100)",
  ];
  const custMatrix: (string | number)[][] = [custHeader];
  CUSTOMERS.forEach((c) => {
    custMatrix.push([
      c.id,
      c.name,
      c.category,
      c.segment,
      c.country,
      c.arr,
      Math.round(72 + Math.random() * 26),
    ]);
  });

  const table1 = matrixToTable(txnMatrix, "Sales & Revenue Transactions");
  const table2 = matrixToTable(custMatrix, "Customer Master Directory");

  return {
    id: "sample-crm-dataset",
    name: "Enterprise_SaaS_CRM_and_Customer_Master_2024_2025.xlsx",
    size: 98400,
    kind: "spreadsheet",
    tables: [table1, table2].filter(Boolean) as any,
    text: "",
    meta: {
      records: 360,
      period: "2024 - 2025",
      type: "Multi-Table Relational SaaS CRM",
    },
  };
}

// =========================================================================
// 2. FINTECH & LENDING CREDIT RISK (280 Rows)
// =========================================================================
export function generateFintechLendingSample(): ParsedDoc {
  const header = [
    "Loan Application ID",
    "Borrower Name",
    "Issuance Date",
    "Credit Tier",
    "FICO Credit Score",
    "Principal Loan Amount ($)",
    "Interest Rate (%)",
    "Debt-to-Income (DTI %)",
    "Loan Purpose",
    "Borrower State",
    "Repayment Status",
    "Default Risk Index (0-1)",
  ];

  const creditTiers = ["Super Prime (750+)", "Prime (700-749)", "Near Prime (650-699)", "Subprime (<650)"];
  const purposes = ["Debt Consolidation", "Business Expansion", "Working Capital", "Home Improvement", "Equipment Financing"];
  const statuses = ["Current (On-Time)", "Current (On-Time)", "Current (On-Time)", "Fully Paid", "30-59 Days Delinquent", "90+ Days Late", "Defaulted"];
  const states = ["California", "Texas", "New York", "Florida", "Illinois", "Washington", "Massachusetts", "Colorado"];

  const matrix: (string | number)[][] = [header];
  const startDate = new Date(Date.UTC(2024, 0, 15)).getTime();
  const endDate = new Date(Date.UTC(2025, 1, 28)).getTime();
  const span = endDate - startDate;

  let loanId = 88001;

  for (let i = 0; i < 280; i++) {
    const cust = CUSTOMERS[i % CUSTOMERS.length]!;
    const dateStr = new Date(startDate + Math.random() * span).toISOString().slice(0, 10);
    const score = Math.round(580 + Math.random() * 260); // 580 to 840

    let tier = creditTiers[3]!;
    if (score >= 750) tier = creditTiers[0]!;
    else if (score >= 700) tier = creditTiers[1]!;
    else if (score >= 650) tier = creditTiers[2]!;

    const amount = Math.round(6000 + Math.random() * 94000);
    const rate = Math.round((28.5 - (score / 850) * 20 + Math.random() * 2) * 10) / 10;
    const dti = Math.round((12 + Math.random() * 45) * 10) / 10;
    const purpose = purposes[Math.floor(Math.random() * purposes.length)]!;
    const state = states[Math.floor(Math.random() * states.length)]!;
    const status = score < 630 && Math.random() > 0.5 ? "Defaulted" : statuses[Math.floor(Math.random() * statuses.length)]!;
    const riskIndex = Math.round((1 - (score - 580) / 260 + (dti / 100) * 0.4) * 100) / 100;

    matrix.push([
      `LN-${loanId++}`,
      cust.name,
      dateStr,
      tier,
      score,
      amount,
      rate,
      dti,
      purpose,
      state,
      status,
      Math.min(0.98, Math.max(0.02, riskIndex)),
    ]);
  }

  const table = matrixToTable(matrix, "FinTech Credit & Lending Portfolio");

  return {
    id: "sample-fintech-dataset",
    name: "FinTech_Lending_Credit_Risk_2024_2025.xlsx",
    size: 78500,
    kind: "spreadsheet",
    tables: table ? [table] : [],
    text: "",
    meta: {
      records: 280,
      type: "FinTech Credit & Lending Risk",
    },
  };
}

// =========================================================================
// 3. HEALTHCARE & CLINICAL HOSPITAL OPERATIONS (260 Rows)
// =========================================================================
export function generateHealthcareSample(): ParsedDoc {
  const header = [
    "Admission ID",
    "Patient Demographic",
    "Admission Date",
    "Clinical Department",
    "Treatment Cost ($)",
    "Length of Stay (Days)",
    "Clinical Outcome",
    "Readmission Risk Status",
    "Patient Recovery Score (0-100)",
    "Insurance Provider",
    "Hospital Region",
  ];

  const depts = ["Cardiology", "Oncology", "Neurology", "Orthopedics", "Intensive Care Unit (ICU)", "Pulmonology"];
  const outcomes = ["Full Recovery", "Stable Discharged", "Follow-up Required", "Referred to Rehabilitation", "Transferred"];
  const risks = ["Low Risk (<5%)", "Moderate Risk (10-25%)", "High Risk (>30%)"];
  const providers = ["BlueShield Premier", "United Healthcare", "Aetna Executive", "Kaiser Health", "Medicare Advantage"];
  const demographics = ["Young Adult (18-35)", "Adult (36-55)", "Senior (56-70)", "Geriatric (70+)"];
  const regions = ["Northwest Campus", "Metropolitan Center", "Eastern Pavilion", "Pacific Medical Hub"];

  const matrix: (string | number)[][] = [header];
  const startDate = new Date(Date.UTC(2024, 2, 1)).getTime();
  const endDate = new Date(Date.UTC(2025, 2, 1)).getTime();
  const span = endDate - startDate;

  let admId = 30101;

  for (let i = 0; i < 260; i++) {
    const dateStr = new Date(startDate + Math.random() * span).toISOString().slice(0, 10);
    const dept = depts[Math.floor(Math.random() * depts.length)]!;
    const demo = demographics[Math.floor(Math.random() * demographics.length)]!;
    const los = Math.max(1, Math.round(1 + Math.pow(Math.random(), 2.2) * 18));
    const baseCost = dept === "Cardiology" ? 18500 : dept === "Intensive Care Unit (ICU)" ? 36000 : dept === "Oncology" ? 28000 : 9800;
    const cost = Math.round(baseCost + los * 1450 + Math.random() * 4000);
    const recovery = Math.round(52 + Math.random() * 46);
    const outcome = outcomes[Math.floor(Math.random() * outcomes.length)]!;
    const risk = recovery < 65 || los > 10 ? risks[2]! : recovery < 80 ? risks[1]! : risks[0]!;
    const provider = providers[Math.floor(Math.random() * providers.length)]!;
    const region = regions[Math.floor(Math.random() * regions.length)]!;

    matrix.push([
      `ADM-${admId++}`,
      demo,
      dateStr,
      dept,
      cost,
      los,
      outcome,
      risk,
      recovery,
      provider,
      region,
    ]);
  }

  const table = matrixToTable(matrix, "Clinical Admissions & Outcomes");

  return {
    id: "sample-healthcare-dataset",
    name: "Healthcare_Clinical_Outcomes_2024_2025.xlsx",
    size: 72400,
    kind: "spreadsheet",
    tables: table ? [table] : [],
    text: "",
    meta: {
      records: 260,
      type: "Healthcare & Clinical Outcomes",
    },
  };
}

// =========================================================================
// 4. GLOBAL SUPPLY CHAIN & FREIGHT LOGISTICS (260 Rows)
// =========================================================================
export function generateSupplyChainSample(): ParsedDoc {
  const header = [
    "Shipment Tracking ID",
    "Origin Port",
    "Destination Country",
    "Dispatch Date",
    "Freight Category",
    "Cargo Value ($)",
    "Freight Cost ($)",
    "Transit Time (Days)",
    "Delivery Status",
    "Carrier Partner",
    "On-Time Performance Score (%)",
  ];

  const origins = ["Shanghai Port", "Rotterdam Gateway", "Singapore Hub", "Los Angeles Pier", "Hamburg Terminal", "Dubai Logistics Hub"];
  const destinations = ["United States", "Germany", "United Kingdom", "Japan", "Australia", "Canada", "France", "Brazil"];
  const categories = ["High-Tech Electronics", "Pharmaceutical Supplies", "Automotive Components", "Renewable Energy Tech", "Aerospace Hardware"];
  const carriers = ["Maersk Line", "Hapag-Lloyd", "DHL Global Freight", "FedEx Supply Chain", "Kuehne + Nagel"];
  const statuses = ["Delivered (On-Time)", "Delivered (On-Time)", "Delivered (On-Time)", "In Transit (Scheduled)", "Customs Hold", "Delayed in Transit"];

  const matrix: (string | number)[][] = [header];
  const startDate = new Date(Date.UTC(2024, 1, 10)).getTime();
  const endDate = new Date(Date.UTC(2025, 2, 1)).getTime();
  const span = endDate - startDate;

  let trackId = 50501;

  for (let i = 0; i < 260; i++) {
    const origin = origins[Math.floor(Math.random() * origins.length)]!;
    const dest = destinations[Math.floor(Math.random() * destinations.length)]!;
    const dateStr = new Date(startDate + Math.random() * span).toISOString().slice(0, 10);
    const cat = categories[Math.floor(Math.random() * categories.length)]!;
    const cargoValue = Math.round(15000 + Math.random() * 185000);
    const freightCost = Math.round(cargoValue * (0.06 + Math.random() * 0.08));
    const transitDays = Math.max(2, Math.round(4 + Math.random() * 22));
    const carrier = carriers[Math.floor(Math.random() * carriers.length)]!;
    const status = statuses[Math.floor(Math.random() * statuses.length)]!;
    const onTimeScore = status.includes("Delayed") ? Math.round(45 + Math.random() * 25) : Math.round(85 + Math.random() * 15);

    matrix.push([
      `SHP-${trackId++}`,
      origin,
      dest,
      dateStr,
      cat,
      cargoValue,
      freightCost,
      transitDays,
      status,
      carrier,
      onTimeScore,
    ]);
  }

  const table = matrixToTable(matrix, "Global Freight & Logistics Tracking");

  return {
    id: "sample-logistics-dataset",
    name: "Global_Supply_Chain_Logistics_2024_2025.csv",
    size: 68900,
    kind: "data",
    tables: table ? [table] : [],
    text: "",
    meta: {
      records: 260,
      type: "Supply Chain & Logistics",
    },
  };
}

// =========================================================================
// 5. EXECUTIVE STRATEGIC MEMO & QUARTERLY P&L (Multi-Period Document)
// =========================================================================
export function generateFinancialDocSample(): ParsedDoc {
  const financialText = `EXECUTIVE PERFORMANCE & REVENUE RETENTION REPORT
Fiscal Year 2024 - Q1 2025 Operational & Strategic Review

1. Executive Summary & Commercial Highlights
During fiscal year 2024, our enterprise analytics division experienced unprecedented growth, delivering total gross revenue of $5,120,000 across core infrastructure and intelligence platforms. Net operating profit expanded by 31.4% year-over-year, supported by strong gross margins exceeding 74.2%. Customer acquisition costs (CAC) decreased from $4,200 to $2,950 while average annual contract value (ACV) scaled to $26,400.

2. Customer Retention & Cohort Performance
Net revenue retention (NRR) reached a record 122.4%, driven primarily by expansion deals in Enterprise and Mid-Market tiers. Month-1 cohort retention stabilized at 46.8%, reflecting improved onboarding and dedicated customer success workflows. Churn risk among legacy accounts was actively mitigated, resulting in a low quarterly churn rate of 1.8%. Top 20% of accounts contributed 66.2% of aggregate billings, confirming robust enterprise demand.

3. Unit Economics & Strategic Guidance
For the upcoming fiscal quarters, forward projection indicates steady expansion to $6,200,000 in recurring revenue. Key focus areas include expanding AI & Machine Learning tooling adoption, accelerating APAC region enterprise outreach, and driving higher second-purchase frequency across mid-market accounts. Immediate attention is directed at 6 high-value accounts flagged for personalized executive outreach.`;

  const plHeader = [
    "Fiscal Quarter",
    "Gross Revenue ($)",
    "Cost of Goods ($)",
    "Operating Expense ($)",
    "EBITDA ($)",
    "Net Operating Profit ($)",
    "Active Accounts",
    "Net Revenue Retention (%)",
  ];
  const plMatrix: (string | number)[][] = [
    plHeader,
    ["2024-Q1", 890000, 230000, 320000, 340000, 275000, 52, 114],
    ["2024-Q2", 1040000, 260000, 345000, 435000, 360000, 61, 117],
    ["2024-Q3", 1190000, 295000, 370000, 525000, 440000, 70, 120],
    ["2024-Q4", 1360000, 330000, 410000, 620000, 525000, 82, 123],
    ["2025-Q1", 1520000, 370000, 440000, 710000, 605000, 96, 126],
  ];

  const plTable = matrixToTable(plMatrix, "P&L Financial Statements");

  return {
    id: "sample-exec-report",
    name: "Executive_Board_Financial_Performance_2024_2025.docx",
    size: 48500,
    kind: "document",
    tables: plTable ? [plTable] : [],
    text: financialText,
    meta: {
      type: "Executive Board Briefing",
      period: "2024 - 2025",
    },
  };
}

export function getDefaultSampleDocs(): ParsedDoc[] {
  return [
    generateCrmSample(),
    generateFintechLendingSample(),
    generateHealthcareSample(),
    generateSupplyChainSample(),
    generateFinancialDocSample(),
  ];
}
