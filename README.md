# Nexus BI — Universal Offline Data & Business Intelligence Studio

<div align="center">

<img src="public/logo.png" width="96" height="96" alt="Nexus BI Logo" />

### Enterprise Client-Side Analytics, Statistical Intelligence & Executive Reporting

</div>

---

## Table of Contents

- [Executive Summary](#executive-summary)
- [Functional Architecture & Data Flow](#functional-architecture--data-flow)
- [Supported Ingestion Formats](#supported-ingestion-formats)
- [Comprehensive Workstation Catalog](#comprehensive-workstation-catalog)
  - [1. Executive & Strategic Intelligence Layer](#1-executive--strategic-intelligence-layer)
  - [2. Business Analytics & Cohort Modeling Layer](#2-business-analytics--cohort-modeling-layer)
  - [3. Visual Analytics & Exploration Layer](#3-visual-analytics--exploration-layer)
  - [4. Data Ops, ETL & Data Quality Layer](#4-data-ops-etl--data-quality-layer)
- [5 Pre-Packaged Enterprise Benchmark Datasets](#5-pre-packaged-enterprise-benchmark-datasets)
- [Global Hotkey Navigation System](#global-hotkey-navigation-system)
- [Expandable Studio Quick-Dock](#expandable-studio-quick-dock)
- [Interactive Chart Zooming & Timeline Scrubbing](#interactive-chart-zooming--timeline-scrubbing)
- [Global Spotlight Search & Inspector](#global-spotlight-search--inspector)
- [Zero-Clipping Adaptive PDF Dossier & Slide Engine](#zero-clipping-adaptive-pdf-dossier--slide-engine)
- [Executive Boardroom Presentation Mode](#executive-boardroom-presentation-mode)
- [Executive Obsidian Dark Mode](#executive-obsidian-dark-mode)
- [Dynamic Mobile Touch Interface](#dynamic-mobile-touch-interface)
- [Privacy & Offline Security Architecture](#privacy--offline-security-architecture)

---

## Executive Summary

**Nexus BI** is an offline business intelligence, diagnostic, and executive reporting platform that operates 100% within the client browser runtime. It unifies structured tabular spreadsheets, financial ledgers, unstructured textual documents, and multi-sheet databases into an interactive suite of 22 analytical workstations without transferring any data over external networks.

The platform automatically classifies schemas, profiles statistical distributions, detects correlative relationships, segments customer cohorts, calculates retention triangles, maps pipeline conversion funnels, scores multi-factor anomalies, projects cash runways, synthesizes spoken executive audio briefings, performs multi-table relational joins, transforms dirty datasets via client-side ETL, creates calculated columns, and compiles executive slide decks ready for PDF export or boardroom presentations.

---

## Functional Architecture & Data Flow

```mermaid
flowchart TD
    Ingest["Multi-Source Ingestion\n(Spreadsheets, PDFs, Word Docs, JSON)"] --> Parse["Client-Side Parsing & Schema Detection"]
    Parse --> Profiler["Column Profiling & Cardinality Matrix"]
    Parse --> Classifier["Domain Heuristic Classification\n(SaaS, Finance, Healthcare, E-Commerce, Logistics)"]
    
    Profiler & Classifier --> AnalyticsCore["Analytical Compute Engines"]
    
    AnalyticsCore --> BI["Business & RFM Cohorts Engine"]
    AnalyticsCore --> Fin["Financial Health & Runway Engine"]
    AnalyticsCore --> Geo["Geospatial & Territorial Engine"]
    AnalyticsCore --> Funnel["Pipeline Funnel & Velocity Engine"]
    AnalyticsCore --> Ret["Triangular Cohort Retention Engine"]
    AnalyticsCore --> Anom["Multi-Factor Anomaly Scoring Engine"]
    AnalyticsCore --> Pivot["Dynamic Pivot Table Aggregator"]
    AnalyticsCore --> Calc["Calculated Columns & Expression Engine"]
    AnalyticsCore --> Pred["Predictive & Monte Carlo Simulation Engine"]
    AnalyticsCore --> Stats["Distribution & Correlation Matrix Engine"]
    AnalyticsCore --> ETL["Smart ETL Cleanser & Multi-Table Joiner"]
    AnalyticsCore --> Doc["NLP Narrative & Text Synthesis Engine"]
    
    BI & Fin & Geo & Funnel & Ret & Anom & Pivot & Calc & Pred & Stats & ETL & Doc --> Presentation["Interactive User Experience Layer"]
    
    Presentation --> Views["22 Specialized Analytical Workstations"]
    Presentation --> Slides["16:9 Widescreen Executive Slide Deck"]
    Presentation --> Cockpit["Personalized Executive Cockpit & Pin Board"]
    Presentation --> Audio["Client-Side Spoken Audio Briefing"]
    Presentation --> Search["Global Omnipresent Spotlight Search"]
    Presentation --> Dock["Expandable Studio Quick-Dock with Hotkeys"]
    Presentation --> Boardroom["1-Click Fullscreen Boardroom Mode"]
    Presentation --> Dossier["Adaptive Zero-Clipping PDF Dossier"]
```

---

## Supported Ingestion Formats

Nexus BI processes heterogeneous document formats with automatic table extraction and column type casting:

| Format | Supported Extensions | Functional Extraction Capabilities |
| :--- | :--- | :--- |
| **Excel Workbooks** | `.xlsx`, `.xls`, `.xlsm`, `.xlsb` | Extracts multiple worksheets as independent tables, preserves numerical precision, evaluates formulas, and identifies header rows. |
| **Delimited Data** | `.csv`, `.tsv`, `.txt` | Auto-detects delimiters (comma, tab, semicolon, pipe), sanitizes escaped quotes, and infers date/currency types. |
| **Portable Documents** | `.pdf` | Extracts vector text, parses embedded tabular data grids, tokenizes narrative paragraphs, and calculates lexical metrics. |
| **Word Documents** | `.docx` | Extracts document structure, headings, embedded tables, and raw narrative text for NLP analysis. |
| **Structured Objects** | `.json` | Unrolls nested arrays and record collections into relational two-dimensional analytical tables. |

---

## Comprehensive Workstation Catalog

Nexus BI organizes deep diagnostic capabilities into **4 Domain Categories** containing **22 Specialized Workstations**:

```
Nexus BI Workstation Structure
├── 1. Executive & Strategic Intelligence Layer
│   ├── Executive Overview (HotKey: 1)
│   ├── Executive Cockpit & Custom Pin Board (HotKey: 0)
│   ├── Slide Deck Studio (16:9 Widescreen Presentations) (HotKey: 5)
│   ├── Client-Side Spoken Audio Briefing (HotKey: 6)
│   ├── Comprehensive PDF Dossier Report (HotKey: 9)
│   └── Offline AI Strategic Co-Pilot (HotKey: A)
├── 2. Business Analytics & Growth Modeling Layer
│   ├── Financial Health, Runway & Unit Economics (HotKey: 4)
│   ├── Funnel Velocity & Pipeline Waterfall (HotKey: 8)
│   ├── RFM Behavioral Customer Segmentation (HotKey: B)
│   ├── Strategic SWOT & Matrix Simulator (HotKey: S)
│   ├── Predictive Trajectory & Monte Carlo Forecast (HotKey: P)
│   ├── What-If Scenario Financial Simulator (HotKey: M)
│   ├── Geospatial & Territorial Intelligence (HotKey: G)
│   └── Operational Cycle-Times & Bottlenecks (HotKey: O)
├── 3. Visual Analytics & Exploration Layer
│   ├── Dynamic Chart Studio (HotKey: 2)
│   ├── Relational Data Records Grid (HotKey: 3)
│   ├── Multi-Dimensional Pivot Table Matrix (HotKey: 7)
│   ├── Statistical Distributions & Skewness (HotKey: D)
│   └── Bivariate Correlation & Regression Matrix (HotKey: R)
└── 4. Data Ops, ETL & Data Quality Layer
    ├── Smart ETL Cleanser & Imputer (HotKey: E)
    ├── Custom Calculated Columns & Expressions (HotKey: C)
    ├── Multi-Table Relational Joiner (HotKey: J)
    ├── Multi-Factor Anomaly & Outlier Audit (HotKey: N)
    ├── Universal Formulas, DAX & SQL Generator (HotKey: F)
    └── Data Hygiene & Completeness Auditor (HotKey: Q)
```

---

## 5 Pre-Packaged Enterprise Benchmark Datasets

Nexus BI includes 5 rich demo datasets designed to showcase all features, complete with intentional data flaws to demonstrate data quality audits and ETL cleansing:

1. **🌟 Enterprise SaaS & Revenue (Multi-Table Relational Suite)**:
   - *Table 1: Sales & Revenue Pipeline* (360 Rows): Includes currency deals, stages, sales reps, global geography, fulfillment duration, and CSAT scores. Contains intentional duplicates, missing values, inconsistent casing, and statistical outliers to demonstrate the **ETL Cleanser** and **Anomaly Audit** studios.
   - *Table 2: Customer Master Directory* (50 Rows): Account tiers, ACV, industry segments, and ARR to showcase **Multi-Table Relational Joins** (`JoinStudio`).
2. **🏦 FinTech Lending, Credit Risk & Loan Delinquency** (280 Records): FICO tiers, principal loan sizes, interest rates, DTI ratios, and default risk indices for credit underwriting analysis.
3. **🏥 Healthcare Clinical Hospital Operations** (260 Records): Admission diagnostics, ward lengths of stay (LOS), readmission risks, recovery scores, and procedure costs.
4. **🚢 Global Supply Chain & Freight Logistics** (260 Records): Origin ports, destination countries, cargo values, carrier partners, transit days, and on-time performance flags.
5. **📄 Executive Strategic Memo & Quarterly P&L** (Multi-Period Document): Complete financial P&L table paired with unstructured corporate narrative text for NLP synthesis.

---

## Global Hotkey Navigation System

Switch between any workstation from anywhere in the app using single-stroke keyboard shortcuts (with automatic input-box bypass):

| Hotkey | Workstation Target | Category |
|:---:|:---|:---|
| <kbd>1</kbd> | **Executive Overview** | Executive & AI |
| <kbd>2</kbd> | **Chart Studio** | Visuals & Data |
| <kbd>3</kbd> | **Data Records Grid** | Visuals & Data |
| <kbd>4</kbd> | **Financials & Run-Rate** | Business & Growth |
| <kbd>5</kbd> | **Slide Deck Presentation** | Executive & AI |
| <kbd>6</kbd> | **Voice AI Audio Briefing** | Executive & AI |
| <kbd>7</kbd> | **Pivot Table Matrix** | Visuals & Data |
| <kbd>8</kbd> | **Funnel Velocity** | Business & Growth |
| <kbd>9</kbd> | **PDF Dossier Report** | Executive & AI |
| <kbd>0</kbd> | **Executive Cockpit** | Executive & AI |
| <kbd>A</kbd> | **AI Co-Pilot** | Executive & AI |
| <kbd>B</kbd> | **RFM Cohorts** | Business & Growth |
| <kbd>S</kbd> | **SWOT Strategy** | Business & Growth |
| <kbd>P</kbd> | **Predictive Forecast** | Business & Growth |
| <kbd>M</kbd> | **Scenario Simulator** | Business & Growth |
| <kbd>G</kbd> | **Geospatial Intelligence** | Business & Growth |
| <kbd>O</kbd> | **Operations Bottlenecks** | Business & Growth |
| <kbd>D</kbd> | **Statistical Distributions** | Visuals & Data |
| <kbd>R</kbd> | **Correlation Matrix** | Visuals & Data |
| <kbd>E</kbd> | **Smart ETL Cleanser** | Data Ops & Quality |
| <kbd>C</kbd> | **Calculated Columns** | Data Ops & Quality |
| <kbd>J</kbd> | **Table Relational Joiner** | Data Ops & Quality |
| <kbd>N</kbd> | **Anomaly Audit** | Data Ops & Quality |
| <kbd>F</kbd> | **Formulas, DAX & SQL** | Data Ops & Quality |
| <kbd>Q</kbd> | **Data Hygiene & Completeness** | Data Ops & Quality |
| <kbd>Esc</kbd> | **Collapse Dock / Exit Presentation** | Utility |

---

## Expandable Studio Quick-Dock

A bottom floating glassmorphic quick-dock featuring:
- **Contracted Specular Capsule**: Shows the active studio, 1-click jump icons with high-contrast key badges, and an integrated **Dataset Switcher Dropdown** to change active tables on the fly.
- **Expanded 22-Studio Mega-Dock**: Grouped category tabs, Spotlight Search shortcut, and fullscreen presentation launcher.

---

## Interactive Chart Zooming & Timeline Scrubbing

- **Fit Whole Chart (100%)**: Automatically fits the entire time-series or category spectrum into a single responsive view with zero horizontal scrolling.
- **Expanded Zoom View**: Expands high-density charts with detailed point separation.
- **Interactive Timeline Range Brush Slider**: Built-in `<Brush />` timeline scrubbers across *Trends Over Time & Chronological Trajectories*, *Chart Studio*, and *Business Revenue Forecasting* to drag, pan, and zoom into date clusters interactively.

---

## Global Spotlight Search & Inspector

Activated via <kbd>Ctrl</kbd> + <kbd>K</kbd> or the Quick-Dock search trigger:
- **Instant Full-Text Search**: Searches across all table cells, column metadata, and text documents simultaneously.
- **Deep Record Inspector**: Selecting any result opens a detailed attribute modal.
- **Direct JSON & CSV Export**: Copy records as formatted JSON or export filtered search hits to CSV.

---

## Zero-Clipping Adaptive PDF Dossier & Slide Engine

- **Adaptive Key-Value Layout**: Tables with 6 or fewer columns render as compact vector grids; wide datasets automatically format as 3-column key-value record cards to eliminate awkward horizontal truncation.
- **Multi-Page Landscape Slide Printing**: Slide Deck Studio exports complete 16:9 presentation slide decks with dedicated `@media print` landscape pagination.

---

## Executive Obsidian Dark Mode

Engineered with low-chroma OKLCH color tokens (`oklch(0.65 0.115 250)` primary, `oklch(0.66 0.095 155)` emerald, `oklch(0.72 0.105 55)` amber) and a deep charcoal obsidian background (`oklch(0.115 0.008 260)`) with subtle specular highlights and softened ambient aurora opacities for a sleek, executive appearance.

---

## Privacy & Offline Security Architecture

| Security Pillar | Architectural Implementation |
| :--- | :--- |
| **Local Memory Execution** | All parsing, analysis, forecasting, and rendering execute entirely within the local browser runtime. |
| **Zero Network Telemetry** | No document content, record rows, or telemetry packets are transmitted to external servers. |
| **Stateless Client Session** | Ingested documents remain in temporary browser memory and are wiped when the tab is closed or cleared. |
| **Regulatory Alignment** | Inherently complies with GDPR, HIPAA, and corporate data governance policies by keeping sensitive information strictly on the local workstation. |

---

<div align="center">

**Nexus BI Studio** — Universal Client-Side Business Intelligence

</div>
