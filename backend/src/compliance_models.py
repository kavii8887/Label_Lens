"""
src/compliance_models.py
==============================================================================
Module: Pydantic Validation Models for AI Compliance Engine
Project: LabelLens – AI Powered Food Label Auditor (Part 6: AI Compliance Engine)
Description:
    Defines strict, validated Pydantic v2 data models for the explainable
    AI compliance evaluation system:
    - Violation: Specific regulatory breaches with severity and clause citations
    - ComplianceWarning: Non-critical ambiguities, omissions, or label warnings
    - MatchedRule: Statutory standards compared against label entities
    - MissingField: Mandatory or recommended label elements that are absent
    - ComplianceResult: Complete structured compliance verdict and explainable report
==============================================================================
"""

from typing import List, Optional, Literal
from pydantic import BaseModel, Field


class Violation(BaseModel):
    """Represents a specific statutory or regulatory breach found on the food label."""
    issue: str = Field(..., description="Clear explanation of the regulatory violation or discrepancy.")
    severity: Literal["High", "Medium", "Low"] = Field(..., description="Severity level of the violation.")
    clause: str = Field(..., description="Exact FSSAI statutory regulation or clause violated.")
    regulation_source: Optional[str] = Field(None, description="Source PDF document (e.g. labelling_display.pdf).")


class ComplianceWarning(BaseModel):
    """Represents a non-critical ambiguity, borderline claim, or advisory concern."""
    message: str = Field(..., description="Warning description.")
    category: Literal["Label Clarity", "Omission", "Discrepancy", "Format", "General"] = Field(
        default="General", description="Category of the warning."
    )


class MatchedRule(BaseModel):
    """Represents an official FSSAI regulation that was cross-referenced against the label."""
    rule_name: str = Field(..., description="Title of the statutory requirement.")
    clause_citation: str = Field(..., description="Official clause citation and document name.")
    statutory_requirement: str = Field(..., description="What the law mandates.")
    compliance_status: Literal["Compliant", "Non-Compliant", "Needs Review"] = Field(
        ..., description="Whether the food label satisfies this statutory requirement."
    )


class MissingField(BaseModel):
    """Represents an absent or illegible mandatory/recommended food label declaration."""
    field_name: str = Field(..., description="Name of the missing packaging element (e.g. FSSAI License).")
    statutory_requirement: str = Field(..., description="Statutory mandate requiring this element.")
    importance: Literal["Mandatory", "Recommended"] = Field(
        default="Mandatory", description="Legal importance level."
    )


class ComplianceResult(BaseModel):
    """
    Comprehensive, explainable AI compliance audit report.
    Produced by the LLM reasoning over extracted OCR data and retrieved FSSAI regulations.
    """
    status: Literal["Compliant", "Needs Review", "Potentially Non-Compliant"] = Field(
        ..., description="Overall statutory compliance determination."
    )
    score: int = Field(
        ..., ge=0, le=100, description="Quantitative compliance score from 0 (total breach) to 100 (fully compliant)."
    )
    violations: List[Violation] = Field(default_factory=list, description="List of detected regulatory breaches.")
    warnings: List[ComplianceWarning] = Field(default_factory=list, description="List of cautionary advisories.")
    matched_rules: List[MatchedRule] = Field(default_factory=list, description="Statutory FSSAI rules evaluated.")
    missing_information: List[MissingField] = Field(default_factory=list, description="Missing statutory declarations.")
    reasoning: str = Field(..., description="Detailed, explainable legal reasoning narrative citing FSSAI evidence.")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Model confidence score in the evaluation (0.0 to 1.0).")
    model_used: Optional[str] = Field("Qwen2.5", description="LLM model identifier used for analysis.")
    audit_timestamp: Optional[str] = Field(None, description="ISO timestamp of audit generation.")

