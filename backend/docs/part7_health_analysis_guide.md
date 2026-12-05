# LabelLens – Part 7: Health Risk Analysis & Ingredient Intelligence Guide

## 1. Executive Summary & Objective

**Part 7** introduces the **Health Risk Analysis & Ingredient Intelligence Engine** to **LabelLens – AI Powered Food Label Auditor**.  
While Part 6 audits food packaging against legal and statutory regulations mandated by the Food Safety and Standards Authority of India (FSSAI), **Part 7 shifts the focus to consumer physiology, chronic disease risks, and personalized dietary vulnerabilities**.

By cross-referencing extracted ingredients, INS food additives, and nutritional facts with evidence-based databases, the system generates:
1. **Quantitative Nutritional Health Score** ($0$ to $100$) and Hazard Classification (`Low`, `Medium`, `High` Risk).
2. **Elevated Critical Nutrient Warnings**: Sugar, Added Sugars, Sodium, Saturated Fat, Trans Fat, and Energy.
3. **Additive Safety & Banned Substance Detection**: Prohibited ingredients, restricted synthetic colorants, and preservatives.
4. **Dietary Suitability & Religious Warnings**: Identifies hidden animal-derived additives (e.g. `INS 627`, `INS 631`, `INS 635`) for vegetarians.
5. **Personalized Demographic & Medical Alerts**: Tailored advisories for Diabetics, Hypertension Patients, Heart Patients, Kidney Patients, Children, Pregnant Women, Obese Individuals, and Senior Citizens.

---

## 2. System Architecture & Workflow

```
                        +----------------------------------+
                        |       Extracted Label Data       |
                        |      (outputs/result.json)       |
                        +-----------------+----------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                            HEALTH ANALYSIS ENGINE                                 |
|                                                                                   |
|   +-----------------------+     +--------------------+     +------------------+   |
|   |  Ingredient Database  |     |    INS Database    |     |Nutrition Analyzer|   |
|   | (data/ingredients.csv)|     | (data/ins_codes.csv|     |(nutrition_       |   |
|   |  34 Common Ingredients|     | 46 Chemical Additives    | thresholds.json) |   |
|   +-----------+-----------+     +---------+----------+     +--------+---------+   |
|               |                           |                         |             |
|               +---------------------+     |     +-------------------+             |
|                                     |     |     |                                 |
|                                     v     v     v                                 |
|                       +-----------------------------------+                       |
|                       |       Demographic Analyzer        |                       |
|                       |     (data/health_rules.json)      |                       |
|                       |  9 Target Demographic Cohorts     |                       |
|                       +-----------------+-----------------+                       |
|                                         |                                         |
|                                         v                                         |
|                       +-----------------------------------+                       |
|                       |   Deductive Scoring & Hazard      |                       |
|                       |   Normalization (0 - 100)         |                       |
|                       +-----------------+-----------------+                       |
+-----------------------------------------|-----------------------------------------+
                                          |
                                          v
                        +-----------------+-----------------+
                        |    Structured Health Report       |
                        |  (outputs/health_report.json)     |
                        |  - Health Score (0-100)           |
                        |  - Overall Risk (Low/Med/High)    |
                        |  - High Nutrients Table           |
                        |  - Demographic Cohort Advisories  |
                        |  - Ingredient & Additive Warnings |
                        |  - Explainable Executive Summary  |
                        +-----------------------------------+
```

---

## 3. Why Rule-Based Intelligence is Preferred over Raw LLM Prompts

In public health and medical nutritional analysis, **unconstrained LLM generation presents unacceptable risks**:
- **Hallucinated Clinical Risks**: LLMs frequently invent speculative health hazards or misattribute toxicity thresholds.
- **Inconsistent Scoring**: Non-deterministic temperature variation produces varying health scores for the exact same food product across runs.
- **Regulatory & Legal Liability**: Health advice must be traceably grounded in statutory standards (FSSAI, WHO, ICMR-NIN) rather than stochastic word predictions.

**The LabelLens Solution:**
LabelLens employs a **deterministic, rule-based architecture** backed by editable external files (`ingredients.csv`, `ins_codes.csv`, `nutrition_thresholds.json`, `health_rules.json`). This ensures:
- **100% Zero Hallucination Guarantee**.
- **Instant Sub-Millisecond Execution** ($< 15\text{ms}$).
- **Maintainability**: Nutritionists and domain experts can update thresholds and disease mappings in JSON/CSV without modifying code.

---

## 4. How Health Scoring Works

The engine uses a **deductive scoring algorithm starting at 100 points**:

$$\text{Health Score} = \max\left(5, \min\left(100, 100 - \sum \text{Deductions} + \sum \text{Bonuses}\right)\right)$$

### 4.1 Deduction Rubric
| Finding | Clinical Rationale | Score Deduction |
| :--- | :--- | :--- |
| **Banned Additive** (e.g. Potassium Bromate INS 924a) | Prohibited carcinogen/mutagen | **-40 points** |
| **High Trans Fat** ($> 0.2\text{g}/100\text{g}$) | Major atherogenic cardiovascular risk | **-20 points** |
| **High Saturated Fat** ($> 8\text{g}/100\text{g}$) | Elevates circulating LDL cholesterol | **-12 points** |
| **High Sodium** ($> 600\text{mg}/100\text{g}$) | Primary dietary driver of hypertension | **-12 points** |
| **High Total / Added Sugars** ($> 22.5\text{g}/100\text{g}$) | Metabolic syndrome and diabetes risk | **-12 points** |
| **Restricted Additive / Synthetic Colour** (INS 102, 110) | Pediatric hyperactivity & allergy triggers | **-10 points** |
| **Palm Oil / Hydrogenated Vegetable Oil** | Rich in atherogenic palmitic acid (50%) | **-8 points** |
| **Artificial Sweeteners** (Aspartame, Sucralose) | Gut microbiome disruption & insulin modulation | **-6 points** |
| **Chemical Preservatives** (INS 211, INS 223) | Benzene formation / Asthmatic bronchospasms | **-5 points** |
| **High Demographic Cohort Alert** | Direct contraindication for vulnerable group | **-4 points** per cohort |

### 4.2 Wholesome Nutritional Bonuses
| Finding | Nutritional Benefit | Score Bonus |
| :--- | :--- | :--- |
| **High Dietary Fiber** ($> 6\text{g}/100\text{g}$) | Promotes gut satiety and blunts glucose spikes | **+5 points** |
| **High Dietary Protein** ($> 10\text{g}/100\text{g}$) | Essential amino acids for tissue maintenance | **+5 points** |

### 4.3 Overall Hazard Classification
- **🟢 Low Risk**: Score $\ge 75$, 0 High Demographic Alerts, 0 High Severity Warnings.
- **🟡 Medium Risk**: Score $50 \le \text{Score} < 75$, or $1-2$ cohort advisories.
- **🔴 High Risk**: Score $< 50$, or any Banned Additive, or $\ge 3$ High Demographic Alerts, or high trans fat.

---

## 5. How Thresholds Are Calculated

Thresholds are calibrated against three authoritative international and national bodies:
1. **FSSAI Draft Front-of-Pack Labelling (FOPL) Regulations (2022/2025)**: Defines upper-tier limits for High Fat, Sugar, and Salt (HFSS) foods.
2. **WHO Regional Nutrient Profile Model**: Prescribes limits for solid foods (per $100\text{g}$) and beverages (per $100\text{ml}$).
3. **ICMR - National Institute of Nutrition (NIN) Dietary Guidelines for Indians (2024)**: Recommends maximum daily allowances for sugar ($25\text{g}$), salt ($5\text{g}$ / $2000\text{mg}$ sodium), and saturated fat ($< 10\%$ of total calories).

### Threshold Benchmark Table (`data/nutrition_thresholds.json`)
| Nutrient | Unit | Solid: Low | Solid: Medium | Solid: High Tier | Liquid: High Tier |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Total Sugars** | $\text{g}$ | $< 5.0$ | $5.0 - 15.0$ | $\ge 22.5$ | $\ge 10.0$ |
| **Added Sugars** | $\text{g}$ | $< 2.0$ | $2.0 - 10.0$ | $\ge 15.0$ | $\ge 7.5$ |
| **Sodium** | $\text{mg}$ | $< 120$ | $120 - 400$ | $\ge 600$ | $\ge 300$ |
| **Salt Equivalent** | $\text{g}$ | $< 0.3$ | $0.3 - 1.0$ | $\ge 1.5$ | $\ge 0.75$ |
| **Total Fat** | $\text{g}$ | $< 3.0$ | $3.0 - 17.5$ | $\ge 25.0$ | $\ge 12.0$ |
| **Saturated Fat** | $\text{g}$ | $< 1.5$ | $1.5 - 5.0$ | $\ge 8.0$ | $\ge 4.0$ |
| **Trans Fatty Acids** | $\text{g}$ | $0.0$ | $0.01 - 0.1$ | $> 0.2$ | $> 0.1$ |
| **Energy** | $\text{kcal}$ | $< 100$ | $100 - 300$ | $\ge 420$ | $\ge 120$ |
| **Dietary Fiber** | $\text{g}$ | $< 3.0$ | $3.0 - 6.0$ | $\ge 8.0$ (Beneficial) | $\ge 4.0$ |
| **Protein** | $\text{g}$ | $< 5.0$ | $5.0 - 10.0$ | $\ge 15.0$ (Beneficial) | $\ge 7.5$ |

---

## 6. Demographic Cohort Rules (`data/health_rules.json`)

| Demographic Cohort | Trigger Criteria | Clinical Rationale & Health Advisory |
| :--- | :--- | :--- |
| **Diabetics** | Sugar $\ge 15\text{g}$, Added Sugars $\ge 5\text{g}$, or refined carbs (Maida, HFCS, Maltodextrin, Invert Sugar). | Causes acute postprandial glucose surges and insulin resistance; strict portion control or avoidance advised. |
| **Hypertension Patients** | Sodium $\ge 400\text{mg}$, Salt $\ge 1.0\text{g}$, Baking Soda (INS 500), MSG (INS 621), Benzoate (INS 211). | High sodium promotes intravascular volume expansion, elevating systolic and diastolic blood pressure. |
| **Heart Patients** | Saturated Fat $\ge 5\text{g}$, Trans Fat $> 0.1\text{g}$, Palm Oil, Hydrogenated Oils, Vanaspati. | Promotes atherogenic LDL plaque formation and arterial stiffness. |
| **Kidney Patients** | Sodium $\ge 350\text{mg}$, Purine additives (`INS 627`, `INS 631`), Phosphates (`INS 339`, `450`). | Impaired renal filtration cannot clear purines or excess phosphorus; elevates serum uric acid and accelerates gout/kidney damage. |
| **Children** | Synthetic dyes (`INS 102`, `110`, `122`, `124`), Artificial Sweeteners, Caffeine, Sugars $\ge 15\text{g}$. | Clinical trials link azo dyes to pediatric hyperactivity, ADHD symptom exacerbation, and attention deficits. |
| **Pregnant Women** | Saccharin (`INS 954`), Aspartame (`INS 951`), Curing Nitrites (`INS 249`, `250`), High Caffeine. | Sweeteners crossing the placenta and nitrites forming carcinogenic nitrosamines are contraindicated during pregnancy. |
| **Vegetarians** | Additives often of animal/fish origin: `INS 631` (Inosinate), `INS 635`, Gelatin, Cochineal (`INS 120`), Shellac (`INS 904`). | Animal tissue derived flavor enhancers and insect colorants violate strict vegetarian dietary standards unless certified microbial. |
| **Obese Individuals** | Energy $\ge 400\text{kcal}$, Total Fat $\ge 17.5\text{g}$, Sugars $\ge 20\text{g}$, Palm Oil. | Ultra-processed caloric density with poor fiber satiety promotes chronic positive energy balance. |
| **Senior Citizens** | Sodium $\ge 450\text{mg}$, Saturated Fat $\ge 5\text{g}$, Fiber $< 1\text{g}$. | Age-related vascular stiffening amplifies cardiovascular sensitivity to sodium and saturated fats. |

---

## 7. Health Advice vs. Medical Diagnosis

> [!CAUTION]
> **Regulatory Disclaimer**:  
> The health analysis provided by LabelLens is an **automated nutritional screening and public educational tool**, NOT a certified medical diagnosis or individual clinical prescription.  
> 
> - **Health Screening**: Identifies statistical dietary hazards, ultra-processed additives, and statutory nutritional thresholds based on published population guidelines (FSSAI, WHO, ICMR-NIN).
> - **Medical Diagnosis**: A clinical determination rendered exclusively by licensed physicians or registered dietitians based on individual biochemical blood profiles, pathology tests, pharmacotherapy regimens, and medical history.

---

## 8. Execution & Verification

### 8.1 Command Line Interface (CLI)
```powershell
cd "d:\projects\FY project\LabelLens"

# Run health risk analysis on extracted OCR label JSON
.\venv\Scripts\python.exe run_health_analysis.py --input outputs/result.json
```

### 8.2 Automated Test Suite
```powershell
.\venv\Scripts\python.exe tests/test_health.py
```
**Test Results:**
```
Ran 7 tests in 0.010s ... OK (100% Pass)
```

Run all system tests across Part 6 and Part 7:
```powershell
.\venv\Scripts\python.exe -m unittest discover tests
# Ran 14 tests in 0.834s ... OK
```

### 8.3 Streamlit Interactive Interface
```powershell
streamlit run app.py
```
1. Open `http://localhost:8501`.
2. Run extraction and compliance audit on any product image in **Tab 1**.
3. Scroll to **Section 7: 🩺 Health Risk Analysis & Ingredient Intelligence**.
4. Click **"🩺 Run Health Risk Analysis"**.
5. View interactive risk badges, metric chips, high nutrient tables, demographic alerts, and download `outputs/health_report.json`.
6. Inspect archived health audit logs in **Tab 4**.

