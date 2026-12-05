"""
src/ins_database.py
==============================================================================
Module: INS Additive Database & Chemical Safety Intelligence Layer
Project: LabelLens – AI Powered Food Label Auditor (Part 7: Health Risk Analysis)
Description:
    Provides structured querying, canonical code normalization, and safety lookup
    for International Numbering System (INS) food additives from data/ins_codes.csv.
    Identifies statutory status (Permitted, Restricted, Banned), side effects,
    and dietary suitability (e.g. vegetarian concerns).
==============================================================================
"""

import re
import csv
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional

logger = logging.getLogger("INSDatabase")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_INS_CSV = PROJECT_ROOT / "data" / "ins_codes.csv"


class INSDatabase:
    """
    In-memory INS additive knowledge base loaded from data/ins_codes.csv.
    Normalizes diverse formatting patterns (e.g. 'INS 627', 'E627', '627', '500(ii)')
    and exposes fast lookup for safety categories, ban status, and side effects.
    """

    def __init__(self, csv_path: Path = DEFAULT_INS_CSV):
        self.csv_path = Path(csv_path)
        self.database: Dict[str, Dict[str, Any]] = {}
        self._load_database()

    def _load_database(self) -> None:
        """Loads and indexes INS additives into memory."""
        if not self.csv_path.exists():
            logger.warning(f"INS codes CSV not found at: {self.csv_path}")
            return

        try:
            with open(self.csv_path, mode="r", encoding="utf-8") as f:
                reader = csv.DictReader(f)
                for row in reader:
                    raw_ins = row.get("INS", "").strip()
                    if not raw_ins:
                        continue
                    canon_key = self.normalize_code(raw_ins)
                    self.database[canon_key] = {
                        "ins_code": raw_ins,
                        "name": row.get("Name", "").strip(),
                        "category": row.get("Category", "Food Additive").strip(),
                        "status": row.get("Status", "Permitted").strip(),
                        "notes": row.get("Notes", "").strip(),
                        "side_effects": row.get("Possible Side Effects", "").strip()
                    }
            logger.info(f"Loaded {len(self.database)} INS additive records from {self.csv_path.name}")
        except Exception as e:
            logger.error(f"Failed to load INS database from {self.csv_path}: {e}")

    @staticmethod
    def normalize_code(code: str) -> str:
        """
        Converts any INS variant ('INS 627', '627', 'E-627', 'ins 500(ii)')
        into standard uppercase canonical form: 'INS 627' or 'INS 500(II)'.
        """
        raw = str(code).strip().upper()
        # Remove 'E', 'INS', dashes, and spaces
        cleaned = re.sub(r"^(INS|E)[-\s]*", "", raw)
        cleaned = re.sub(r"\s+", "", cleaned)
        return f"INS {cleaned}"

    def get_ins_info(self, code: str) -> Optional[Dict[str, Any]]:
        """Retrieves additive safety record by INS code or chemical name."""
        norm_key = self.normalize_code(code)
        if norm_key in self.database:
            return self.database[norm_key]

        # Try matching without sub-indices e.g. 'INS 500' if 'INS 500(II)' searched
        base_match = re.search(r"INS\s*(\d+)", norm_key)
        if base_match:
            base_key = f"INS {base_match.group(1)}"
            for k, val in self.database.items():
                if k.startswith(base_key):
                    return val

        # Try chemical name search
        query_lower = str(code).strip().lower()
        if len(query_lower) >= 4:
            for val in self.database.values():
                if query_lower in val["name"].lower():
                    return val

        return None

    def is_banned(self, code: str) -> bool:
        """Checks if the additive is strictly banned by FSSAI."""
        info = self.get_ins_info(code)
        return info is not None and info["status"].lower() == "banned"

    def is_restricted(self, code: str) -> bool:
        """Checks if the additive is subject to strict statutory quotas/warnings."""
        info = self.get_ins_info(code)
        return info is not None and info["status"].lower() == "restricted"

    def has_vegetarian_concern(self, code: str) -> bool:
        """Checks if the additive is commonly or potentially derived from animal sources."""
        info = self.get_ins_info(code)
        if not info:
            return False
        c_code = info["ins_code"].upper()
        if c_code in ["INS 631", "INS 635", "INS 120", "INS 904"]:
            return True
        text = (info["notes"] + " " + info["side_effects"]).lower()
        return "vegetarian" in text or "animal" in text or "fish" in text

    def is_artificial_colour(self, code: str) -> bool:
        """Checks if the additive is a synthetic azo or coal-tar colorant."""
        info = self.get_ins_info(code)
        if not info:
            return False
        return "colour" in info["category"].lower() or "dye" in info["notes"].lower()

    def analyze_ins_codes(self, raw_codes: List[str]) -> List[Dict[str, Any]]:
        """
        Analyzes a list of INS additive codes, returning detailed records
        and flags for banned, restricted, or allergen/dietary risks.
        """
        insights = []
        seen_codes = set()

        for c in raw_codes:
            c_str = str(c).strip()
            if not c_str or c_str.lower() in ["not available", "none", "null"]:
                continue

            # Support comma-separated or multi-code strings
            tokens = re.findall(r"(?:INS\s*)?\d+[a-zA-Z]*(?:\([a-zA-Z0-9]+\))?", c_str, re.IGNORECASE)
            if not tokens:
                tokens = [c_str]

            for t in tokens:
                info = self.get_ins_info(t)
                if info and info["ins_code"] not in seen_codes:
                    seen_codes.add(info["ins_code"])
                    insights.append({
                        "ins_code": info["ins_code"],
                        "name": info["name"],
                        "category": info["category"],
                        "status": info["status"],
                        "notes": info["notes"],
                        "side_effects": info["side_effects"],
                        "is_banned": self.is_banned(t),
                        "is_restricted": self.is_restricted(t),
                        "vegetarian_concern": self.has_vegetarian_concern(t),
                        "is_colour": self.is_artificial_colour(t)
                    })

        return insights


# Singleton instance
_DEFAULT_INS_DB: Optional[INSDatabase] = None


def get_ins_database(csv_path: Path = DEFAULT_INS_CSV) -> INSDatabase:
    """Returns singleton instance of INSDatabase."""
    global _DEFAULT_INS_DB
    if _DEFAULT_INS_DB is None:
        _DEFAULT_INS_DB = INSDatabase(csv_path=csv_path)
    return _DEFAULT_INS_DB

