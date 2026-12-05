# LabelLens – AI Powered Food Label Auditor
## Part 9: Regulatory Complaint Management, Email & WhatsApp Integration

![LabelLens Banner](https://img.shields.io/badge/LabelLens-Part%209%20Complaint%20%26%20Communication%20Hub-blueviolet?style=for-the-badge)
![Python Version](https://img.shields.io/badge/Python-3.11-green?style=for-the-badge&logo=python)
![Streamlit](https://img.shields.io/badge/UI-Streamlit%201.32+-red?style=for-the-badge&logo=streamlit)
![ReportLab](https://img.shields.io/badge/Reporting-ReportLab%20PDF-darkblue?style=for-the-badge)
![SQLite](https://img.shields.io/badge/Database-SQLite%20History-blue?style=for-the-badge&logo=sqlite)
![Email](https://img.shields.io/badge/Dispatch-SMTP%20Email-darkred?style=for-the-badge&logo=gmail)
![WhatsApp](https://img.shields.io/badge/Alerts-WhatsApp%20Click--to--Chat-25D366?style=for-the-badge&logo=whatsapp)
![Knowledge Base](https://img.shields.io/badge/Knowledge%20Base-ChromaDB%20(2,241%20Chunks)-darkgreen?style=for-the-badge)

---

## 📌 1. Project Overview & Part 9 Scope

**LabelLens** is a final year engineering project designed to audit packaged food labels for statutory compliance, nutritional transparency, and consumer health safety.

**Scope of Part 9 (Complaint Management, Email & WhatsApp Integration):**
Following the visual and diagnostic modules (Parts 1–8), Part 9 delivers the **enforcement and action hub**. It bridges technical audits with legal accountability:
1. **Statutory Complaint Generator (`src/complaint_generator.py`)**:
   - Compiles formal legal complaint dossiers with unique tracking IDs (`COMP-FSSAI-YYYYMMDD-XXXXXX`).
   - Dynamic template interpolation from `templates/` (complaint letter, email draft, WhatsApp message).
   - Structured aggregation: Product identity, statutory breaches, FSSAI gazette citations, clinical health hazards, and consumer statements.
2. **Multi-Format Export Engine (`src/export_manager.py`)**:
   - 4-way export to `complaints/exports/`:
     - **PDF**: Publication-quality audit report via ReportLab Platypus.
     - **JSON**: Machine-readable evidence object for statutory APIs and consumer portals.
     - **CSV**: Multi-section tabular audit summary with violations and nutrient risk tiers.
     - **TXT**: Formal legal narrative letter ready for print or postal filing.
3. **SMTP Email Dispatcher (`src/email_service.py`)**:
   - Pre-configured SMTP profiles: Gmail, Outlook/Office365, and Custom SMTP.
   - Secure credential resolution via `.env` (`SMTP_USER`, `SMTP_PASSWORD`).
   - Full draft preview prior to transmission.
   - Automatic MIME packaging with dual PDF & JSON attachments and resilient error handling.
4. **WhatsApp Alert Service (`src/whatsapp_service.py`)**:
   - High-impact Markdown formatted alerts (<= 1000 characters) with bold headers and emojis.
   - Click-to-Chat deep links for WhatsApp Web (`web.whatsapp.com`) and Mobile (`wa.me` / `api.whatsapp.com`).
   - Phone sanitization and contact-selector mode (zero hardcoded phone numbers).
5. **Persistent SQLite Complaint History (`src/history_manager.py`)**:
   - Local SQLite database at `database/complaints.db`.
   - Indexed tracking by timestamp, product name, and filing status.
   - Lifecycle management (`Draft Prepared`, `Submitted to FSSAI`, `Under Active Investigation`, `Resolved`).
6. **Dedicated Streamlit UI (`src/complaint_center_view.py`)**:
   - Integrated as **Tab 2** in `app.py` and linked directly from Section 8 of the Auditor Dashboard.
   - Live metrics bar, review/edit workspace, 4 export download buttons, email transmission form, and WhatsApp deep links.
7. **Comprehensive Automated Test Suite (`tests/test_complaints.py`)**:
   - 22 automated tests covering template rendering, SMTP drafts/auth, WhatsApp URLs, exports, and SQLite CRUD.
   - 100% pass rate across the full project test suite (42/42 tests passing).

---

### Complete System Workflow (Parts 1–9)

```
User Uploads Packaging Photos (Front & Back)
                  │
                  ▼
   [Part 2] Modular OpenCV Preprocessing
   (Resize, Deskew, Bilateral Denoise, CLAHE, Sharpen, Adaptive Threshold)
                  │
                  ▼
   [Part 1] PaddleOCR Deep Learning Engine
   (Dual-Surface Detection DBNet + Recognition SVTR)
                  │
                  ▼
   [Part 3] Information Extraction & Entity Parsing
   (Ingredients, INS Additives, Nutrition Facts, Claims, Dates, FSSAI Lic)
                  │
                  ▼
   [Part 5] ChromaDB Semantic RAG Retrieval Engine
   (Sub-30ms Cosine Search over 2,241 Statutory Gazette Chunks)
                  │
                  ▼
   [Part 6] Dual-Engine AI Compliance Reasoner
   (Ollama Qwen 2.5/Llama 3.1 + Grounded Statutory Prohibitions Engine)
                  │
                  ▼
   [Part 7] Physiological Health Risk & Additive Engine
   (FSSAI/WHO Thresholds, 9 Demographic Cohort Contraindications)
                  │
                  ▼
   [Part 8] Interactive Auditor Dashboard & PDF Dossier
   (Traffic Light Status, ReportLab Multi-Page PDF Generation)
                  │
                  ▼
================================================================================
PART 9: REGULATORY COMPLAINT & COMMUNICATION CENTER
================================================================================
   ├────────► Complaint Formulation (`src/complaint_generator.py`)
   │           - Tracking ID: COMP-FSSAI-YYYYMMDD-XXXXXX
   │           - Templates: complaint_template.txt, email_template.txt, whatsapp_template.txt
   │
   ├────────► Multi-Format Export Center (`src/export_manager.py`)
   │           - PDF Report, JSON Evidence, CSV Tabular Summary, TXT Legal Letter
   │
   ├────────► SMTP Email Transmitter (`src/email_service.py`)
   │           - Gmail / Outlook / Custom SMTP with Dual PDF + JSON Attachments
   │
   ├────────► WhatsApp Alert Generator (`src/whatsapp_service.py`)
   │           - Click-to-Chat Deep Links for Web & Mobile
   │
   └────────► Persistent SQLite History Log (`src/history_manager.py`)
               - Stored at database/complaints.db with Status Lifecycle Tracking
```

---

## 📂 2. Project Folder Structure

```
LabelLens/
│
├── app.py                      # Master Streamlit App (6-Tab Integrated Architecture)
├── run_dashboard.py            # Streamlit Dashboard Runner
├── run_complaints.py           # CLI Complaint & Communication Orchestrator
├── requirements.txt            # Project Dependencies
├── README.md                   # System Architecture & Documentation
│
├── assets/                     # Corporate Branding & Graphics
│   └── logo.png                # Official LabelLens High-Res Logo
│
├── complaints/                 # Regulatory Complaints Directory
│   ├── exports/                # Exported PDF, JSON, CSV, TXT Dossiers
│   ├── history/                # Complaint Archives
│   └── reports/                # Audit Report Copies
│
├── database/                   # Persistent Databases
│   ├── chromadb/               # ChromaDB Vector Knowledge Base (2,241 Chunks)
│   └── complaints.db           # SQLite Complaint History & Lifecycle Database
│
├── data/                       # Statutory Data Sources
│   ├── fssai/                  # Official FSSAI PDF Regulations
│   ├── health_rules.json       # Clinical Hazard & Demographic Thresholds
│   ├── ins_database.json       # 150+ INS Additive Toxicity Profiles
│   └── ingredients.csv         # Standardized Ingredient Lexicon
│
├── docs/                       # Technical Specification Guides (Parts 1–9)
│   ├── part1_guide.md
│   ├── part2_preprocessing_guide.md
│   ├── part3_parser_guide.md
│   ├── part4_knowledge_base_guide.md
│   ├── part5_rag_retrieval_guide.md
│   ├── part6_compliance_engine_guide.md
│   ├── part7_health_analysis_guide.md
│   ├── part8_dashboard_guide.md
│   └── part9_complaint_and_communication_guide.md
│
├── src/                        # Modular Source Code
│   ├── preprocessing.py        # Part 2: Vision Pipeline
│   ├── ocr.py                  # Part 1: PaddleOCR Engine
│   ├── parser.py               # Part 3: Entity Extraction
│   ├── vector_store.py         # Part 4: ChromaDB Client
│   ├── retriever.py            # Part 5: Dense RAG Retriever
│   ├── compliance_engine.py    # Part 6: Compliance Reasoner
│   ├── health_engine.py        # Part 7: Health Analysis
│   ├── report_generator.py     # Part 8: ReportLab PDF Generator
│   ├── dashboard.py            # Part 8: Interactive Dashboard
│   ├── complaint_generator.py  # Part 9: Statutory Complaint Compiler
│   ├── export_manager.py       # Part 9: 4-Way Multi-Format Exporter
│   ├── email_service.py        # Part 9: SMTP Email Transmitter
│   ├── whatsapp_service.py     # Part 9: WhatsApp Click-to-Chat Service
│   ├── history_manager.py      # Part 9: SQLite History Repository
│   └── complaint_center_view.py# Part 9: Streamlit Complaint Center UI
│
├── templates/                  # Statutory & Communication Templates
│   ├── complaint_template.txt  # Formal Statutory Complaint Letter
│   ├── email_template.txt      # Regulatory Email Draft
│   └── whatsapp_template.txt   # High-Impact WhatsApp Alert
│
└── tests/                      # Automated Test Suites (42 Tests Total)
    ├── test_compliance.py      # Part 6 Tests (7 tests)
    ├── test_health.py          # Part 7 Tests (7 tests)
    ├── test_dashboard.py       # Part 8 Tests (6 tests)
    └── test_complaints.py      # Part 9 Tests (22 tests)
```

---

## 🚀 3. Quick Start & Execution

### 3.1 Setup Environment

```bash
# Activate virtual environment
.\venv\Scripts\Activate.ps1

# Install / verify dependencies
pip install -r requirements.txt
```

### 3.2 Configure SMTP (Optional for Email Dispatch)
Create a `.env` file in the root directory:
```ini
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=abcd efgh ijkl mnop
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USE_TLS=true
```

### 3.3 Launch Master Streamlit Application
```bash
streamlit run app.py
```
Open your browser at `http://localhost:8501`. Navigate to:
- **Tab 1: 🖥️ Interactive Auditor Dashboard** (Full audit analysis and quick exports).
- **Tab 2: 🏛️ Regulatory Complaint & Communication Center** (Full Part 9 complaint management, multi-format downloads, email transmission, WhatsApp alerts, and SQLite history).

### 3.4 CLI Complaint Runner
```bash
python run_complaints.py
```

---

## 🧪 4. Automated Test Verification

All 42 tests across the complete system pass with 100% fidelity:

```bash
# Run Part 9 Complaint & Communication Test Suite (22 tests)
.\venv\Scripts\python.exe tests/test_complaints.py

# Run Part 8 Dashboard & Reporting Test Suite (6 tests)
.\venv\Scripts\python.exe tests/test_dashboard.py

# Run Part 7 Health Analysis Test Suite (7 tests)
.\venv\Scripts\python.exe tests/test_health.py

# Run Part 6 Compliance Engine Test Suite (7 tests)
.\venv\Scripts\python.exe tests/test_compliance.py
```

---

## ✅ 5. Part 9 Completion Checklist

- [x] Template files created: `templates/complaint_template.txt`, `templates/email_template.txt`, `templates/whatsapp_template.txt`.
- [x] Storage directories created: `complaints/exports/`, `complaints/history/`, `complaints/reports/`.
- [x] Complaint generator built: [`src/complaint_generator.py`](file:///d:/projects/FY%20project/LabelLens/src/complaint_generator.py) with unique ID generation and template compilation.
- [x] Multi-format exporter built: [`src/export_manager.py`](file:///d:/projects/FY%20project/LabelLens/src/export_manager.py) (PDF, JSON, CSV, TXT).
- [x] SMTP email service built: [`src/email_service.py`](file:///d:/projects/FY%20project/LabelLens/src/email_service.py) with Gmail/Outlook/Custom presets, draft generation, and dual attachments.
- [x] WhatsApp alert service built: [`src/whatsapp_service.py`](file:///d:/projects/FY%20project/LabelLens/src/whatsapp_service.py) with Web and Mobile Click-to-Chat deep links.
- [x] SQLite history manager built: [`src/history_manager.py`](file:///d:/projects/FY%20project/LabelLens/src/history_manager.py) (`database/complaints.db`) with status lifecycle tracking.
- [x] CLI runner created: [`run_complaints.py`](file:///d:/projects/FY%20project/LabelLens/run_complaints.py).
- [x] Streamlit Complaint Center built: [`src/complaint_center_view.py`](file:///d:/projects/FY%20project/LabelLens/src/complaint_center_view.py) integrated into `app.py` and `src/dashboard.py`.
- [x] Comprehensive test suite created: [`tests/test_complaints.py`](file:///d:/projects/FY%20project/LabelLens/tests/test_complaints.py) (22/22 tests passing).
- [x] Full test suite passing across all parts: 42/42 tests passing.
- [x] Technical guide created: [`docs/part9_complaint_and_communication_guide.md`](file:///d:/projects/FY%20project/LabelLens/docs/part9_complaint_and_communication_guide.md).
- [x] Strict scope boundary maintained: completed Part 9 without implementing cloud deployment, Docker, or payment infrastructure (deferred to Part 10).
