# LabelLens – Part 8: Interactive Dashboard, Reporting & Complaint Management Guide

## 1. Executive Summary & Objective

**Part 8** is the crowning integration milestone of **LabelLens – AI Powered Food Label Auditor**.  
Prior to Part 8, each module was developed and tested in focused stages:
- **Part 1–2**: Computer Vision Preprocessing & Offline PaddleOCR (DBNet + SVTR).
- **Part 3**: NLP and Regex Information Extraction & JSON Serialization.
- **Part 4–5**: Official FSSAI PDF Knowledge Base & Dense RAG Semantic Vector Retrieval (ChromaDB + `bge-small-en-v1.5`).
- **Part 6**: Dual-Engine AI Compliance Reasoning (Ollama + Grounded Statutory Fallback).
- **Part 7**: Physiological Health Risk Analysis, Additive Safety & Demographic Cohort Profiling.

In **Part 8**, all individual capabilities are synthesized into a **unified, interactive Streamlit audit dashboard**, supplemented with **ReportLab-powered publication-quality PDF reporting** and an **automated statutory complaint generator** archiving standardized dossiers ready for FSSAI / NCH consumer portals.

---

## 2. Complete End-to-End Workflow Architecture

```
User Uploads Packaging Photos (Front & Back)
                  │
                  ▼
   [Step 1] Modular OpenCV Preprocessing
   (Resize, Deskew, Bilateral Denoise, CLAHE, Sharpen, Adaptive Threshold)
                  │
                  ▼
   [Step 2] PaddleOCR Deep Learning Engine
   (Aggregated Dual-Surface Line Recognition)
                  │
                  ▼
   [Step 3] Information Extraction & Entity Parsing
   (Ingredients, INS Codes, Nutrition Facts, Claims, Dates, FSSAI Lic)
                  │
                  ▼
   [Step 4] ChromaDB Semantic RAG Retrieval
   (Sub-30ms Cosine Search over 2,241 Statutory Gazette Chunks)
                  │
                  ▼
   [Step 5] Dual-Engine AI Compliance Reasoner
   (Statutory Prohibitions, Contradiction Engine, Normalized Score 0-100)
                  │
                  ▼
   [Step 6] Physiological Health Risk Engine
   (FSSAI/WHO Thresholds, Demographic Cohort Contraindications)
                  │
                  ▼
   [Step 7] Interactive Auditor Dashboard (`src/dashboard.py`)
   ┌───────────────────────────────────────────────────────────────┐
   │ 1. Product Overview (Name, Brand, Net Qty, FSSAI License)     │
   │ 2. Compliance Status (Traffic Light Indicator: Green/Yel/Red) │
   │ 3. Detected Violations (Severity Badges, Clause Citations)    │
   │ 4. Health Risk Analysis (Health Score, Demographic Alerts)    │
   │ 5. Searchable Ingredients & Additive Intelligence Table       │
   │ 6. Extracted Nutrition Facts with Benchmark Risk Tiers        │
   │ 7. Relevant FSSAI Gazette Clauses & Legal Grounding           │
   └───────────────┬───────────────────────────────┬───────────────┘
                   │                               │
                   ▼                               ▼
       [Action 1: Export PDF]          [Action 2: File Complaint]
     `src/report_generator.py`          `src/complaint_manager.py`
      - ReportLab Multi-page PDF         - Standardized JSON Dossier
      - NumberedCanvas (Page X of Y)     - Unique Tracking ID
      - Logo & Corporate Branding        - Packaged Evidence Summary
      - Saved to `reports/`              - Saved to `complaints/`
```

---

## 3. Module Specifications & Technical Responsibilities

### 3.1 Interactive Streamlit Dashboard (`src/dashboard.py`)
- **Multi-Image Ingestion**: Supports uploading both Front (brand, front-of-pack claims) and Back (ingredients, nutrition table, manufacturer details) packaging photos simultaneously.
- **Benchmark Sample Selector**: Provides instant 1-click access to 32 pre-configured food packaging samples (`images/raw/`) for rapid live demonstrations.
- **Progressive Audit Pipeline**: Executes all 7 stages with a live progress bar and status feedback.
- **Structured Visual Sections**:
  1. *Product Overview*: Metric cards displaying Product Name, Net Quantity, Dietary Classification icon (🟢 Veg / 🔴 Non-Veg), and FSSAI License badge.
  2. *Compliance Status*: Dynamic traffic-light indicator (🟢 `Compliant`, 🟡 `Needs Review`, 🔴 `Potentially Non-Compliant`), compliance score ($/100$), confidence, and matched rules count.
  3. *Detected Violations*: Expandable cards with color-coded severity chips (`High`, `Medium`, `Low`), exact FSSAI clause citations, and source PDF document names.
  4. *Health Risk Analysis*: Overall hazard tier card, health score ($/100$), critical nutrients exceeding statutory limits, and demographic warnings for 9 vulnerable cohorts (Diabetics, Children, Hypertension, Heart, etc.).
  5. *Ingredient Safety Intelligence*: Searchable and filterable data table of ingredients and INS additives with technological purposes, health impacts, and scientific references.
  6. *Nutrition Facts*: Granular parameter table classifying each nutrient into Low, Medium, or High risk tiers.
  7. *Relevant FSSAI Clauses*: Semantic query matching cards displaying retrieved official gazette text.
  8. *Export & Complaint Actions*: One-click PDF download, JSON download, and complaint filing modal.

### 3.2 Professional PDF Report Generator (`src/report_generator.py`)
- Built using **ReportLab Platypus** with custom flowable tables, styling hierarchies, and `NumberedCanvas`.
- **Dynamic Two-Pass Numbering**: Generates running headers ("LabelLens – AI Food Label Compliance & Health Audit Report") on pages 2+ and footers with exact "Page X of Y" numbering on all pages.
- **Corporate Branding**: Embeds `assets/logo.png`, audit ID (`LL-YYYYMMDD_HHMMSS`), and localized generation timestamp.
- **Complete Visual Summary**:
  - Executive verdict card with colored compliance and health score badges.
  - Product & manufacturer identification table.
  - Statutory compliance violations table.
  - Health warnings and demographic advisories table.
  - Extracted nutrition facts table with benchmark classifications.
  - Declared ingredients list and explainable legal reasoning narrative.
  - Statutory and medical disclaimer statement.
- **Outputs**: Auto-saved into the `reports/` directory.

### 3.3 Regulatory Complaint Manager (`src/complaint_manager.py`)
- **Standardized Statutory Structure**: Formats audit evidence into formal complaint dossiers ready for submission to regulatory portals:
  - Food Safety and Standards Authority of India (FSSAI) National Consumer Portal.
  - National Consumer Helpline (NCH), Ministry of Consumer Affairs.
  - State Food Safety Commissionerates.
- **Unique Tracking Identifier**: Automatically generates unique tracking codes:  
  `COMP-FSSAI-YYYYMMDD-XXXXXX`.
- **Dossier Payload**:
  - Target product details (Name, Net Qty, FSSAI License, Batch, Dates).
  - Overall severity rating (`Critical / High Priority`, `Medium Priority`, `Routine Review`).
  - Total violations and missing mandatory declarations with statutory clause citations.
  - Public health hazards (high nutrients, restricted additives, demographic contraindications).
  - Audit evidence summary (declared claims vs actual ingredients).
  - Formal complaint narrative combining legal findings and optional consumer remarks.
- **Outputs**: Archived locally as formatted JSON files in `complaints/`.

---

## 4. Error Handling & Robustness

The Part 8 implementation includes comprehensive defensive mechanisms:
1. **OCR Failure / No Image Provided**:
   - Throws a descriptive `ValueError` with clear actionable advice: `"OCR could not detect readable text from the provided image(s). Please try a clearer photo."`
   - UI warns the user with an intuitive alert without crashing the session.
2. **Missing Label Fields**:
   - Both `ReportGenerator` and `ComplaintManager` handle empty strings, `None`, or missing dictionaries gracefully by substituting `"Not Declared"` or `"Not Available"`.
   - Empty violations lists generate positive compliance notices rather than broken tables.
3. **Dual Surface Fallback**:
   - If adaptive thresholding renders a low-contrast image too stark, the engine falls back to the original image before proceeding to entity parsing.
4. **Protobuf Compatibility**:
   - Enforces `PROTOCOL_BUFFERS_PYTHON_IMPLEMENTATION=python` and pre-loads `torch` before `paddleocr` to prevent Windows DLL symbol collision (`WinError 127 in shm.dll`).

---

## 5. Execution & Verification Guide

### 5.1 Launching the Unified Streamlit Dashboard
```powershell
cd "d:\projects\FY project\LabelLens"

# Option A: Run complete integrated Streamlit application
streamlit run app.py

# Option B: Run via dedicated dashboard launcher
streamlit run run_dashboard.py
```
Open `http://localhost:8501` in your browser:
1. In the sidebar, pick a benchmark product (e.g. `02_potato_chips_lays.png`) or upload front and back packaging photos.
2. Click **"🚀 Run Complete Food Label Audit"**.
3. Watch the progress bar complete the 5-step analysis in real time.
4. Review the traffic-light compliance badge, detected violations, health hazard card, and searchable ingredient table.
5. Click **"📑 Generate Full PDF Audit Report"** and download the publication-grade PDF.
6. Enter optional remarks and click **"📝 Prepare & Archive Official Complaint"** to archive a formal complaint in `complaints/`.

### 5.2 Running the Automated Test Suites
Execute the Part 8 dashboard test suite:
```powershell
.\venv\Scripts\python.exe tests/test_dashboard.py
```
**Test Results:**
```
Ran 6 tests in 1.889s ... OK (100% Pass)
```

Execute the complete cross-system test harness (Parts 6, 7, and 8):
```powershell
.\venv\Scripts\python.exe -m unittest discover tests
```
**Combined Benchmark:**
```
Ran 20 tests in 2.233s ... OK (100% Pass)
```

---

## 6. Deliverables Verification Checklist

- [x] Streamlit dashboard created: [`src/dashboard.py`](file:///d:/projects/FY%20project/LabelLens/src/dashboard.py) with all 8 main sections and dual-image upload.
- [x] Application launcher created: [`run_dashboard.py`](file:///d:/projects/FY%20project/LabelLens/run_dashboard.py).
- [x] Professional PDF report generator created: [`src/report_generator.py`](file:///d:/projects/FY%20project/LabelLens/src/report_generator.py) using ReportLab with `NumberedCanvas` and logo integration.
- [x] Regulatory complaint manager created: [`src/complaint_manager.py`](file:///d:/projects/FY%20project/LabelLens/src/complaint_manager.py) with unique ID generation and local JSON archiving.
- [x] Brand logo generated: [`assets/logo.png`](file:///d:/projects/FY%20project/LabelLens/assets/logo.png).
- [x] Folders established: `reports/` and `complaints/`.
- [x] Master Streamlit app updated: [`app.py`](file:///d:/projects/FY%20project/LabelLens/app.py) integrating the Part 8 dashboard in Tab 1 and archiving PDF/complaints in Tab 5.
- [x] Automated test suite created: [`tests/test_dashboard.py`](file:///d:/projects/FY%20project/LabelLens/tests/test_dashboard.py) (6/6 tests passing).
- [x] `requirements.txt` updated with `reportlab>=4.0.0`.
- [x] Strict scope boundary maintained: completed Part 8 without implementing deployment, cloud hosting, email/WhatsApp transmission, or authentication.

