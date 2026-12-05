"""
src/health_models.py
==============================================================================
Module: Pydantic Validation Models for Health Risk Analysis Engine
Project: LabelLens – AI Powered Food Label Auditor (Part 7: Health Risk Analysis)
Description:
    Defines strict, validated Pydantic v2 data models for the rule-based
    and evidence-grounded health risk evaluation system:
    - HealthWarning (Warning): Ingredient or additive specific health risk alerts
    - HighNutrient: Elevated critical dietary nutrients
    - DemographicAlert: Target population vulnerability alerts (Diabetics, Children, etc.)
    - NutritionRisk: Detailed nutritional parameter classification (Low/Medium/High)
    - HealthReport: Complete structured health assessment output payload
==============================================================================
"""

from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field


class HealthWarning(BaseModel):
    """Specific health warning triggered by an ingredient or additive."""
    ingredient: str = Field(..., description="Name or INS code of triggering ingredient/additive.")
    risk: str = Field(..., description="Evidence-based biological or clinical risk explanation.")
    severity: Literal["High", "Medium", "Low"] = Field(..., description="Severity level of the health risk.")
    category: Optional[str] = Field("General", description="Category (e.g. Additive, Synthetic Colour, Trans Fat).")
    reference: Optional[str] = Field(None, description="Scientific or regulatory source citation.")


# Alias Warning for compatibility with user specification
Warning = HealthWarning


class HighNutrient(BaseModel):
    """Nutrient detected at a high or concerning concentration."""
    nutrient: str = Field(..., description="Nutrient name (e.g. Sugar, Sodium, Saturated Fat).")
    value: str = Field(..., description="Extracted numerical amount with unit (e.g. '28g', '750mg').")
    threshold: Optional[str] = Field(None, description="Applicable high-risk threshold standard.")
    risk_direction: Optional[str] = Field("higher_is_worse", description="Risk trend direction.")


class DemographicAlert(BaseModel):
    """Personalized health advisory for specific medical or demographic cohorts."""
    group: str = Field(..., description="Target cohort (e.g. Diabetics, Children, Hypertension Patients).")
    reason: str = Field(..., description="Clinical or nutritional rationale for the advisory.")
    risk_level: Optional[Literal["High", "Medium", "Low"]] = Field("High", description="Cohort risk level.")
    recommendation: Optional[str] = Field(None, description="Actionable dietary guidance.")


class NutritionRisk(BaseModel):
    """Granular nutritional component classification against statutory benchmarks."""
    nutrient: str = Field(..., description="Nutrient parameter name.")
    amount_value: Optional[float] = Field(None, description="Parsed numerical value per 100g/ml.")
    unit: str = Field(..., description="Unit of measurement (g, mg, kcal).")
    risk_level: Literal["Low", "Medium", "High", "Not Specified"] = Field(
        ..., description="Risk tier based on FSSAI/WHO thresholds."
    )
    benchmark_standard: str = Field(default="FSSAI & WHO Guidelines", description="Standard benchmark used.")
    health_implication: Optional[str] = Field(None, description="Clinical impact associated with this level.")


class HealthReport(BaseModel):
    """
    Comprehensive structured health risk audit report.
    Integrates ingredient intelligence, additive hazards, nutritional risk tiers,
    and demographic alerts into a single deterministic evaluation.
    """
    health_score: int = Field(
        ..., ge=0, le=100, description="Overall nutritional health score from 0 (very unhealthy) to 100 (wholesome/healthy)."
    )
    overall_risk: Literal["Low", "Medium", "High"] = Field(
        ..., description="Overall health hazard tier."
    )
    warnings: List[HealthWarning] = Field(
        default_factory=list, description="Ingredient and chemical additive health risk warnings."
    )
    high_nutrients: List[HighNutrient] = Field(
        default_factory=list, description="List of nutrients exceeding high-risk threshold levels."
    )
    demographic_alerts: List[DemographicAlert] = Field(
        default_factory=list, description="Demographic-specific advisories (Diabetics, Children, etc.)."
    )
    nutrition_breakdown: List[NutritionRisk] = Field(
        default_factory=list, description="Detailed per-nutrient risk classification."
    )
    ingredient_insights: List[Dict[str, Any]] = Field(
        default_factory=list, description="Database intelligence for detected ingredients."
    )
    health_summary: Optional[str] = Field(
        None, description="Explainable executive summary explaining the score and primary concerns."
    )
    evaluation_timestamp: Optional[str] = Field(
        None, description="ISO timestamp of health analysis execution."
    )

