"""
src/ingredient_database.py
==============================================================================
Module: Evidence-Based Ingredient Knowledge Base & Intelligence Layer
Project: LabelLens – AI Powered Food Label Auditor (Part 7: Health Risk Analysis)
Description:
    Provides structured querying, fuzzy normalization, and health risk lookup
    for raw food ingredients from data/ingredients.csv.
    Cross-references common packaged food ingredients with physiological
    health effects, clinical evidence, and statutory references.
==============================================================================
"""

import re
import csv
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional

logger = logging.getLogger("IngredientDatabase")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_INGREDIENTS_CSV = PROJECT_ROOT / "data" / "ingredients.csv"


class IngredientDatabase:
    """
    In-memory ingredient intelligence database loaded from data/ingredients.csv.
    Provides canonical normalization and multi-pattern fuzzy matching for
    raw food label ingredients.
    """

    def __init__(self, csv_path: Path = DEFAULT_INGREDIENTS_CSV):
        self.csv_path = Path(csv_path)
        self.database: Dict[str, Dict[str, Any]] = {}
        self._load_database()

    def _load_database(self) -> None:
        """Loads and indexes the ingredient CSV into an in-memory dictionary."""
        if not self.csv_path.exists():
            logger.warning(f"Ingredients CSV not found at: {self.csv_path}")
            return

        try:
            with open(self.csv_path, mode="r", encoding="utf-8") as f:
                reader = csv.DictReader(f)
                for row in reader:
                    raw_name = row.get("Ingredient", "").strip()
                    if not raw_name:
                        continue
                    clean_key = self._normalize_name(raw_name)
                    self.database[clean_key] = {
                        "name": raw_name,
                        "category": row.get("Category", "General").strip(),
                        "description": row.get("Description", "").strip(),
                        "purpose": row.get("Purpose", "").strip(),
                        "health_effects": row.get("Health Effects", "").strip(),
                        "reference": row.get("Reference", "").strip()
                    }
            logger.info(f"Loaded {len(self.database)} ingredients from {self.csv_path.name}")
        except Exception as e:
            logger.error(f"Failed to load ingredient database from {self.csv_path}: {e}")

    @staticmethod
    def _normalize_name(text: str) -> str:
        """Converts ingredient strings into lowercase canonical search tokens."""
        # Remove parenthetical percentages e.g. (66%)
        clean = re.sub(r"\(\s*\d+(\.\d+)?\s*%\s*\)", "", text)
        # Remove special characters
        clean = re.sub(r"[^\w\s]", " ", clean.lower())
        # Collapse multiple spaces
        return " ".join(clean.split())

    def get_ingredient_info(self, query: str) -> Optional[Dict[str, Any]]:
        """
        Retrieves matching ingredient record using exact or containment match.
        """
        norm_query = self._normalize_name(query)
        if not norm_query:
            return None

        # 1. Direct key match
        if norm_query in self.database:
            return self.database[norm_query]

        # 2. Key contained in query or query contained in key
        for key, entry in self.database.items():
            if key in norm_query or norm_query in key:
                return entry

        # 3. Substring keyword token matching for multi-word ingredients
        query_tokens = [t for t in norm_query.split() if len(t) > 3]
        for key, entry in self.database.items():
            key_tokens = key.split()
            matching_tokens = set(query_tokens).intersection(key_tokens)
            # Require at least 2 token matches or an exact primary token match
            if len(matching_tokens) >= 2 or ("palm" in query_tokens and "palm" in key_tokens):
                return entry

        return None

    def analyze_ingredient_list(self, raw_ingredients: List[str]) -> List[Dict[str, Any]]:
        """
        Analyzes a full list of ingredients extracted by OCR/parser,
        returning structured health insights for every matched ingredient.
        """
        matched_insights = []
        seen_canonical_names = set()

        for raw_item in raw_ingredients:
            raw_str = str(raw_item).strip()
            if not raw_str or raw_str.lower() in ["not available", "none declared", "none"]:
                continue

            # Handle composite ingredient strings joined by commas
            # e.g., "Wheat Flour (66%), Sugar (24%), Palm Oil, Salt"
            sub_items = [s.strip() for s in re.split(r",|;| and ", raw_str) if s.strip()]

            for item in sub_items:
                info = self.get_ingredient_info(item)
                if info and info["name"] not in seen_canonical_names:
                    seen_canonical_names.add(info["name"])
                    matched_insights.append({
                        "raw_input": item,
                        "matched_ingredient": info["name"],
                        "category": info["category"],
                        "purpose": info["purpose"],
                        "health_effects": info["health_effects"],
                        "reference": info["reference"]
                    })

        return matched_insights


# Singleton instance for efficient module-level reuse
_DEFAULT_ING_DB: Optional[IngredientDatabase] = None


def get_ingredient_database(csv_path: Path = DEFAULT_INGREDIENTS_CSV) -> IngredientDatabase:
    """Returns singleton instance of IngredientDatabase."""
    global _DEFAULT_ING_DB
    if _DEFAULT_ING_DB is None:
        _DEFAULT_ING_DB = IngredientDatabase(csv_path=csv_path)
    return _DEFAULT_ING_DB

