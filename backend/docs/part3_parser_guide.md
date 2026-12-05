# LabelLens – Part 3: Information Extraction & Entity Parsing Guide

## 1. Overview & Objective
In Part 1, we implemented the OCR engine to extract raw text strings from food labels. In Part 2, we built the computer vision preprocessing pipeline to clean degraded packaging images.

**Part 3 Objective**:
Transform unstructured, noisy OCR text into a validated, **standardized JSON data structure**:

$$\text{Processed Packaging Image} \xrightarrow{\text{PaddleOCR}} \text{Raw OCR Text} \xrightarrow{\text{clean\_ocr\_text()}} \xrightarrow{\text{Regex \& Rule Extraction}} \text{Structured JSON (\texttt{outputs/result.json})}$$

---

## 2. Why Regular Expressions (Regex) Are Used
OCR outputs from real packaging are non-deterministic: character spacing, line wrapping, punctuation, and typos (such as `l00g` for `100g` or `0/o` for `%`) vary wildly across brands and fonts.

### Advantages of Regex in Food Label Parsing:
1. **Determinism and Speed**: Regex executes in microseconds without external API calls, latency, or compute bottlenecks.
2. **Contextual Token Extraction**: Patterns like `r"(?:Net\s*(?:Weight|Qty)|Volume)\s*[:.-]?\s*(\d+(?:\.\d+)?\s*(?:g|kg|ml|L))"` isolate the quantity regardless of whether the packaging wrote `Net Wt. : 250 g` or `Net Quantity 250g`.
3. **Additive Code Boundary Isolation**: Standardizes INS food additive codes (`INS 322`, `503(ii)`, `INS 319`) while ignoring non-additive numbers.
4. **Resilient Delimiter Parsing**: The custom parentheses-aware ingredient parser `_split_ingredients_string()` uses state-machine logic to prevent commas inside chemical names (e.g. `Leavening Agents (503(ii), 500(ii))`) from erroneously splitting an additive into two fragmented ingredients.

---

## 3. How OCR Text Is Converted into Structured Information

The parsing pipeline operates in discrete modular stages inside [`src/parser.py`](file:///d:/projects/FY%20project/LabelLens/src/parser.py):

```
Raw PaddleOCR Text
        │
        ▼
[ 1. Text Normalization (clean_ocr_text) ]
  • Replaces odd Unicode bullets, dashes, and quotes
  • Fixes numeral-unit collisions ("100g" -> "100 g")
  • Normalizes colons and spacing
        │
        ▼
[ 2. Entity Extraction Modules ]
  ├── extract_product_name()       ──> Top brand/product title (skips generic headers)
  ├── extract_net_quantity()       ──> Standardized metric amount (e.g. '250 g', '1000 mL')
  ├── extract_fssai_license()      ──> 14-digit Indian FSSAI license number
  ├── extract_veg_nonveg()         ──> Dietary classification (Vegetarian / Non-Vegetarian)
  ├── extract_ingredients()        ──> Parentheses-aware parsed ingredient list
  ├── extract_ins_codes()          ──> Food additives & INS / E-number codes
  ├── extract_nutrition_facts()    ──> Serving size + 14 discrete nutrient quantities & units
  ├── extract_mfg_date()           ──> Manufacturing / Packaging date (MFG / PKD)
  ├── extract_expiry_date()        ──> Expiry date or relative duration ('Best Before 24 Months')
  ├── extract_batch_number()       ──> Batch / Lot identification code
  ├── extract_allergens()          ──> Declared allergen advisory warnings
  └── extract_claims()             ──> Front-of-pack health and marketing claims
        │
        ▼
[ 3. JSON Serialization (save_parsed_json) ]
  • Saves structured dictionary to outputs/result.json
```

---

## 4. Standardized JSON Schema (`outputs/result.json`)

```json
{
  "product_information": {
    "product_name": "DABUR 100% PURE ORGANIC HONEY",
    "net_quantity": "500 g",
    "dietary_type": "Not Declared"
  },
  "regulatory_details": {
    "fssai_license_number": "10012011000142"
  },
  "manufacturing_and_expiry": {
    "manufacturing_date": "12/03/2026",
    "expiry_date": "Best Before 24 Months",
    "batch_number": "BATCH-HN902"
  },
  "ingredients": [
    "Pure Natural Honey (100%)"
  ],
  "ins_additive_codes": [
    "Not Available"
  ],
  "allergens": [
    "None Declared"
  ],
  "claims": [
    "100% Pure"
  ],
  "nutrition_facts": {
    "serving_basis": "Per 100 g",
    "energy": "320 kcal",
    "protein": "0.3 g",
    "carbohydrates": "80.0 g",
    "total_sugars": "80.0 g",
    "added_sugars": "0.0 g",
    "dietary_fiber": "Not Available",
    "total_fat": "0 g",
    "saturated_fat": "Not Available",
    "trans_fat": "Not Available",
    "cholesterol": "Not Available",
    "sodium": "17 mg",
    "vitamin_c": "Not Available",
    "calcium": "Not Available",
    "iron": "Not Available"
  }
}
```

---

## 5. Graceful Handling of Missing Data
Real food packaging labels vary:
- Plain raw honey has no allergens or INS additives.
- Table butter has no dietary fiber or Vitamin C.
- Small pouches may omit front-of-pack marketing claims.

Rather than throwing `KeyError` or crashing, the parser:
- Fills missing string fields with `"Not Available"`.
- Sets empty arrays to `["None Declared"]` or `["Not Available"]`.
- Sets missing nutrient values to `"Not Available"`.

---

## 6. Common Parsing Challenges & Solutions

| Challenge | Real-World Symptom | Parser Solution |
|---|---|---|
| **Commas Inside Additive Parentheses** | `Leavening Agents (503(ii), 500(ii))` getting split into `Leavening Agents (503(ii)` and `500(ii))` | Implemented `_split_ingredients_string()` tracking parenthesis nesting depth before splitting on commas. |
| **Merged Numbers and Units** | OCR reading `100g` or `500ml` without spaces | Regex preprocessing rule `clean_ocr_text` separates numbers and metric units (`100 g`, `500 mL`). |
| **OCR Typos on FSSAI License** | Letters or punctuation around license number | RegEx requires standard 14-digit sequence with `FSSAI` or `Lic No` keyword context. |
| **Non-Standard Serving Sizes** | Labels declaring `Per 30g with Milk` or `Per 100 mL` | `extract_nutrition_facts()` extracts `serving_basis` dynamically before matching nutrient values. |

---

## 7. Improvements for Future Phases (Part 4+)
1. **FSSAI Regulatory Cross-Referencing (Part 4)**: Validate whether the extracted 14-digit FSSAI license follows state/central formatting and cross-reference with FSSAI regulations stored in ChromaDB vector store.
2. **LLM Normalization (Part 5)**: Use local LLM reasoning to resolve ambiguous chemical ingredient synonyms and standardize allergen hierarchies.

