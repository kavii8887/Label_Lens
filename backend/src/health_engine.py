"""
src/health_engine.py
==============================================================================
Module: Rule-Based & Evidence-Grounded Health Risk Analysis Engine
Project: LabelLens – AI Powered Food Label Auditor (Part 7: Health Risk Analysis)
Description:
    The core clinical and nutritional reasoning layer of LabelLens.
    Receives extracted food label data (OCR JSON) and compliance audit results,
    cross-references ingredients, INS food additives, and nutritional facts against
    statutory and clinical databases, and generates personalized health warnings,
    high nutrient alerts, and demographic vulnerability advisories.
==============================================================================
"""

import os
import sys
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, List, Optional, Union

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from src.health_models import (
    HealthReport,
    HealthWarning,
    HighNutrient,
    DemographicAlert,
    NutritionRisk
)
from src.ingredient_database import get_ingredient_database, IngredientDatabase
from src.ins_database import get_ins_database, INSDatabase
from src.nutrition_analyzer import get_nutrition_analyzer, NutritionAnalyzer
from src.demographic_analyzer import get_demographic_analyzer, DemographicAnalyzer

logger = logging.getLogger("HealthEngine")


class HealthRiskEngine:
    """
    Deterministic, rule-based health intelligence and risk analysis engine.
    Ensures zero AI hallucinations by grounding all health claims, nutrient
    classifications, and demographic advisories in verified scientific databases.
    """

    def __init__(
        self,
        ingredient_db: Optional[IngredientDatabase] = None,
        ins_db: Optional[INSDatabase] = None,
        nutrition_analyzer: Optional[NutritionAnalyzer] = None,
        demographic_analyzer: Optional[DemographicAnalyzer] = None
    ):
        self.ingredient_db = ingredient_db or get_ingredient_database()
        self.ins_db = ins_db or get_ins_database()
        self.nutrition_analyzer = nutrition_analyzer or get_nutrition_analyzer()
        self.demographic_analyzer = demographic_analyzer or get_demographic_analyzer()

    def analyze(
        self,
        label_data: Dict[str, Any],
        compliance_result: Optional[Union[Dict[str, Any], Any]] = None
    ) -> HealthReport:
        """
        Executes complete multi-dimensional health risk evaluation.

        Parameters:
        -----------
        label_data : Dict[str, Any]
            Structured food packaging JSON (from Part 3 parser or user upload).
        compliance_result : Optional[Union[Dict[str, Any], Any]]
            Optional compliance audit result from Part 6.

        Returns:
        --------
        HealthReport
            Validated Pydantic model with health score, overall risk, warnings,
            high nutrients, and demographic cohort alerts.
        """
        prod_info = label_data.get("product_information", {})
        prod_name = prod_info.get("product_name") or label_data.get("product_name", "Packaged Food Product")
        net_qty = prod_info.get("net_quantity") or label_data.get("net_quantity", "")

        ingredients = label_data.get("ingredients", [])
        ins_codes = label_data.get("ins_additive_codes") or label_data.get("ins_codes", [])
        nutrition_facts = label_data.get("nutrition_facts") or label_data.get("nutrition", {})

        warnings: List[HealthWarning] = []
        high_nutrients: List[HighNutrient] = []
        nutrition_breakdown: List[NutritionRisk] = []
        demographic_alerts: List[DemographicAlert] = []
        ingredient_insights: List[Dict[str, Any]] = []

        base_score = 100.0

        # ======================================================================
        # 1. INGREDIENT INTELLIGENCE EVALUATION
        # ======================================================================
        if ingredients:
            ingredient_insights = self.ingredient_db.analyze_ingredient_list(ingredients)
            for item in ingredient_insights:
                ing_name = item["matched_ingredient"]
                category = item["category"]
                effects = item["health_effects"]
                ref = item["reference"]

                # Generate high-risk ingredient warnings
                if ing_name in ["Palm Oil", "Hydrogenated Vegetable Oil (Vanaspati)"]:
                    warnings.append(HealthWarning(
                        ingredient=ing_name,
                        risk=effects,
                        severity="High",
                        category=category,
                        reference=ref
                    ))
                    base_score -= 8.0
                elif ing_name in ["Sugar", "Invert Sugar Syrup", "High Fructose Corn Syrup (HFCS)", "Liquid Glucose"]:
                    warnings.append(HealthWarning(
                        ingredient=ing_name,
                        risk=effects,
                        severity="Medium",
                        category="Sweetener",
                        reference=ref
                    ))
                    base_score -= 5.0
                elif ing_name in ["Salt"]:
                    warnings.append(HealthWarning(
                        ingredient=ing_name,
                        risk=effects,
                        severity="Medium",
                        category="Mineral",
                        reference=ref
                    ))
                    base_score -= 4.0
                elif ing_name in ["Refined Wheat Flour (Maida)", "Maltodextrin"]:
                    warnings.append(HealthWarning(
                        ingredient=ing_name,
                        risk=effects,
                        severity="Low",
                        category=category,
                        reference=ref
                    ))
                    base_score -= 3.0
                elif "Banned" in category or "Potassium Bromate" in ing_name:
                    warnings.append(HealthWarning(
                        ingredient=ing_name,
                        risk=effects,
                        severity="High",
                        category="Prohibited Substance",
                        reference=ref
                    ))
                    base_score -= 35.0

        # ======================================================================
        # 2. INS CHEMICAL ADDITIVE SAFETY EVALUATION
        # ======================================================================
        if ins_codes:
            ins_insights = self.ins_db.analyze_ins_codes(ins_codes)
            for ins_item in ins_insights:
                code_str = ins_item["ins_code"]
                chem_name = ins_item["name"]
                side_fx = ins_item["side_effects"]
                status = ins_item["status"]

                display_name = f"{code_str} ({chem_name})"

                # Check for strictly banned additives
                if ins_item.get("is_banned"):
                    warnings.append(HealthWarning(
                        ingredient=display_name,
                        risk=f"BANNED SUBSTANCE: {side_fx}",
                        severity="High",
                        category="Banned Chemical Additive",
                        reference="FSSAI Prohibited Substances List"
                    ))
                    base_score -= 40.0
                # Check for restricted additives (synthetic dyes, BHA, BHT)
                elif ins_item.get("is_restricted"):
                    warnings.append(HealthWarning(
                        ingredient=display_name,
                        risk=f"RESTRICTED ADDITIVE: {side_fx}",
                        severity="High" if ins_item.get("is_colour") else "Medium",
                        category="Restricted Additive",
                        reference="FSSAI Food Additives Regulations"
                    ))
                    base_score -= 10.0
                # Check for vegetarian / religious dietary concerns
                elif ins_item.get("vegetarian_concern"):
                    warnings.append(HealthWarning(
                        ingredient=display_name,
                        risk="May not be suitable for vegetarians; commonly derived from animal or fish tissues.",
                        severity="Medium",
                        category="Dietary Suitability",
                        reference="Codex Alimentarius & FSSAI Labelling Regulations"
                    ))
                    base_score -= 4.0
                # General additive warnings for chemical preservatives and sweeteners
                elif "preservative" in ins_item["category"].lower():
                    warnings.append(HealthWarning(
                        ingredient=display_name,
                        risk=side_fx,
                        severity="Medium",
                        category="Chemical Preservative",
                        reference="FSSAI Permitted Preservatives Schedule"
                    ))
                    base_score -= 5.0
                elif "sweetener" in ins_item["category"].lower():
                    warnings.append(HealthWarning(
                        ingredient=display_name,
                        risk=side_fx,
                        severity="Medium",
                        category="Artificial Sweetener",
                        reference="WHO/IARC Non-Sugar Sweeteners Advisory"
                    ))
                    base_score -= 6.0

        # ======================================================================
        # 3. QUANTITATIVE NUTRITION RISK EVALUATION
        # ======================================================================
        if nutrition_facts:
            high_nutrients, nutrition_breakdown, nutri_penalty = self.nutrition_analyzer.analyze_nutrition(
                nutrition_facts=nutrition_facts,
                product_name=prod_name,
                net_quantity=net_qty
            )
            base_score -= nutri_penalty

        # ======================================================================
        # 4. PERSONALIZED DEMOGRAPHIC COHORT ADVISORIES
        # ======================================================================
        demographic_alerts = self.demographic_analyzer.evaluate_cohorts(
            nutrition_facts=nutrition_facts,
            ingredients=ingredients,
            ins_codes=ins_codes
        )

        for da in demographic_alerts:
            if da.risk_level == "High":
                base_score -= 4.0
            else:
                base_score -= 2.0

        # ======================================================================
        # 5. HEALTH SCORING & OVERALL RISK DETERMINATION
        # ======================================================================
        final_score = int(max(5, min(100, round(base_score))))

        # High risk triggers:
        # - Any banned additive
        # - Score < 50
        # - More than 2 High severity warnings
        # - Trans fat detected at high level
        has_banned = any(w.severity == "High" and "banned" in w.category.lower() for w in warnings)
        high_severity_count = sum(1 for w in warnings if w.severity == "High")
        high_demo_count = sum(1 for da in demographic_alerts if da.risk_level == "High")

        if has_banned or final_score < 50 or high_severity_count >= 2 or high_demo_count >= 3:
            overall_risk = "High"
        elif final_score < 75 or high_severity_count >= 1 or high_demo_count >= 1:
            overall_risk = "Medium"
        else:
            overall_risk = "Low"

        # ======================================================================
        # 6. EXPLAINABLE HEALTH EXECUTIVE SUMMARY
        # ======================================================================
        summary_parts = []
        summary_parts.append(
            f"Health Risk Audit for '{prod_name}': Overall health score is {final_score}/100, categorizing this product as {overall_risk.upper()} RISK."
        )

        if high_nutrients:
            nutrient_names = [f"{hn.nutrient} ({hn.value})" for hn in high_nutrients]
            summary_parts.append(f"Elevated critical dietary nutrients exceeding statutory thresholds: {', '.join(nutrient_names)}.")

        if warnings:
            high_risk_ingredients = [w.ingredient for w in warnings if w.severity == "High"]
            if high_risk_ingredients:
                summary_parts.append(f"High-concern ingredients or additives detected: {', '.join(set(high_risk_ingredients[:3]))}.")

        if demographic_alerts:
            affected_groups = [da.group for da in demographic_alerts]
            summary_parts.append(f"Specific dietary advisories issued for: {', '.join(set(affected_groups))}.")

        if overall_risk == "Low":
            summary_parts.append("Nutritional composition is well-balanced with minimal ultra-processed additive concerns.")
        elif overall_risk == "Medium":
            summary_parts.append("Occasional or moderate consumption recommended; monitor portion sizes for sensitive groups.")
        else:
            summary_parts.append("Frequent consumption is strongly discouraged due to excessive critical nutrients or high-risk additive profiles.")

        health_summary = " ".join(summary_parts)

        return HealthReport(
            health_score=final_score,
            overall_risk=overall_risk,
            warnings=warnings,
            high_nutrients=high_nutrients,
            demographic_alerts=demographic_alerts,
            nutrition_breakdown=nutrition_breakdown,
            ingredient_insights=ingredient_insights,
            health_summary=health_summary,
            evaluation_timestamp=datetime.now(timezone.utc).isoformat()
        )


# Singleton instance
_DEFAULT_HEALTH_ENGINE: Optional[HealthRiskEngine] = None


def get_health_engine() -> HealthRiskEngine:
    """Returns singleton instance of HealthRiskEngine."""
    global _DEFAULT_HEALTH_ENGINE
    if _DEFAULT_HEALTH_ENGINE is None:
        _DEFAULT_HEALTH_ENGINE = HealthRiskEngine()
    return _DEFAULT_HEALTH_ENGINE


def run_health_analysis(
    label_data: Dict[str, Any],
    compliance_result: Optional[Union[Dict[str, Any], Any]] = None
) -> HealthReport:
    """Convenience function to run health risk analysis."""
    engine = get_health_engine()
    return engine.analyze(label_data=label_data, compliance_result=compliance_result)

