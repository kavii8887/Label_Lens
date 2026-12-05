"""
src/query_builder.py
==============================================================================
Module: RAG Query Builder for Food Label Information
Project: LabelLens – AI Powered Food Label Auditor (Part 5: RAG Retrieval Engine)
Description:
    Converts extracted food label data (from OCR JSON or structured dicts) into
    domain-optimized semantic search queries for ChromaDB retrieval.
    
    Why Query Optimization is Needed:
    Dense embedding models (BAAI/bge-small-en-v1.5) match semantic meaning rather
    than exact keywords. Expanding raw tokens like "INS 627" or "12g Sugar" into
    domain-contextualized queries like:
      • "INS 627 Disodium guanylate permitted food additive limit"
      • "Sugar declaration and nutritional labelling requirements"
    dramatically increases cosine similarity with official FSSAI statutory clauses
    and multi-column tables.

    Supports:
    - Nutritional & Marketing Claims (High Protein, Low Fat, No Added Preservatives)
    - Food Additives & INS Codes (INS 627, INS 322, INS 319 TBHQ, etc.)
    - Key Ingredients & Categories (Palm Oil, Wheat Flour, Dairy)
    - Nutrition Table Entities (Added Sugars, Trans Fat, Sodium, Energy)
    - Mandatory Statutory Declarations (FSSAI Lic, Veg/Non-Veg, Dates, Net Qty)
==============================================================================
"""

import re
from typing import List, Dict, Any, Optional, Union

# Common INS codes mapped to chemical names & technological functions for query enrichment
INS_KNOWLEDGE_MAP = {
    "102": "Tartrazine synthetic food colour",
    "110": "Sunset Yellow FCF synthetic food colour",
    "122": "Carmoisine synthetic food colour",
    "124": "Ponceau 4R synthetic food colour",
    "127": "Erythrosine synthetic food colour",
    "133": "Brilliant Blue FCF synthetic food colour",
    "150a": "Plain Caramel food colour",
    "150c": "Ammonia Caramel food colour",
    "150d": "Sulphite Ammonia Caramel food colour",
    "171": "Titanium dioxide food colour",
    "200": "Sorbic acid food preservative",
    "202": "Potassium sorbate food preservative",
    "211": "Sodium benzoate food preservative",
    "220": "Sulphur dioxide food preservative",
    "223": "Sodium metabisulphite dough conditioner and preservative",
    "282": "Calcium propionate mold inhibitor",
    "300": "Ascorbic acid antioxidant (Vitamin C)",
    "307": "Tocopherol antioxidant (Vitamin E)",
    "319": "TBHQ Tertiary Butylhydroquinone antioxidant in edible oils",
    "320": "BHA Butylated hydroxyanisole antioxidant",
    "321": "BHT Butylated hydroxytoluene antioxidant",
    "322": "Lecithin emulsifier and release agent",
    "330": "Citric acid acidity regulator and antioxidant synergist",
    "331": "Sodium citrate acidity regulator",
    "340": "Potassium phosphate buffering agent",
    "407": "Carrageenan stabilizer and gelling agent",
    "412": "Guar gum thickening agent and stabilizer",
    "415": "Xanthan gum stabilizer and thickener",
    "420": "Sorbitol polyol sweetener and humectant",
    "440": "Pectin gelling agent and stabilizer",
    "471": "Mono- and diglycerides of fatty acids emulsifier",
    "472e": "DATEM emulsifier in bakery products",
    "476": "Polyglycerol polyricinoleate (PGPR) emulsifier",
    "493": "Sorbitan monolaurate antifoaming agent",
    "494": "Sorbitan monooleate antifoaming agent",
    "500": "Sodium carbonate and sodium bicarbonate raising agent",
    "500(ii)": "Sodium bicarbonate baking soda leavening agent",
    "503": "Ammonium carbonate leavening agent",
    "503(ii)": "Ammonium bicarbonate raising agent in biscuits",
    "519": "Copper sulphate processing aid in juices",
    "530": "Magnesium oxide processing aid and anticaking agent",
    "551": "Silicon dioxide anticaking agent",
    "621": "Monosodium glutamate (MSG) flavour enhancer",
    "627": "Disodium 5'-guanylate flavour enhancer",
    "631": "Disodium 5'-inosinate flavour enhancer",
    "635": "Disodium 5'-ribonucleotides flavour enhancer",
    "900a": "Polydimethylsiloxane antifoaming agent in oils and juices",
    "950": "Acesulfame potassium non-nutritive artificial sweetener",
    "951": "Aspartame artificial sweetener",
    "955": "Sucralose artificial intense sweetener",
    "960": "Steviol glycosides natural sweetener",
    "1520": "Propylene glycol processing aid and carrier solvent",
    "1521": "Polyethylene glycol antifoaming agent and processing aid"
}

# Preferred document filters for high-precision regulatory routing
CATEGORY_SOURCE_HINTS = {
    "claims": "advertising_claims.pdf",
    "processing_aids": "appendix_c.pdf",
    "additives": "appendix_a.pdf",
    "microbiology": "appendix_b.pdf",
    "substances_added": "chapter 3_substances_added.pdf",
    "labelling_mandatory": "labelling_display.pdf",
    "packaging_material": "packaging.pdf"
}


def clean_ins_token(token: str) -> str:
    """Extracts the canonical INS numerical code from strings like 'INS 627', '627', 'E627', '503(ii)'."""
    t = str(token).strip()
    match = re.search(r"(?:INS|E)?\s*([0-9]+[a-z]?(?:\([a-z0-9]+\))?)", t, re.IGNORECASE)
    if match:
        return match.group(1).lower()
    return t.lower()


class QueryBuilder:
    """
    Constructs targeted, domain-enriched semantic search queries from
    food packaging OCR JSON data.
    """

    def __init__(self, include_mandatory_statutory: bool = True):
        """
        Parameters:
        -----------
        include_mandatory_statutory : bool
            Whether to automatically include queries for mandatory FSSAI label
            requirements (License display, Veg/Non-Veg logo, Dates, Net Quantity).
        """
        self.include_mandatory_statutory = include_mandatory_statutory

    def build_queries(self, label_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Parses food label dictionary and generates a list of categorized,
        optimized queries ready for vector retrieval.

        Parameters:
        -----------
        label_data : Dict[str, Any]
            Extracted food label data (supports nested Part 3 schema or flat dict).

        Returns:
        --------
        List[Dict[str, Any]]
            List of structured query objects:
            [
                {
                    "category": "claims",
                    "subcategory": "marketing_claim",
                    "entity_name": "No Added Preservatives",
                    "entity_value": "No Added Preservatives",
                    "query": "No Added Preservatives claim criteria and conditions",
                    "suggested_source": "advertising_claims.pdf",
                    "priority": 1
                },
                ...
            ]
        """
        queries: List[Dict[str, Any]] = []

        # 1. Front-of-Pack Claims
        claims = self._extract_list(label_data, ["claims", "front_of_pack_claims"])
        for claim in claims:
            if self._is_valid_value(claim):
                q = self._build_claim_query(claim)
                queries.append({
                    "category": "claims",
                    "subcategory": "marketing_claim",
                    "entity_name": claim,
                    "entity_value": claim,
                    "query": q,
                    "suggested_source": "advertising_claims.pdf",
                    "priority": 1
                })

        # 2. Food Additives & INS Codes
        ins_codes = self._extract_list(label_data, ["ins_additive_codes", "ins_codes", "additives"])
        for ins in ins_codes:
            if self._is_valid_value(ins):
                q = self._build_ins_query(ins)
                queries.append({
                    "category": "additives",
                    "subcategory": "ins_food_additive",
                    "entity_name": ins,
                    "entity_value": ins,
                    "query": q,
                    "suggested_source": "appendix_a.pdf",
                    "priority": 1
                })

        # 3. Key Ingredients
        ingredients = self._extract_list(label_data, ["ingredients", "ingredient_list"])
        for ing in ingredients[:5]:  # Focus on primary ingredients
            if self._is_valid_value(ing) and len(ing) < 60:
                q = self._build_ingredient_query(ing)
                queries.append({
                    "category": "ingredients",
                    "subcategory": "food_ingredient",
                    "entity_name": ing,
                    "entity_value": ing,
                    "query": q,
                    "suggested_source": None,
                    "priority": 2
                })

        # 4. Nutrition Facts
        nutri_dict = self._extract_nutrition_dict(label_data)
        for nutrient, value in nutri_dict.items():
            if self._is_valid_value(value) and nutrient not in ["serving_basis"]:
                q = self._build_nutrition_query(nutrient, value)
                queries.append({
                    "category": "nutrition",
                    "subcategory": nutrient,
                    "entity_name": nutrient,
                    "entity_value": value,
                    "query": q,
                    "suggested_source": "labelling_display.pdf",
                    "priority": 1 if nutrient in ["trans_fat", "added_sugars", "sodium"] else 2
                })

        # 5. Mandatory Statutory Label Declarations
        if self.include_mandatory_statutory:
            statutory_queries = self._build_statutory_queries(label_data)
            queries.extend(statutory_queries)

        return queries

    def _build_claim_query(self, claim: str) -> str:
        """Enriches claims with regulatory context."""
        c_clean = claim.strip()
        c_lower = c_clean.lower()

        if "preservative" in c_lower:
            return f"Claim {c_clean} criteria and permitted preservatives statutory conditions"
        if "natural" in c_lower:
            return f"Statutory conditions for claiming 100% Natural or Pure in food advertising"
        if "trans fat" in c_lower or "zero trans" in c_lower:
            return f"Conditions for claiming Zero Trans Fat or Trans Fat Free per serving"
        if "protein" in c_lower:
            return f"Criteria and minimum percentage RDA for claiming High Protein or Source of Protein"
        if "fat free" in c_lower or "low fat" in c_lower:
            return f"Statutory limits and conditions for Low Fat or Fat Free nutritional claim"
        if "sugar" in c_lower:
            return f"Criteria for No Added Sugar or Sugar Free front of pack claim"

        return f"Statutory criteria and conditions for nutritional claim '{c_clean}'"

    def _build_ins_query(self, ins_code: str) -> str:
        """Enriches INS codes with chemical nomenclature and function."""
        raw_code = ins_code.strip()
        cleaned_num = clean_ins_token(raw_code)

        # Lookup chemical name if known
        descriptor = INS_KNOWLEDGE_MAP.get(cleaned_num)
        if not descriptor:
            # Try stripped parens
            base_num = re.sub(r"\(.*?\)", "", cleaned_num).strip()
            descriptor = INS_KNOWLEDGE_MAP.get(base_num)

        if descriptor:
            return f"INS {raw_code} {descriptor} permitted food additive standards and maximum level"
        return f"INS {raw_code} food additive technological function and permitted maximum level"

    def _build_ingredient_query(self, ingredient: str) -> str:
        """Builds standard query for primary ingredients."""
        # Strip percentage declarations like (66%)
        clean_name = re.sub(r"\(.*?\)", "", ingredient).strip()
        if "palm oil" in clean_name.lower():
            return "Edible vegetable oil Palm Oil quality standards and specifications"
        if "wheat flour" in clean_name.lower() or "maida" in clean_name.lower():
            return "Maida and refined wheat flour standards and specifications"
        if "milk" in clean_name.lower() or "dairy" in clean_name.lower():
            return "Milk and dairy products standards and composition"
        return f"Food standard and regulatory requirements for {clean_name}"

    def _build_nutrition_query(self, nutrient: str, value: str) -> str:
        """Constructs nutrient declaration queries."""
        n_clean = nutrient.replace("_", " ").title()

        if "trans_fat" in nutrient.lower():
            return f"Trans fat declaration requirements and zero trans fat limit per 100g or per serving"
        if "added_sugars" in nutrient.lower():
            return f"Added sugars mandatory declaration and nutritional labelling rules per 100g"
        if "sodium" in nutrient.lower():
            return f"Sodium declaration and mandatory nutrition facts table requirements"
        if "total_fat" in nutrient.lower() or "saturated_fat" in nutrient.lower():
            return f"Saturated fat and total fat mandatory declaration in nutrition facts table"
        if "protein" in nutrient.lower():
            return f"Protein calculation formula and mandatory nutritional information declaration"

        return f"{n_clean} nutritional declaration and labelling requirements per 100g"

    def _build_statutory_queries(self, label_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Builds queries for mandatory FSSAI statutory packaging declarations."""
        stat_queries = []

        # 1. FSSAI License & Logo
        fssai_lic = label_data.get("regulatory_details", {}).get("fssai_license_number") or label_data.get("fssai_license")
        stat_queries.append({
            "category": "mandatory_labels",
            "subcategory": "fssai_license",
            "entity_name": "FSSAI License & Logo",
            "entity_value": fssai_lic or "Not Available",
            "query": "FSSAI logo and 14-digit license number mandatory display rules and font dimensions",
            "suggested_source": "labelling_display.pdf",
            "priority": 1
        })

        # 2. Veg / Non-Veg Symbol
        diet_type = label_data.get("product_information", {}).get("dietary_type") or label_data.get("dietary_type")
        stat_queries.append({
            "category": "mandatory_labels",
            "subcategory": "dietary_symbol",
            "entity_name": "Veg / Non-Veg Logo",
            "entity_value": diet_type or "Not Declared",
            "query": "Declaration regarding Veg or Non-Veg symbol color code brown triangle green circle size specifications",
            "suggested_source": "labelling_display.pdf",
            "priority": 1
        })

        # 3. Manufacturing & Expiry Dates
        dates = label_data.get("manufacturing_and_expiry", {})
        mfg = dates.get("manufacturing_date") or label_data.get("manufacturing_date")
        exp = dates.get("expiry_date") or label_data.get("expiry_date")
        stat_queries.append({
            "category": "mandatory_labels",
            "subcategory": "dates_declaration",
            "entity_name": "Date of Manufacture & Expiry",
            "entity_value": f"MFG: {mfg or 'N/A'}, EXP: {exp or 'N/A'}",
            "query": "Date of manufacture and expiry date or best before mandatory declaration formats",
            "suggested_source": "labelling_display.pdf",
            "priority": 1
        })

        # 4. Net Quantity
        net_qty = label_data.get("product_information", {}).get("net_quantity") or label_data.get("net_quantity")
        if self._is_valid_value(net_qty):
            stat_queries.append({
                "category": "mandatory_labels",
                "subcategory": "net_quantity",
                "entity_name": "Net Quantity",
                "entity_value": net_qty,
                "query": "Net quantity declaration metric units and minimum font height requirements",
                "suggested_source": "labelling_display.pdf",
                "priority": 2
            })

        # 5. Allergens
        allergens = self._extract_list(label_data, ["allergens", "allergen_warnings"])
        if any(self._is_valid_value(a) for a in allergens):
            al_val = ", ".join([a for a in allergens if self._is_valid_value(a)])
            stat_queries.append({
                "category": "mandatory_labels",
                "subcategory": "allergens",
                "entity_name": "Allergen Warning",
                "entity_value": al_val,
                "query": f"Mandatory allergen declaration warning rules for {al_val}",
                "suggested_source": "labelling_display.pdf",
                "priority": 1
            })

        return stat_queries

    def _extract_list(self, data: Dict[str, Any], keys: List[str]) -> List[str]:
        """Safely extracts a list of strings from various possible dictionary keys."""
        for k in keys:
            if k in data and isinstance(data[k], list):
                return data[k]
        return []

    def _extract_nutrition_dict(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Safely extracts nutrition facts dictionary."""
        if "nutrition_facts" in data and isinstance(data["nutrition_facts"], dict):
            return data["nutrition_facts"]
        if "nutrition" in data and isinstance(data["nutrition"], dict):
            return data["nutrition"]
        return {}

    def _is_valid_value(self, val: Any) -> bool:
        """Checks if a value is meaningful (not None, not empty, not 'Not Available')."""
        if val is None:
            return False
        s = str(val).strip()
        invalid_patterns = ["", "none declared", "not available", "not declared", "n/a", "null"]
        return s.lower() not in invalid_patterns


def build_queries_from_json(
    json_data: Union[Dict[str, Any], str],
    include_mandatory: bool = True
) -> List[Dict[str, Any]]:
    """
    Convenience function to build queries from a dictionary or JSON file path.

    Parameters:
    -----------
    json_data : Union[Dict[str, Any], str]
        Either a Python dictionary or a string path to a JSON file.
    include_mandatory : bool
        Whether to generate statutory mandatory label check queries.

    Returns:
    --------
    List[Dict[str, Any]]
        List of optimized search query dictionaries.
    """
    if isinstance(json_data, str):
        import json
        with open(json_data, "r", encoding="utf-8") as f:
            data = json.load(f)
    else:
        data = json_data

    builder = QueryBuilder(include_mandatory_statutory=include_mandatory)
    return builder.build_queries(data)


if __name__ == "__main__":
    import json
    sample_json = {
        "claims": ["No Added Preservatives", "100% Natural"],
        "ingredients": ["INS 627", "INS 631", "Palm Oil"],
        "nutrition": {"Sugar": "12g", "Fat": "18g"}
    }
    print("--- Testing QueryBuilder with Sample Input ---")
    generated = build_queries_from_json(sample_json)
    for i, q in enumerate(generated, 1):
        print(f"{i}. [{q['category'].upper()}] Entity: {q['entity_name']} -> Query: \"{q['query']}\"")

