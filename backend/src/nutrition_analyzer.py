"""
src/nutrition_analyzer.py
==============================================================================
Module: Quantitative Nutrition Risk Analyzer & Threshold Benchmark Engine
Project: LabelLens – AI Powered Food Label Auditor (Part 7: Health Risk Analysis)
Description:
    Parses and benchmarks nutritional values (Sugar, Salt/Sodium, Fat, Saturated Fat,
    Trans Fat, Protein, Energy, Fiber) against statutory FSSAI and WHO limits.
    Classifies each parameter into Low, Medium, or High Risk tiers and flags
    excessive critical nutrients.
==============================================================================
"""

import re
import json
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple

from src.health_models import NutritionRisk, HighNutrient

logger = logging.getLogger("NutritionAnalyzer")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_THRESHOLDS_JSON = PROJECT_ROOT / "data" / "nutrition_thresholds.json"


class NutritionAnalyzer:
    """
    Parses and benchmarks extracted nutrition facts per 100g/ml
    against official FSSAI/WHO front-of-pack labelling criteria.
    """

    def __init__(self, thresholds_path: Path = DEFAULT_THRESHOLDS_JSON):
        self.thresholds_path = Path(thresholds_path)
        self.thresholds: Dict[str, Any] = {}
        self._load_thresholds()

    def _load_thresholds(self) -> None:
        """Loads nutrition thresholds from JSON."""
        if not self.thresholds_path.exists():
            logger.warning(f"Nutrition thresholds JSON not found at: {self.thresholds_path}")
            return
        try:
            with open(self.thresholds_path, "r", encoding="utf-8") as f:
                data = json.load(f)
                self.thresholds = data.get("thresholds", {})
            logger.info(f"Loaded {len(self.thresholds)} nutrient threshold profiles.")
        except Exception as e:
            logger.error(f"Failed to load thresholds from {self.thresholds_path}: {e}")

    @staticmethod
    def parse_numeric_value(raw_val: Any) -> Optional[float]:
        """
        Extracts floating point number from string like '25.5 g', '280 mg', '454 kcal', '< 0.1 g'.
        Returns None if not available or unparseable.
        """
        if raw_val is None:
            return None
        val_str = str(raw_val).strip().lower()
        if val_str in ["not available", "none", "null", "nil", "n/a", ""]:
            return None

        # Clean '<' or '>' signs
        val_str = val_str.replace("<", "").replace(">", "").strip()
        match = re.search(r"[-+]?\d*\.?\d+", val_str)
        if match:
            try:
                return float(match.group(0))
            except ValueError:
                return None
        return None

    @staticmethod
    def determine_matrix(product_name: str, net_quantity: str) -> str:
        """Determines whether product is 'liquid' or 'solid' for threshold scaling."""
        p_lower = str(product_name).lower()
        q_lower = str(net_quantity).lower()

        liquid_cues = ["juice", "drink", "cola", "beverage", "nectar", "milk", "shake", "syrup", "soda", "water"]
        if any(c in p_lower for c in liquid_cues):
            return "liquid"

        if "ml" in q_lower or "liter" in q_lower or "litre" in q_lower or " l" in q_lower:
            return "liquid"

        return "solid"

    def analyze_nutrition(
        self,
        nutrition_facts: Dict[str, Any],
        product_name: str = "",
        net_quantity: str = ""
    ) -> Tuple[List[HighNutrient], List[NutritionRisk], float]:
        """
        Evaluates nutrition table against thresholds.

        Returns:
        --------
        Tuple[List[HighNutrient], List[NutritionRisk], float]:
            - List of nutrients exceeding High threshold
            - Detailed list of NutritionRisk models
            - Total score penalty / adjustment points
        """
        if not nutrition_facts or not isinstance(nutrition_facts, dict):
            return [], [], 0.0

        matrix = self.determine_matrix(product_name, net_quantity)
        high_nutrients: List[HighNutrient] = []
        nutrition_risks: List[NutritionRisk] = []
        score_penalty = 0.0

        # Map common keys from OCR parser to threshold keys
        key_mappings = {
            "total_sugars": "sugar",
            "sugar": "sugar",
            "sugars": "sugar",
            "added_sugars": "added_sugars",
            "sodium": "sodium",
            "salt": "salt",
            "total_fat": "total_fat",
            "fat": "total_fat",
            "saturated_fat": "saturated_fat",
            "trans_fat": "trans_fat",
            "energy": "energy",
            "calories": "energy",
            "dietary_fiber": "dietary_fiber",
            "fiber": "dietary_fiber",
            "protein": "protein"
        }

        # Handle Sodium calculation if only Salt is provided or vice-versa
        has_sodium = any(k in nutrition_facts for k in ["sodium"])
        has_salt = any(k in nutrition_facts for k in ["salt"])

        evaluated_threshold_keys = set()

        for raw_k, raw_v in nutrition_facts.items():
            norm_k = raw_k.strip().lower()
            thresh_k = key_mappings.get(norm_k)
            if not thresh_k or thresh_k in evaluated_threshold_keys:
                continue

            threshold_cfg = self.thresholds.get(thresh_k)
            if not threshold_cfg:
                continue

            evaluated_threshold_keys.add(thresh_k)
            num_val = self.parse_numeric_value(raw_v)
            if num_val is None:
                continue

            unit = threshold_cfg.get("unit", "g")
            direction = threshold_cfg.get("risk_direction", "higher_is_worse")
            matrix_thresh = threshold_cfg.get(matrix, threshold_cfg.get("solid", {}))
            low_t = matrix_thresh.get("low", 0.0)
            med_t = matrix_thresh.get("medium", 0.0)
            high_t = matrix_thresh.get("high", 0.0)

            # Determine risk tier
            if direction == "higher_is_worse":
                if num_val >= high_t:
                    risk_level = "High"
                    high_nutrients.append(HighNutrient(
                        nutrient=threshold_cfg.get("nutrient_name", thresh_k.title()),
                        value=f"{num_val} {unit}".strip(),
                        threshold=f">= {high_t} {unit}",
                        risk_direction=direction
                    ))
                    # Penalties based on critical negative nutrients
                    if thresh_k in ["trans_fat"]:
                        score_penalty += 20.0
                    elif thresh_k in ["sugar", "added_sugars", "sodium", "saturated_fat"]:
                        score_penalty += 12.0
                    else:
                        score_penalty += 6.0
                elif num_val >= med_t:
                    risk_level = "Medium"
                    score_penalty += 4.0
                else:
                    risk_level = "Low"
            else:
                # higher_is_better (e.g. fiber, protein)
                if num_val >= high_t:
                    risk_level = "Low"  # Low risk = healthy
                    score_penalty -= 5.0  # Reward healthy content
                elif num_val >= med_t:
                    risk_level = "Medium"
                else:
                    risk_level = "High"  # Deficient in healthy nutrients
                    score_penalty += 3.0

            nutrition_risks.append(NutritionRisk(
                nutrient=threshold_cfg.get("nutrient_name", thresh_k.title()),
                amount_value=num_val,
                unit=unit,
                risk_level=risk_level,
                benchmark_standard=f"FSSAI & WHO ({matrix.title()})",
                health_implication=threshold_cfg.get("health_concern")
            ))

        return high_nutrients, nutrition_risks, score_penalty


# Singleton instance
_DEFAULT_NUTRITION_ANALYZER: Optional[NutritionAnalyzer] = None


def get_nutrition_analyzer(thresholds_path: Path = DEFAULT_THRESHOLDS_JSON) -> NutritionAnalyzer:
    """Returns singleton instance of NutritionAnalyzer."""
    global _DEFAULT_NUTRITION_ANALYZER
    if _DEFAULT_NUTRITION_ANALYZER is None:
        _DEFAULT_NUTRITION_ANALYZER = NutritionAnalyzer(thresholds_path=thresholds_path)
    return _DEFAULT_NUTRITION_ANALYZER

