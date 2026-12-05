# LabelLens — Part 9: Regulatory Complaint Management, Email & WhatsApp Integration Guide

---

## 1. Executive Summary & Purpose

**LabelLens – AI Powered Food Label Auditor** transforms food safety enforcement from a slow, manual inspection process into an automated, evidence-grounded workflow. While **Parts 1–8** built the end-to-end diagnostic pipeline—spanning computer vision preprocessing, OCR extraction, NLP parsing, semantic ChromaDB retrieval, LLM compliance reasoning, clinical health profiling, and ReportLab PDF reporting—**Part 9: Complaint Management, Email & WhatsApp Integration** delivers the **enforcement and action bridge**.

Part 9 empowers consumers, food safety auditors, and regulatory inspectors to convert raw algorithmic findings into **statutorily formatted legal complaints**, export them in four standardized formats (PDF, JSON, CSV, TXT), dispatch formal notices via **SMTP Email** directly to regulatory bodies, and broadcast instant safety alerts via **WhatsApp Click-to-Chat**.

```
Packaged Food Image
        │
        ▼
Computer Vision & PaddleOCR
        │
        ▼
Structured JSON & Entity Parser
        │
        ▼
ChromaDB Semantic Retrieval (FSSAI Gazettes)
        │
        ▼
AI Compliance Engine (Llama 3.1 / Qwen 2.5 / Grounded Rules)
        │
        ▼
Health Risk & Demographic Profiling Engine
        │
        ▼
ReportLab PDF Generation & Audit Dossier
        │
        ▼
================================================================================
PART 9: REGULATORY COMPLAINT & COMMUNICATION CENTER
================================================================================
        ├────────► Formal Statutory Complaint Object (COMP-FSSAI-YYYYMMDD-XXXXXX)
        │
        ├────────► Multi-Format Export Center (complaints/exports/)
        │           ├── PDF : Publication-quality audit report
        │           ├── JSON: Machine-readable evidence payload
        │           ├── CSV : Tabular summary of violations & nutrient risks
        │           └── TXT : Formal legal complaint letter
        │
        ├────────► SMTP Email Transmitter (src/email_service.py)
        │           ├── Gmail, Outlook, Custom SMTP profiles
        │           ├── Dual PDF & JSON evidence attachments
        │           └── Draft inspection & secure .env authentication
        │
        ├────────► WhatsApp Click-to-Chat Alert Engine (src/whatsapp_service.py)
        │           ├── Concise, emoji-rich Markdown alerts (<= 1000 chars)
        │           ├── Web Click-to-Chat (web.whatsapp.com/send)
        │           └── Mobile deep links (wa.me / api.whatsapp.com)
        │
        └────────► Persistent SQLite History Log (database/complaints.db)
                    ├── Lifecycle state tracking (Draft, Submitted, Resolved)
                    └── Statistical summaries & payload retrieval
```

---

## 2. Directory & Component Architecture

Part 9 introduces specialized, modular components designed strictly within the local environment boundary:

```text
LabelLens/
├── complaints/
│   ├── exports/                   # Exported PDF, JSON, CSV, TXT files
│   ├── history/                   # Local archived JSON payloads
│   └── reports/                   # Dedicated complaint PDFs
├── database/
│   └── complaints.db              # Persistent SQLite complaint repository
├── docs/
│   └── part9_complaint_and_communication_guide.md
├── src/
│   ├── complaint_generator.py     # Complaint compiler & template renderer
│   ├── export_manager.py          # 4-way multi-format exporter
│   ├── email_service.py           # SMTP client, MIME packaging & drafts
│   ├── whatsapp_service.py        # Click-to-Chat builder & URL encoder
│   ├── history_manager.py         # SQLite CRUD & statistics manager
│   └── complaint_center_view.py   # Dedicated Streamlit UI view for Part 9
├── templates/
│   ├── complaint_template.txt     # Formal statutory complaint letter
│   ├── email_template.txt         # Pre-configured regulatory email draft
│   └── whatsapp_template.txt      # High-impact WhatsApp alert text
├── tests/
│   └── test_complaints.py         # 22-test unit & integration suite
└── run_complaints.py              # Standalone CLI test & orchestrator
```

---

## 3. Core Modules & Technical Implementation

### 3.1 Statutory Complaint Generator (`src/complaint_generator.py`)
Compiles label details, compliance violations, health warnings, and complainant observations into a unified, legally structured **Complaint Object**.

- **Statutory Tracking ID**: Standardized identifier format:
  $$\text{COMP-FSSAI-YYYYMMDD-XXXXXX}$$
  *Example*: `COMP-FSSAI-20261031-4C0EAF`
- **Template Rendering**: Reads plaintext templates from `templates/` and safely interpolates dynamic parameters (product details, breach summaries, FSSAI gazette citations, high nutrient flags, vulnerable cohorts).
- **Severity & Status Resolution**:
  - `Critical / High Priority`: Triggered by banned additives, toxic chemicals, or severe deceptive marketing claims. Status: `Flagged for Investigation (Severe Violations)`.
  - `Medium Priority`: Triggered by missing mandatory declarations (e.g. FSSAI license, date of manufacture). Status: `Pending Regulatory Review`.
  - `Low Priority`: Compliant products verified by consumer. Status: `Consumer Verification Record`.

### 3.2 Multi-Format Export Engine (`src/export_manager.py`)
Generates and writes 4 standard formats to `complaints/exports/`:

1. **PDF (`_report.pdf`)**: Complete ReportLab audit report featuring headers, numbered canvas ("Page X of Y"), statutory tables, and color-coded risk callouts.
2. **JSON (`.json`)**: Raw, machine-readable structured payload containing full audit metadata, parsed nutrients, violation details, and communication drafts.
3. **CSV (`_summary.csv`)**: Tabular summary organized by section (`Product Info`, `Statutory Violation`, `Missing Declaration`, `Nutrient Risk`).
4. **TXT (`_letter.txt`)**: Clean plaintext legal letter formatted for direct printing, postal dispatch, or submission to the National Consumer Helpline (NCH).

### 3.3 SMTP Email Service (`src/email_service.py`)
Enables direct, authenticated transmission of regulatory complaints via standard SMTP:

- **SMTP Profiles**:
  - **Gmail**: `smtp.gmail.com:587` with TLS (requires 16-character Google App Password).
  - **Outlook / Office 365**: `smtp.office365.com:587` with TLS.
  - **Custom SMTP**: Configurable host and port via environment variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USE_TLS`).
- **Security & Privacy**: Zero hardcoded credentials. Credentials are read securely from `.env` or user UI input:
  ```ini
  SMTP_USER=auditor@gmail.com
  SMTP_PASSWORD=abcd efgh ijkl mnop
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=587
  SMTP_USE_TLS=true
  ```
- **MIME Packaging (`create_mime_message`)**: Automatically inspects and attaches PDF and JSON evidence files, detecting correct MIME types (`application/pdf`, `application/json`) and handling missing files gracefully without crashing.

### 3.4 WhatsApp Alert Service (`src/whatsapp_service.py`)
Generates high-impact, formatted WhatsApp alerts and instant Click-to-Chat deep links:

- **Brevity & Formatting**: Uses WhatsApp Markdown typography (`*bold*`, emojis, bullet points) optimized to stay well under typical URL length thresholds.
- **Click-to-Chat Deep Links**:
  - **WhatsApp Web**: `https://web.whatsapp.com/send?phone={clean_num}&text={encoded_text}`
  - **WhatsApp Mobile**: `https://wa.me/{clean_num}?text={encoded_text}`
- **Zero-Hardcoding**: Phone numbers are entirely optional. If left blank, the link opens WhatsApp in contact selector mode, allowing the user to select any contact or group.
- **Phone Sanitization**: Automatically strips spaces, hyphens, parentheses, and leading plus signs (e.g. `+91 98765-43210` $\rightarrow$ `919876543210`).

### 3.5 Persistent SQLite History Manager (`src/history_manager.py`)
Stores all complaint filings and communication statuses locally in `database/complaints.db`:

- **Schema Definition**:
  ```sql
  CREATE TABLE IF NOT EXISTS complaints (
      complaint_id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      product_name TEXT NOT NULL,
      brand TEXT,
      fssai_license TEXT,
      severity_level TEXT,
      status TEXT NOT NULL,
      violations_count INTEGER DEFAULT 0,
      export_location TEXT,
      email_status TEXT DEFAULT 'Not Sent',
      email_recipient TEXT,
      whatsapp_status TEXT DEFAULT 'Draft Prepared',
      payload_json TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
  ```
- **Indexed Access**: Indexes on `timestamp`, `product_name`, and `status` for fast sorting and filtering.
- **Connection Safety**: Uses explicit context handling with `conn.close()` in `finally:` blocks to prevent Windows file locking issues.
- **Lifecycle Tracking**: Supports updating investigation states:
  `Draft Prepared` $\rightarrow$ `Submitted to FSSAI` $\rightarrow$ `Under Active Investigation` $\rightarrow$ `Show-Cause Notice Issued` $\rightarrow$ `Resolved / Corrected`.

---

## 4. User Interface Integration

The Streamlit interface integrates Part 9 in two key locations:

### 4.1 Dedicated Tab 2: "🏛️ Regulatory Complaint & Communication Center"
- **Top Metrics Bar**: Displays live counts of Total Complaints, High Severity Alerts, Emails Dispatched, and WhatsApp Shares.
- **Target Review & Observation Form**: Inspect product metadata, modify consumer observations, and regenerate dossiers on demand.
- **4-Way Export Bar**: Instant one-click downloads for PDF, JSON, CSV, and TXT files.
- **Dual Dispatch Hub**:
  - Left column: SMTP email configurator with draft preview and direct "Dispatch Official Email via SMTP" action.
  - Right column: WhatsApp alert preview with live character count and one-click "Open in WhatsApp Web" and "Open on Mobile" buttons.
- **Interactive History Table**: Displays all previous filings with status update dropdown and full JSON record inspector.

### 4.2 Interactive Auditor Dashboard (Section 8)
- Updated Section 8 of the main auditor dashboard to provide immediate 4-format downloads, quick WhatsApp sharing, and direct SQLite persistence right after running an audit.

---

## 5. Verification & Test Suite

The test suite in [`tests/test_complaints.py`](file:///d:/projects/FY%20project/LabelLens/tests/test_complaints.py) provides 100% coverage across 22 test cases:

```bash
.\venv\Scripts\python.exe tests/test_complaints.py
```

### Test Coverage Matrix:
| Test Class | Test Case | Target Capability | Result |
| :--- | :--- | :--- | :---: |
| `TestComplaintGenerator` | `test_complaint_id_format` | Validates `COMP-FSSAI-YYYYMMDD-XXXXXX` statutory regex pattern | **PASSED** |
| `TestComplaintGenerator` | `test_generate_complaint_structure` | Validates complete data aggregation and template compilation | **PASSED** |
| `TestComplaintGenerator` | `test_complaint_generator_minimal_data` | Graceful fallback when label input is minimal or missing fields | **PASSED** |
| `TestEmailService` | `test_smtp_presets` | Verifies preset hosts/ports for Gmail, Outlook, Custom | **PASSED** |
| `TestEmailService` | `test_generate_email_draft` | Verifies subject, recipient, body, and attachment metadata | **PASSED** |
| `TestEmailService` | `test_create_mime_message_with_attachments` | Embeds real temporary PDF and JSON files into EmailMessage | **PASSED** |
| `TestEmailService` | `test_create_mime_missing_attachment_handling` | Gracefully skips missing attachment files without crashing | **PASSED** |
| `TestEmailService` | `test_send_email_mock_success` | Verifies SMTP TLS handshake, login, and message transmission | **PASSED** |
| `TestEmailService` | `test_send_email_auth_failure_handling` | Safely catches and reports `SMTPAuthenticationError` | **PASSED** |
| `TestWhatsAppService` | `test_phone_number_cleaning` | Sanitizes `+91 98765-43210` to clean international digits | **PASSED** |
| `TestWhatsAppService` | `test_generate_message` | Formats Markdown alerts with emojis, clauses, and health risks | **PASSED** |
| `TestWhatsAppService` | `test_generate_web_url` | Builds valid URL-encoded `web.whatsapp.com/send` links | **PASSED** |
| `TestWhatsAppService` | `test_generate_mobile_url` | Builds valid mobile `wa.me` deep links | **PASSED** |
| `TestExportManager` | `test_export_json` | Validates JSON file creation and schema fidelity | **PASSED** |
| `TestExportManager` | `test_export_txt` | Validates TXT legal letter creation and narrative content | **PASSED** |
| `TestExportManager` | `test_export_csv` | Validates tabular CSV output and section headers | **PASSED** |
| `TestExportManager` | `test_export_all_formats` | Verifies simultaneous generation of all 4 formats | **PASSED** |
| `TestHistoryManager` | `test_database_initialization` | Verifies SQLite tables and indices creation | **PASSED** |
| `TestHistoryManager` | `test_add_and_get_complaint` | Verifies SQLite insertion and payload parsing | **PASSED** |
| `TestHistoryManager` | `test_update_status` | Updates filing status, email status, and recipient in SQLite | **PASSED** |
| `TestHistoryManager` | `test_list_complaints_and_stats` | Lists recent complaints and computes aggregate metrics | **PASSED** |
| `TestIntegrationWorkflow` | `test_end_to_end_complaint_pipeline` | Complete end-to-end integration across all 5 modules | **PASSED** |

---

## 6. CLI Execution

To run the complaint pipeline and inspect drafts via the command line:

```bash
.\venv\Scripts\python.exe run_complaints.py
```

Output:
```text
================================================================================
   LABELLENS: REGULATORY COMPLAINT CENTER & COMMUNICATION MODULE (PART 9)
================================================================================
[*] Loading label data: outputs/result.json
[+] Loaded Compliance Verdict: Needs Review (Score: 64/100)
[+] Loaded Health Audit: High Risk (Score: 13/100)

[*] Generating official statutory complaint for 'PARLE - G GLUCOSE BISCUITS'...
[+] Complaint Dossier Created! Tracking ID: COMP-FSSAI-20261031-4C0EAF
    Severity Level : Medium Priority
    Filing Status  : Pending Regulatory Review

[*] Exporting evidence dossier into 4 standard formats (PDF, JSON, CSV, TXT)...
    - JSON : complaints/exports/COMP-FSSAI-20261031-4C0EAF.json
    - TXT  : complaints/exports/COMP-FSSAI-20261031-4C0EAF_letter.txt
    - CSV  : complaints/exports/COMP-FSSAI-20261031-4C0EAF_summary.csv
    - PDF  : complaints/exports/COMP-FSSAI-20261031-4C0EAF_report.pdf
[+] Recorded dossier into SQLite database: database/complaints.db
```

---

## 7. Next Stage Roadmap

With **Part 9** fully verified, tested, and documented, the project has completed all core functional modules:
- Part 1: Project Setup & PaddleOCR MVP
- Part 2: Image Preprocessing (OpenCV)
- Part 3: Entity Parsing & Structured JSON
- Part 4: FSSAI Knowledge Base & ChromaDB Vector Store
- Part 5: Semantic Retrieval Engine
- Part 6: AI Compliance Engine (Statutory LLM Reasoning)
- Part 7: Clinical Health Risk & Ingredient Intelligence
- Part 8: Interactive Dashboard & ReportLab PDF Reporting
- **Part 9: Complaint Management, Email & WhatsApp Integration**

The upcoming phase (**Part 10**) will focus on final deployment preparation, containerization/packaging, and comprehensive presentation assets.

