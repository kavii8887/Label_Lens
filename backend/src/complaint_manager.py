"""
src/complaint_manager.py
==============================================================================
Module: Official Regulatory Complaint Generator & Manager
Project: LabelLens – AI Powered Food Label Auditor (Part 8: Dashboard & Reporting)
Description:
    Prepares, validates, and locally archives formal regulatory complaint files
    for non-compliant or deceptive packaged food products.
    Compiles statutory violations, packaging evidence, nutritional risks,
    and manufacturer details into standardized complaint dossiers ready
    for submission to FSSAI (InGram / FoSCoS portal) or National Consumer Helpline (NCH).
==============================================================================
"""

import os
import re
import json
import uuid
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, List, Optional, Union

logger = logging.getLogger("ComplaintManager")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_COMPLAINTS_DIR = PROJECT_ROOT / "complaints"
DEFAULT_COMPLAINTS_DIR.mkdir(parents=True, exist_ok=True)


class ComplaintManager:
    """
    Prepares, structures, and archives official consumer/statutory complaint dossiers
    based on LabelLens audit findings.
    """

    def __init__(self, complaints_dir: Union[str, Path] = DEFAULT_COMPLAINTS_DIR):
        self.complaints_dir = Path(complaints_dir)
        self.complaints_dir.mkdir(parents=True, exist_ok=True)

    @staticmethod
    def generate_complaint_id() -> str:
        """Generates a standardized statutory complaint tracking ID."""
        date_str = datetime.now(timezone.utc).strftime("%Y%m%d")
        random_suffix = uuid.uuid4().hex[:6].upper()
        return f"COMP-FSSAI-{date_str}-{random_suffix}"

    def prepare_complaint(
        self,
        label_data: Dict[str, Any],
        compliance_data: Optional[Union[Dict[str, Any], Any]] = None,
        health_data: Optional[Union[Dict[str, Any], Any]] = None,
        user_remarks: Optional[str] = None,
        complainant_type: str = "Consumer / Independent Food Auditor"
    ) -> Dict[str, Any]:
        """
        Synthesizes an official regulatory complaint structure from audit results.

        Parameters:
        -----------
        label_data : Dict[str, Any]
            Extracted structured packaging information.
        compliance_data : Optional[Union[Dict[str, Any], Any]]
            Statutory compliance evaluation results from Part 6.
        health_data : Optional[Union[Dict[str, Any], Any]]
            Health risk assessment results from Part 7.
        user_remarks : Optional[str]
            Optional consumer notes or purchase circumstances.
        complainant_type : str
            Classification of filing entity.

        Returns:
        --------
        Dict[str, Any]
            Structured complaint dictionary.
        """
        complaint_id = self.generate_complaint_id()
        now_iso = datetime.now(timezone.utc).isoformat()

        # Extract product & manufacturer details
        prod_info = label_data.get("product_information", {})
        prod_name = prod_info.get("product_name") or label_data.get("product_name", "Packaged Food Product")
        net_qty = prod_info.get("net_quantity") or label_data.get("net_quantity", "Not Declared")
        dietary_type = prod_info.get("dietary_type") or label_data.get("dietary_type", "Not Declared")

        reg_details = label_data.get("regulatory_details", {})
        fssai_lic = reg_details.get("fssai_license_number") or label_data.get("fssai_license", "Not Declared")

        dates = label_data.get("manufacturing_and_expiry", {})
        mfg_date = dates.get("manufacturing_date") or label_data.get("manufacturing_date", "Not Available")
        exp_date = dates.get("expiry_date") or label_data.get("expiry_date", "Not Available")
        batch_no = dates.get("batch_number") or label_data.get("batch_number", "Not Available")

        # Convert compliance object to dict if Pydantic model
        comp_dict = compliance_data.model_dump() if hasattr(compliance_data, "model_dump") else (compliance_data or {})
        health_dict = health_data.model_dump() if hasattr(health_data, "model_dump") else (health_data or {})

        # Extract Violations
        raw_violations = comp_dict.get("violations", [])
        formatted_violations = []
        for idx, v in enumerate(raw_violations, 1):
            if isinstance(v, dict):
                formatted_violations.append({
                    "violation_number": idx,
                    "issue": v.get("issue", "Unspecified regulatory violation"),
                    "severity": v.get("severity", "Medium"),
                    "statutory_clause": v.get("clause", "FSSAI Regulations 2020"),
                    "regulation_source": v.get("regulation_source", "labelling_display.pdf")
                })

        # Missing Mandatory Declarations
        missing_fields = comp_dict.get("missing_information", [])
        formatted_missing = []
        for m in missing_fields:
            if isinstance(m, dict):
                formatted_missing.append({
                    "declaration_field": m.get("field_name"),
                    "mandate": m.get("statutory_requirement"),
                    "importance": m.get("importance", "Mandatory")
                })

        # Critical Health Hazards
        health_warnings = health_dict.get("warnings", [])
        high_nutrients = health_dict.get("high_nutrients", [])
        demographic_alerts = health_dict.get("demographic_alerts", [])

        # Overall severity assessment
        has_high_violation = any(v.get("severity") == "High" for v in formatted_violations)
        has_banned_additive = any("banned" in str(w.get("category", "")).lower() for w in health_warnings if isinstance(w, dict))
        if has_banned_additive or has_high_violation:
            overall_severity = "Critical / High Priority"
        elif formatted_violations or len(formatted_missing) >= 2:
            overall_severity = "Medium Priority"
        else:
            overall_severity = "Routine Regulatory Review"

        # Evidence Summary
        ingredients_list = label_data.get("ingredients", [])
        claims_list = label_data.get("claims", [])
        ins_codes = label_data.get("ins_additive_codes", [])

        evidence_summary = {
            "declared_ingredients": ingredients_list,
            "declared_claims": claims_list,
            "detected_ins_codes": ins_codes,
            "statutory_compliance_score": f"{comp_dict.get('score', 'N/A')}/100",
            "statutory_compliance_verdict": comp_dict.get("status", "Under Review"),
            "nutritional_health_score": f"{health_dict.get('health_score', 'N/A')}/100",
            "health_hazard_tier": health_dict.get("overall_risk", "Unclassified")
        }

        # Build official complaint narrative
        narrative_lines = [
            f"FORMAL STATUTORY COMPLAINT REGARDING FOOD PACKAGING & LABELLING VIOLATION",
            f"Product: '{prod_name}' (FSSAI License: {fssai_lic}, Batch: {batch_no}).",
            f"Filing Basis: Digital audit performed by LabelLens AI Food Label Auditor detected {len(formatted_violations)} statutory violation(s) and {len(formatted_missing)} missing mandatory declaration(s)."
        ]
        if formatted_violations:
            narrative_lines.append("Principal Violations:")
            for v in formatted_violations:
                narrative_lines.append(f"- [{v['severity']} Severity] {v['issue']} (Breach of {v['statutory_clause']}).")
        if formatted_missing:
            narrative_lines.append(f"Missing Mandatory Declarations: {', '.join([m['declaration_field'] for m in formatted_missing])}.")
        if user_remarks:
            narrative_lines.append(f"Complainant Remarks: {user_remarks}")

        complaint_payload = {
            "complaint_id": complaint_id,
            "filing_timestamp": now_iso,
            "filing_status": "Prepared for Submission",
            "target_authorities": [
                "Food Safety and Standards Authority of India (FSSAI) - National Consumer Portal",
                "National Consumer Helpline (NCH), Ministry of Consumer Affairs",
                "State Food Safety Commissionerate"
            ],
            "complainant_type": complainant_type,
            "product_details": {
                "product_name": prod_name,
                "net_quantity": net_qty,
                "dietary_classification": dietary_type,
                "fssai_license_number": fssai_lic,
                "manufacturing_date": mfg_date,
                "expiry_date": exp_date,
                "batch_number": batch_no
            },
            "complaint_assessment": {
                "overall_severity": overall_severity,
                "total_violations_count": len(formatted_violations),
                "total_missing_declarations_count": len(formatted_missing),
                "violations_detail": formatted_violations,
                "missing_declarations_detail": formatted_missing
            },
            "public_health_concerns": {
                "health_hazard_tier": health_dict.get("overall_risk", "N/A"),
                "high_nutrients_detected": high_nutrients,
                "vulnerable_demographic_alerts": demographic_alerts,
                "additive_warnings": health_warnings
            },
            "audit_evidence": evidence_summary,
            "formal_complaint_narrative": " ".join(narrative_lines),
            "user_remarks": user_remarks or "Audited and flagged by LabelLens Automated Food Label Audit System."
        }

        return complaint_payload

    def save_complaint(
        self,
        complaint_payload: Dict[str, Any],
        custom_filename: Optional[str] = None
    ) -> Path:
        """
        Saves the structured complaint payload to a JSON file in the complaints directory.

        Parameters:
        -----------
        complaint_payload : Dict[str, Any]
            The complaint dictionary returned by prepare_complaint().
        custom_filename : Optional[str]
            Optional filename. Defaults to '<complaint_id>.json'.

        Returns:
        --------
        Path
            Absolute path to the saved complaint JSON file.
        """
        complaint_id = complaint_payload.get("complaint_id", self.generate_complaint_id())
        filename = custom_filename or f"{complaint_id}.json"
        out_path = self.complaints_dir / filename

        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(complaint_payload, f, indent=2, ensure_ascii=False)

        logger.info(f"Complaint successfully archived: {out_path.resolve()}")
        return out_path

    def list_complaints(self) -> List[Dict[str, Any]]:
        """Lists all archived complaints in the complaints directory."""
        complaint_files = sorted(self.complaints_dir.glob("*.json"), reverse=True)
        results = []
        for f in complaint_files:
            try:
                with open(f, "r", encoding="utf-8") as jf:
                    data = json.load(jf)
                results.append({
                    "file_name": f.name,
                    "file_path": str(f.resolve()),
                    "complaint_id": data.get("complaint_id", f.stem),
                    "product_name": data.get("product_details", {}).get("product_name", "Unknown"),
                    "severity": data.get("complaint_assessment", {}).get("overall_severity", "Medium"),
                    "timestamp": data.get("filing_timestamp", ""),
                    "violations_count": data.get("complaint_assessment", {}).get("total_violations_count", 0)
                })
            except Exception as e:
                logger.warning(f"Failed to read complaint file {f.name}: {e}")
        return results


# Module-level singleton instance
_DEFAULT_COMPLAINT_MANAGER: Optional[ComplaintManager] = None


def get_complaint_manager(complaints_dir: Union[str, Path] = DEFAULT_COMPLAINTS_DIR) -> ComplaintManager:
    """Returns singleton instance of ComplaintManager."""
    global _DEFAULT_COMPLAINT_MANAGER
    if _DEFAULT_COMPLAINT_MANAGER is None:
        _DEFAULT_COMPLAINT_MANAGER = ComplaintManager(complaints_dir=complaints_dir)
    return _DEFAULT_COMPLAINT_MANAGER

