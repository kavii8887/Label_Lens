# LabelLens – Part 6: AI Compliance Engine & Explainable Statutory Analysis Guide

## 1. Executive Summary & Objective

**Part 6** represents the core intelligence layer of **LabelLens – AI Powered Food Label Auditor**.  
Prior to Part 6, the system extracted structured food packaging entities via PaddleOCR and regex parsing (Part 1–3) and semantically retrieved relevant official FSSAI gazette regulations via ChromaDB and dense embeddings (Part 4–5). 

In **Part 6**, LabelLens transitions into an **AI-powered auditor**: it evaluates the extracted food label against the retrieved statutory evidence, performs legal and regulatory reasoning, and outputs an explainable, structured compliance determination with quantitative scoring, specific clause citations, violation severities, and mandatory field audits.

---

## 2. System Architecture: Dual-Engine Design

To guarantee continuous availability and testing reliability regardless of GPU hardware or local Ollama daemon state, the compliance engine features an **enterprise dual-engine architecture**:

```
                      +----------------------------------+
                      |     Extracted Label Data         |
                      |   (JSON from Part 3 Parser)      |
                      +-----------------+----------------+
                                        |
                                        v
                      +-----------------+----------------+
                      |  Retrieved FSSAI Regulations     |
                      |   (ChromaDB RAG Chunks Part 5)   |
                      +-----------------+----------------+
                                        |
                                        v
                      +-----------------+----------------+
                      |      PromptBuilder Module        |
                      |  - Zero-Hallucination System     |
                      |  - Structured Entity Context     |
                      |  - FSSAI Clause Context          |
                      +-----------------+----------------+
                                        |
                 +----------------------+----------------------+
                 |                                             |
       [Ollama Server Online]                        [Ollama Offline/Standby]
                 |                                             |
                 v                                             v
  +-------------------------------+             +-------------------------------+
  |   Local LLM Inference Engine  |             |  Grounded Statutory Evaluator |
  |  (Qwen 2.5 / Llama 3.1)       |             |  - Deterministic FSSAI rules  |
  |  - JSON schema enforcement    |             |  - Claims contradiction audit |
  |  - Deep semantic reasoning    |             |  - Zero-hallucination guarantee|
  +---------------+---------------+             +---------------+---------------+
                  |                                             |
                  +---------------------+-----------------------+
                                        |
                                        v
                      +-----------------+----------------+
                      |     Pydantic v2 Validation       |
                      |   (ComplianceResult Schema)      |
                      +-----------------+----------------+
                                        |
                                        v
                      +-----------------+----------------+
                      |   Explainable Compliance Report  |
                      | - Status & Score (0-100)         |
                      | - Violations & Severities        |
                      | - Matched Rules & Missing Fields |
                      | - Statutory Legal Reasoning      |
                      +----------------------------------+
```

### Path 1: Primary Local LLM Inference (Ollama)
- Direct HTTP REST integration with `http://localhost:11434/api/generate`.
- Supports state-of-the-art open-source LLMs (`qwen2.5:latest`, `llama3.1:latest`).
- Strict JSON output mode (`format="json"`), zero temperature (`temperature=0.0`), and context window configuration.
- Robust JSON sanitization stripping markdown code fences (`clean_llm_json()`).

### Path 2: Resilient Grounded Statutory Evaluator
- Fully deterministic statutory reasoning engine executing FSSAI gazette rules directly.
- Cross-references 8 statutory categories:
  1. **14-Digit FSSAI License Number**: Validates digit count and format under *Regulation 5(4)(c)*.
  2. **Dietary Symbol**: Verifies presence of mandatory green circle or brown triangle (*Regulation 5(4)(a)*).
  3. **Date Coding & Lot Identification**: Audits Manufacturing Date, Expiry Date / Best Before, and Batch Number (*Regulation 5(5)*).
  4. **Net Quantity Declaration**: Confirms metric declarations (g, kg, ml, l) under Legal Metrology & FSSAI *Clause 5(3)*.
  5. **Claims Contradiction Engine**: Flags deceptive front-of-pack claims:
     - *"No Added Preservatives"* contradicted by chemical preservatives (`INS 200–223`, `INS 282`) under *Advertising and Claims Regulations Clause 6(3)*.
     - *"100% Natural"* contradicted by synthetic additives under *Schedule V*.
  6. **Nutritional Disclosures**: Audits mandatory declaration of Trans Fat and Added Sugars under *Regulation 5(2)*.
  7. **Food Category & Permitted Additives**: Evaluates category codes against Appendix A and Appendix C.

---

## 3. Pydantic Validation Schemas (`src/compliance_models.py`)

All outputs are rigorously validated against strict Pydantic v2 models before serialization:

| Model | Key Fields | Description |
| :--- | :--- | :--- |
| **`Violation`** | `issue`, `severity` (`High`/`Medium`/`Low`), `clause`, `regulation_source` | Statutory breach detected on the food packaging. |
| **`ComplianceWarning`** | `message`, `category` (`Label Clarity`/`Omission`/`Discrepancy`/`Format`/`General`) | Advisory or cautionary labelling concern. |
| **`MatchedRule`** | `rule_name`, `clause_citation`, `statutory_requirement`, `compliance_status` | Official FSSAI standard evaluated against label. |
| **`MissingField`** | `field_name`, `statutory_requirement`, `importance` (`Mandatory`/`Recommended`) | Omitted packaging element mandated by law. |
| **`ComplianceResult`** | `status`, `score` (0–100), `violations`, `warnings`, `matched_rules`, `missing_information`, `reasoning`, `confidence`, `model_used`, `audit_timestamp` | Complete structured executive audit payload. |

---

## 4. Prompt Engineering & Zero-Hallucination Safeguards (`src/prompt_builder.py`)

### 4.1 System Instruction
The system prompt explicitly constrains the model to **statutory evidence only**:
```text
You are LabelLens, an authoritative senior regulatory food safety auditor specializing in
Food Safety and Standards Authority of India (FSSAI) regulations.

CRITICAL ZERO-HALLUCINATION AUDITING RULES:
1. ONLY evaluate claims, ingredients, and disclosures using the provided FSSAI regulations.
2. DO NOT fabricate regulations, clause numbers, or permitted maximum residual limits.
3. Every detected violation MUST cite the exact clause and source document name.
4. If a claim on the packaging contradicts the ingredient list, flag it as High Severity.
5. Return ONLY a valid JSON object matching the requested schema.
```

### 4.2 Entity Formatting & Context Truncation
- Structured entity summaries (`format_label_for_prompt()`) format product information, licenses, dates, ingredients, INS codes, claims, allergens, and the nutrition facts table into a clean, markdown-delimited document.
- Retrieved regulatory clauses (`format_regulations_for_prompt()`) deduplicate overlapping chunks by ID and prioritize highest-relevance statutory provisions, preventing context-window exhaustion.

---

## 5. Quantitative Compliance Scoring Rubric

The audit calculates a normalized score from **0 (Total Breach)** to **100 (Fully Compliant)**:

$$\text{Final Score} = \max\left(10, \min\left(100, 100 - \sum \text{Deductions}\right)\right)$$

| Finding Category | Severity / Importance | Score Penalty |
| :--- | :--- | :--- |
| **Regulatory Violation** | `High` (Misleading claim, banned additive) | **-25 points** |
| **Regulatory Violation** | `Medium` (Invalid license format, missing allergen) | **-15 points** |
| **Regulatory Violation** | `Low` (Minor formatting or font discrepancy) | **-5 points** |
| **Missing Declaration** | `Mandatory` (FSSAI Lic, Veg Symbol, Mfg Date, Expiry) | **-8 points** per field |
| **Missing Declaration** | `Recommended` (Storage conditions, serving size) | **-3 points** per field |
| **Compliance Advisory** | `Warning` (Omission, borderline phrasing) | **-4 points** per advisory |

### Statutory Status Determination
- **🟢 Compliant**: Score $\ge 85$, 0 High Severity Violations, 0 Missing Mandatory Fields.
- **🟡 Needs Review**: Score $55 \le \text{Score} < 85$, or missing mandatory declarations without severe legal prohibitions.
- **🔴 Potentially Non-Compliant**: Any `High Severity` violation (e.g. deceptive claim) or Score $< 55$.

---

## 6. Execution & Verification

### 6.1 Running the End-to-End CLI Analysis
```bash
# Run audit using parsed result.json and cached RAG retrievals
python run_analysis.py --use-cache

# Run audit on custom parsed JSON file
python run_analysis.py --input outputs/parsed/02_potato_chips_lays.json --model qwen2.5
```

### 6.2 Running the Test Suite
The compliance engine includes a comprehensive test suite in `tests/test_compliance.py`:
```bash
python tests/test_compliance.py
```

**Test Coverage Summary:**
- `test_case_1_fully_compliant_label`: Verifies organic bread with full declarations returns `Compliant` (Score $\ge 85$).
- `test_case_2_needs_review_missing_mandatory_declarations`: Verifies missing FSSAI license and dates flags `Needs Review`.
- `test_case_3_non_compliant_contradictory_preservative_claim`: Verifies `"No Added Preservatives"` with `INS 211` flags `Potentially Non-Compliant` (High severity violation under *Clause 6(3)*).
- `test_case_4_non_compliant_misleading_natural_claim`: Verifies `"100% Natural"` with artificial dyes flags High severity violation under *Schedule V*.
- `test_case_5_resilience_and_edge_cases`: Verifies empty inputs `{}` and minimal payloads do not crash the engine.
- `test_case_6_pydantic_schema_serialization`: Verifies two-way JSON serialization roundtrip with Pydantic v2.
- `test_case_7_prompt_builder`: Verifies prompt construction and zero-hallucination constraint injection.

**Result:** `Ran 7 tests in 0.823s ... OK`.

### 6.3 Interactive Streamlit Interface
Launch the web interface:
```bash
streamlit run app.py
```
- Navigate to **Tab 1: End-to-End Extraction & RAG Retrieval**.
- Run Image Preprocessing → PaddleOCR → Parser → RAG Retrieval.
- Click **"⚖️ Run AI Compliance Audit"** in Section 6.
- Inspect the visual verdict card, metrics row, violation badges, matched rules table, missing field checklists, and the grounded legal reasoning narrative.
- Download `compliance_report.json` directly from the UI.
- View archived reports in **Tab 4: System Benchmark Logs**.

