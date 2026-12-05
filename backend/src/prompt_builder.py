"""
src/prompt_builder.py
==============================================================================
Module: Grounded Prompt Builder for AI Compliance Engine
Project: LabelLens – AI Powered Food Label Auditor (Part 6: AI Compliance Engine)
Description:
    Constructs high-precision, grounded prompts for local LLMs (Qwen2.5 / Llama3.1)
    to perform explainable regulatory audits without hallucination.
    
    Prompt Engineering Principles:
    1. Strict Epistemic Grounding:
       Instructs the model to treat the retrieved FSSAI regulatory clauses as the
       sole source of truth. Prohibits inventing statutory limits or penalty clauses.
    2. Fallback to 'Needs Review':
       If evidence is ambiguous or incomplete, mandates classifying the entity
       as 'Needs Review' rather than fabricating a non-existent standard.
    3. Structured JSON Enforcement:
       Provides strict JSON schema definitions for reliable Pydantic parsing.
    4. Chain of Verification:
       Guides the LLM through a step-by-step statutory checklist (Mandatory fields,
       Claims vs. Ingredients, Additives vs. Category tables, Nutrition table completeness).
==============================================================================
"""

import json
from typing import List, Dict, Any, Union


SYSTEM_INSTRUCTION = """You are the Senior Legal Compliance Auditor for the Food Safety and Standards Authority of India (FSSAI), Ministry of Health and Family Welfare, Government of India.

Your objective is to perform an authoritative, grounded, explainable regulatory compliance audit on a packaged food product label by comparing the EXTRACTED PACKAGING DATA against the RETRIEVED FSSAI STATUTORY REGULATIONS.

### CRITICAL GROUNDING & ZERO-HALLUCINATION RULES:
1. ONLY use facts provided in the "EXTRACTED FOOD LABEL DATA" and the "OFFICIAL RETRIEVED FSSAI REGULATIONS".
2. DO NOT invent, assume, or hallucinate statutory limits, maximum permitted levels (MPL), or clause numbers.
3. If an ingredient, additive, or claim cannot be definitively confirmed or denied by the provided regulatory evidence, YOU MUST MARK IT AS "Needs Review" rather than guessing.
4. You MUST cite the specific FSSAI clause, regulation title, and page number for every violation and matched rule.
5. Check for direct contradictions (e.g., a "No Added Preservatives" claim on a product whose ingredient list contains chemical preservatives like INS 211, INS 223, or sorbates).
6. Compliance Status must be one of:
   - "Compliant": The label satisfies all mandatory FSSAI statutory requirements and verified claims.
   - "Needs Review": Certain statutory information is ambiguous, illegible, or missing regulatory evidence in the context.
   - "Potentially Non-Compliant": Clear statutory violation detected (e.g., false claim, undeclared mandatory nutrient, banned substance, or missing statutory warning).

Reply ONLY with a single valid JSON object matching the requested schema. Do NOT include markdown code blocks, preamble, conversational text, or postscript."""


def format_label_for_prompt(label_data: Dict[str, Any]) -> str:
    """Formats extracted food label OCR data into clean, readable text for the LLM prompt."""
    lines = []

    # Product Identification
    prod_info = label_data.get("product_information", {})
    p_name = prod_info.get("product_name") or label_data.get("product_name", "Unknown Product")
    net_qty = prod_info.get("net_quantity") or label_data.get("net_quantity", "Not Available")
    diet_type = prod_info.get("dietary_type") or label_data.get("dietary_type", "Not Declared")
    lines.append(f"• Product Name: {p_name}")
    lines.append(f"• Net Quantity: {net_qty}")
    lines.append(f"• Dietary Status: {diet_type}")

    # Statutory Identifiers
    reg_details = label_data.get("regulatory_details", {})
    fssai_lic = reg_details.get("fssai_license_number") or label_data.get("fssai_license", "Not Available")
    lines.append(f"• FSSAI License Number: {fssai_lic}")

    # Dates & Batch
    dates = label_data.get("manufacturing_and_expiry", {})
    mfg = dates.get("manufacturing_date") or label_data.get("manufacturing_date", "Not Available")
    exp = dates.get("expiry_date") or label_data.get("expiry_date", "Not Available")
    batch = dates.get("batch_number") or label_data.get("batch_number", "Not Available")
    lines.append(f"• Date of Manufacture: {mfg}")
    lines.append(f"• Date of Expiry / Best Before: {exp}")
    lines.append(f"• Batch / Lot Number: {batch}")

    # Ingredients & Additives
    ings = label_data.get("ingredients", [])
    ins_codes = label_data.get("ins_additive_codes") or label_data.get("ins_codes", [])
    lines.append(f"• Ingredients: {', '.join(ings) if ings else 'Not Available'}")
    lines.append(f"• INS Food Additive Codes: {', '.join(ins_codes) if ins_codes else 'None Detected'}")

    # Front-of-Pack Claims
    claims = label_data.get("claims", [])
    lines.append(f"• Front-of-Pack Claims: {', '.join(claims) if claims else 'None Declared'}")

    # Allergens
    allergens = label_data.get("allergens", [])
    lines.append(f"• Allergen Declarations: {', '.join(allergens) if allergens else 'None Declared'}")

    # Nutrition Facts
    nutri = label_data.get("nutrition_facts") or label_data.get("nutrition", {})
    if isinstance(nutri, dict) and nutri:
        lines.append("• Nutrition Facts Table:")
        for k, v in nutri.items():
            if str(v).strip().lower() not in ["not available", "null", "none"]:
                k_clean = k.replace("_", " ").title()
                lines.append(f"   - {k_clean}: {v}")
    else:
        lines.append("• Nutrition Facts Table: Not Available")

    return "\n".join(lines)


def format_regulations_for_prompt(
    regulations: Union[List[Dict[str, Any]], Dict[str, Any]],
    max_clauses: int = 15
) -> str:
    """
    Formats retrieved FSSAI regulatory clauses and statutory tables
    into structured context for the prompt.
    """
    clauses_to_format = []

    if isinstance(regulations, dict):
        # Check if it's an end-to-end report from retriever.py
        if "all_retrievals" in regulations:
            for item in regulations["all_retrievals"]:
                for res in item.get("results", []):
                    clauses_to_format.append(res)
        elif "results" in regulations:
            clauses_to_format = regulations["results"]
        elif "categorized_retrievals" in regulations:
            for cat_list in regulations["categorized_retrievals"].values():
                for item in cat_list:
                    for res in item.get("results", []):
                        clauses_to_format.append(res)
    elif isinstance(regulations, list):
        for item in regulations:
            if isinstance(item, dict) and "results" in item:
                for res in item.get("results", []):
                    clauses_to_format.append(res)
            elif isinstance(item, dict):
                clauses_to_format.append(item)

    if not clauses_to_format:
        return "No specific FSSAI regulatory clauses retrieved for this label."

    # Deduplicate clauses by chunk_id
    seen_ids = set()
    unique_clauses = []
    for c in clauses_to_format:
        cid = c.get("chunk_id") or c.get("text", "")[:40]
        if cid not in seen_ids:
            seen_ids.add(cid)
            unique_clauses.append(c)

    # Limit to top most relevant clauses to preserve LLM context budget
    selected_clauses = unique_clauses[:max_clauses]

    lines = []
    for idx, c in enumerate(selected_clauses, 1):
        src = c.get("source", "Official FSSAI Regulation")
        pg = c.get("page", "N/A")
        header = c.get("section_header", "Statutory Clause")
        c_type = c.get("chunk_type", "clause").upper()
        text = c.get("text", "").strip()

        lines.append(f"[{idx}] Source: {src} (Page {pg}) | Type: {c_type}")
        lines.append(f"Section / Title: {header}")
        lines.append("Statutory Text:")
        lines.append(text)
        lines.append("-" * 50)

    return "\n\n".join(lines)


class PromptBuilder:
    """Builds professional, grounded prompt payloads for LLM compliance reasoning."""

    @staticmethod
    def build_audit_prompt(
        label_data: Dict[str, Any],
        retrieved_regulations: Union[List[Dict[str, Any]], Dict[str, Any]],
        max_clauses: int = 15
    ) -> Dict[str, str]:
        """
        Constructs system and user prompts for compliance auditing.

        Parameters:
        -----------
        label_data : Dict[str, Any]
            Extracted OCR JSON dictionary from Part 3.
        retrieved_regulations : Union[List[Dict[str, Any]], Dict[str, Any]]
            Retrieved FSSAI regulations from Part 5 RAG engine.
        max_clauses : int
            Maximum number of regulatory clauses to inject into prompt context.

        Returns:
        --------
        Dict[str, str]
            {"system_prompt": "...", "user_prompt": "..."}
        """
        label_str = format_label_for_prompt(label_data)
        regs_str = format_regulations_for_prompt(retrieved_regulations, max_clauses=max_clauses)

        user_prompt = f"""=== EXTRACTED FOOD LABEL DATA ===
{label_str}

=== OFFICIAL RETRIEVED FSSAI REGULATIONS (STATUTORY EVIDENCE) ===
{regs_str}

=== STATUTORY AUDIT CHECKLIST ===
Audit the packaging data strictly against the retrieved regulations on these 5 dimensions:
1. MANDATORY DECLARATIONS: Are the 14-digit FSSAI License Number, Veg/Non-Veg symbol, Date of Manufacture & Expiry, Batch Number, and Net Quantity declared in compliance with labelling regulations?
2. CLAIMS INTEGRITY: Do any front-of-pack claims (e.g., 'No Added Preservatives', '100% Natural', 'High Protein', 'Zero Trans Fat') contradict the ingredient list or fail statutory criteria?
3. FOOD ADDITIVES & INS CODES: Are declared INS codes permitted for this category of food product, and do they violate any non-addition claims?
4. NUTRITION FACTS TABLE: Does the label declare mandatory nutrients per 100g/serving (Energy, Protein, Carbohydrates, Total Sugars, Added Sugars, Total Fat, Saturated Fat, Trans Fat, Sodium)?
5. ALLERGEN ADVISORY: Are allergen warnings provided where required?

=== REQUIRED JSON OUTPUT SCHEMA ===
Return a single JSON object with this exact structure:
{{
  "status": "Compliant" | "Needs Review" | "Potentially Non-Compliant",
  "score": <integer from 0 to 100>,
  "violations": [
    {{
      "issue": "<clear description of statutory violation>",
      "severity": "High" | "Medium" | "Low",
      "clause": "<statutory clause violated>",
      "regulation_source": "<source PDF filename>"
    }}
  ],
  "warnings": [
    {{
      "message": "<advisory warning or ambiguity>",
      "category": "Label Clarity" | "Omission" | "Discrepancy" | "Format" | "General"
    }}
  ],
  "matched_rules": [
    {{
      "rule_name": "<statutory requirement name>",
      "clause_citation": "<clause & source PDF citation>",
      "statutory_requirement": "<what the statutory standard mandates>",
      "compliance_status": "Compliant" | "Non-Compliant" | "Needs Review"
    }}
  ],
  "missing_information": [
    {{
      "field_name": "<missing packaging element>",
      "statutory_requirement": "<statutory regulation requiring it>",
      "importance": "Mandatory" | "Recommended"
    }}
  ],
  "reasoning": "<detailed, comprehensive legal reasoning narrative explaining the evaluation, citing specific FSSAI clauses and comparing extracted label values>",
  "confidence": <float from 0.0 to 1.0>
}}"""

        return {
            "system_prompt": SYSTEM_INSTRUCTION,
            "user_prompt": user_prompt
        }


if __name__ == "__main__":
    sample_label = {
        "product_information": {"product_name": "Fruit Juice", "net_quantity": "200 ml", "dietary_type": "Vegetarian"},
        "claims": ["No Added Preservatives"],
        "ingredients": ["Water", "Mango Pulp", "Sodium Benzoate (INS 211)"],
        "regulatory_details": {"fssai_license_number": "10012022000312"}
    }
    sample_regs = [
        {
            "source": "advertising_claims.pdf",
            "page": 5,
            "section_header": "Non-addition of additives",
            "text": "Claims regarding the non-addition of additives shall not be made if the food contains added preservatives."
        }
    ]
    payload = PromptBuilder.build_audit_prompt(sample_label, sample_regs)
    print("--- System Prompt Preview ---")
    print(payload["system_prompt"][:250])
    print("\n--- User Prompt Preview ---")
    print(payload["user_prompt"][:400])
