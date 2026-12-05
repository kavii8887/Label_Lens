"""
src/demographic_analyzer.py
==============================================================================
Module: Demographic Risk Analyzer & Personalized Health Profiling Engine
Project: LabelLens – AI Powered Food Label Auditor (Part 7: Health Risk Analysis)
Description:
    Generates personalized health warnings and advisories for specific demographic
    and medical cohorts (Children, Pregnant Women, Diabetics, Hypertension Patients,
    Heart Patients, Kidney Patients, Obese Individuals, Senior Citizens, Vegetarians).
    Matches dietary thresholds, ingredient triggers, and chemical additives
    against evidence-based health rules in data/health_rules.json.
==============================================================================
"""

import re
import json
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional

from src.health_models import DemographicAlert
from src.nutrition_analyzer import NutritionAnalyzer

logger = logging.getLogger("DemographicAnalyzer")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_HEALTH_RULES_JSON = PROJECT_ROOT / "data" / "health_rules.json"


class DemographicAnalyzer:
    """
    Evaluates food label data against clinical demographic rules.
    Generates tailored dietary alerts without hallucinations using strict
    evidence rules from data/health_rules.json.
    """

    def __init__(self, rules_path: Path = DEFAULT_HEALTH_RULES_JSON):
        self.rules_path = Path(rules_path)
        self.demographic_rules: List[Dict[str, Any]] = []
        self._load_rules()

    def _load_rules(self) -> None:
        """Loads demographic rules from JSON."""
        if not self.rules_path.exists():
            logger.warning(f"Health rules JSON not found at: {self.rules_path}")
            return
        try:
            with open(self.rules_path, "r", encoding="utf-8") as f:
                data = json.load(f)
                self.demographic_rules = data.get("demographic_rules", [])
            logger.info(f"Loaded {len(self.demographic_rules)} demographic health rules.")
        except Exception as e:
            logger.error(f"Failed to load health rules from {self.rules_path}: {e}")

    def evaluate_cohorts(
        self,
        nutrition_facts: Dict[str, Any],
        ingredients: List[str],
        ins_codes: List[str]
    ) -> List[DemographicAlert]:
        """
        Cross-references nutrition, ingredients, and INS additives across
        all configured demographic cohorts.
        """
        alerts: List[DemographicAlert] = []

        # Prepare normalized search representations
        ingredients_blob = " ".join([str(i).lower() for i in ingredients])
        normalized_ins_set = {
            re.sub(r"[-\s]", "", str(c).upper()) for c in ins_codes if c and str(c).lower() != "not available"
        }

        # Parse numerical nutrients
        parsed_nutrients: Dict[str, float] = {}
        nutrient_key_map = {
            "total_sugars": "sugar",
            "sugar": "sugar",
            "added_sugars": "added_sugars",
            "sodium": "sodium",
            "salt": "salt",
            "total_fat": "total_fat",
            "saturated_fat": "saturated_fat",
            "trans_fat": "trans_fat",
            "energy": "energy",
            "dietary_fiber": "dietary_fiber"
        }
        for k, v in nutrition_facts.items():
            mapped_k = nutrient_key_map.get(k.lower())
            if mapped_k:
                num_v = NutritionAnalyzer.parse_numeric_value(v)
                if num_v is not None:
                    parsed_nutrients[mapped_k] = num_v

        for rule in self.demographic_rules:
            group_name = rule.get("group", "General")
            matched_reasons = []

            # 1. Evaluate Nutrient Conditions
            for cond in rule.get("nutrient_conditions", []):
                n_key = cond.get("nutrient")
                op = cond.get("operator", ">=")
                limit_val = cond.get("value", 0.0)
                reason_template = cond.get("reason", f"High {n_key} level.")

                actual_val = parsed_nutrients.get(n_key)
                if actual_val is not None:
                    if op == ">=" and actual_val >= limit_val:
                        matched_reasons.append(reason_template)
                    elif op == ">" and actual_val > limit_val:
                        matched_reasons.append(reason_template)

            # 2. Evaluate Ingredient Triggers
            matched_ingredients = []
            for trigger in rule.get("ingredient_triggers", []):
                if re.search(r"\b" + re.escape(trigger.lower()) + r"\b", ingredients_blob):
                    matched_ingredients.append(trigger.title())

            if matched_ingredients:
                matched_reasons.append(f"Contains triggering ingredient(s): {', '.join(set(matched_ingredients[:3]))}.")

            # 3. Evaluate INS Additive Triggers
            matched_ins = []
            for ins_trigger in rule.get("ins_triggers", []):
                norm_trigger = re.sub(r"[-\s]", "", ins_trigger.upper())
                for present_ins in normalized_ins_set:
                    if norm_trigger in present_ins or present_ins in norm_trigger:
                        matched_ins.append(ins_trigger)

            if matched_ins:
                matched_reasons.append(f"Contains additive(s) of clinical concern: {', '.join(set(matched_ins))}.")

            # If any condition fired, generate DemographicAlert
            if matched_reasons:
                consolidated_reason = " ".join(matched_reasons)
                alerts.append(DemographicAlert(
                    group=group_name,
                    reason=consolidated_reason,
                    risk_level=rule.get("risk_level", "High"),
                    recommendation=rule.get("recommendation")
                ))

        return alerts


# Singleton instance
_DEFAULT_DEMO_ANALYZER: Optional[DemographicAnalyzer] = None


def get_demographic_analyzer(rules_path: Path = DEFAULT_HEALTH_RULES_JSON) -> DemographicAnalyzer:
    """Returns singleton instance of DemographicAnalyzer."""
    global _DEFAULT_DEMO_ANALYZER
    if _DEFAULT_DEMO_ANALYZER is None:
        _DEFAULT_DEMO_ANALYZER = DemographicAnalyzer(rules_path=rules_path)
    return _DEFAULT_DEMO_ANALYZER

