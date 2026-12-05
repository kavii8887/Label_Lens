"""
src/complaint_generator.py
==============================================================================
Module: Professional Regulatory Complaint Generator & Template Compiler
Project: LabelLens – AI Powered Food Label Auditor (Part 9: Complaint & Communication)
Description:
    Transforms food label audit artifacts (extracted entities, statutory compliance
    violations, health risks, and retrieved FSSAI gazette clauses) into a formal,
    legally grounded Complaint Object.
    Compiles formal complaint letters, email drafts, and WhatsApp alerts using
    customizable templates in templates/.
==============================================================================
"""

import os
import re
import uuid
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, List, Optional, Union

logger = logging.getLogger("ComplaintGenerator")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
TEMPLATES_DIR = PROJECT_ROOT / "templates"
DEFAULT_COMPLAINT_TEMPLATE = TEMPLATES_DIR / "complaint_template.txt"
DEFAULT_EMAIL_TEMPLATE = TEMPLATES_DIR / "email_template.txt"
DEFAULT_WHATSAPP_TEMPLATE = TEMPLATES_DIR / "whatsapp_template.txt"


class ComplaintGenerator:
    """
    Constructs formal complaint dossiers, standardized metadata,
    and cross-platform communication drafts.
    """

    def __init__(
        self,
        complaint_template_path: Path = DEFAULT_COMPLAINT_TEMPLATE,
        email_template_path: Path = DEFAULT_EMAIL_TEMPLATE,
        whatsapp_template_path: Path = DEFAULT_WHATSAPP_TEMPLATE
    ):
        self.complaint_template_path = Path(complaint_template_path)
        self.email_template_path = Path(email_template_path)
        self.whatsapp_template_path = Path(whatsapp_template_path)

        self._load_templates()

    def _load_templates(self):
        """Loads text templates from disk with robust fallbacks."""
        self.complaint_tpl = (
            self.complaint_template_path.read_text(encoding="utf-8")
            if self.complaint_template_path.exists()
            else "COMPLAINT: {product_name} - {violation_summary}"
        )
        self.email_tpl = (
            self.email_template_path.read_text(encoding="utf-8")
            if self.email_template_path.exists()
            else "Subject: Regulatory Complaint: {product_name}\n\n{violation_summary}"
        )
        self.whatsapp_tpl = (
            self.whatsapp_template_path.read_text(encoding="utf-8")
            if self.whatsapp_template_path.exists()
            else "🚨 ALERT: {product_name} - {violation_summary}"
        )

    @staticmethod
    def generate_complaint_id() -> str:
        """Generates a standardized statutory tracking ID."""
        date_str = datetime.now(timezone.utc).strftime("%Y%m%d")
        random_suffix = uuid.uuid4().hex[:6].upper()
        return f"COMP-FSSAI-{date_str}-{random_suffix}"

    def generate_complaint(
        self,
        label_data: Dict[str, Any],
        compliance_data: Optional[Union[Dict[str, Any], Any]] = None,
        health_data: Optional[Union[Dict[str, Any], Any]] = None,
        retrieved_regulations: Optional[List[Dict[str, Any]]] = None,
        user_remarks: Optional[str] = None,
        organization_name: Optional[str] = None,
        inspection_date: Optional[str] = None,
        inspection_location: Optional[str] = None,
        inspector_name: Optional[str] = None,
        descriptive_summary: Optional[str] = None,
        product_image: Optional[str] = None,
        action_recommended: Optional[str] = None,
        batch_number_override: Optional[str] = None,
        attached_pdf_path: Optional[str] = None,
        attached_json_path: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Compiles the complete formal Complaint Object.

        Parameters:
        -----------
        label_data : Dict[str, Any]
            Extracted structured packaging information.
        compliance_data : Optional[Union[Dict[str, Any], Any]]
            Compliance audit result from Part 6.
        health_data : Optional[Union[Dict[str, Any], Any]]
            Health risk evaluation from Part 7.
        retrieved_regulations : Optional[List[Dict[str, Any]]]
            Retrieved FSSAI clauses from Part 5.
        user_remarks : Optional[str]
            Optional consumer remarks or purchase context.
        organization_name : Optional[str]
            Inspecting organization or consumer body.
        inspection_date : Optional[str]
            Inspection or audit date.
        inspection_location : Optional[str]
            Retail store, city, state location of purchase/inspection.
        inspector_name : Optional[str]
            Name and designation of auditor/inspector.
        descriptive_summary : Optional[str]
            User-written executive summary of findings.
        product_image : Optional[str]
            Physical evidence photograph path or base64.
        action_recommended : Optional[str]
            Statutory action requested (e.g. Notice, Recall).
        attached_pdf_path : Optional[str]
            File path of generated PDF audit report.
        attached_json_path : Optional[str]
            File path of generated JSON audit report.

        Returns:
        --------
        Dict[str, Any]
            Complete structured complaint dictionary.
        """
        complaint_id = self.generate_complaint_id()
        now_dt = datetime.now(timezone.utc)
        timestamp_iso = now_dt.isoformat()
        timestamp_formatted = now_dt.strftime("%d %B %Y, %I:%M %p UTC")

        # Normalize Pydantic models to dicts if needed
        c_dict = compliance_data.model_dump() if hasattr(compliance_data, "model_dump") else (compliance_data or {})
        h_dict = health_data.model_dump() if hasattr(health_data, "model_dump") else (health_data or {})

        # Extract product & manufacturer details
        prod_info = label_data.get("product_information", {})
        product_name = prod_info.get("product_name") or label_data.get("product_name", "Packaged Food Product")
        net_quantity = prod_info.get("net_quantity") or label_data.get("net_quantity", "Not Declared")
        dietary_type = prod_info.get("dietary_type") or label_data.get("dietary_type", "Not Declared")

        # Derive brand and manufacturer from product info or raw text
        brand = (
            prod_info.get("brand")
            or prod_info.get("brand_name")
            or label_data.get("brand")
            or label_data.get("brand_name")
            or product_name.split()[0]
        )
        manufacturer = (
            prod_info.get("manufacturer")
            or prod_info.get("manufacturer_details")
            or label_data.get("manufacturer")
            or label_data.get("manufacturer_details")
            or f"{brand} Consumer Products Ltd."
        )

        reg_details = label_data.get("regulatory_details", {})
        fssai_license = reg_details.get("fssai_license_number") or label_data.get("fssai_license", "Not Declared")

        dates = label_data.get("manufacturing_and_expiry", {})
        mfg_date = (
            reg_details.get("mfg_date")
            or dates.get("manufacturing_date")
            or label_data.get("manufacturing_date", "Not Available")
        )
        exp_date = (
            reg_details.get("expiry_date")
            or dates.get("expiry_date")
            or label_data.get("expiry_date", "Not Available")
        )
        batch_number = (
            reg_details.get("batch_number")
            or dates.get("batch_number")
            or label_data.get("batch_number", "Not Available")
        )

        # Violations extraction
        violations = c_dict.get("violations", [])
        missing_fields = c_dict.get("missing_information", [])

        # Format Detailed Violations
        if violations:
            det_v_lines = []
            for idx, v in enumerate(violations, 1):
                sev = v.get("severity", "Medium")
                issue = v.get("issue", "")
                clause = v.get("clause") or v.get("fssai_clause") or ""
                src = v.get("regulation_source") or v.get("source") or "labelling_display.pdf"
                det_v_lines.append(f"[{idx}] SEVERITY: {sev.upper()}\n    Issue: {issue}\n    Breach: {clause} ({src})")
            detailed_violations_text = "\n\n".join(det_v_lines)
        else:
            detailed_violations_text = "No direct statutory prohibitions breached. Minor omissions noted under mandatory declarations."

        # Format Violation Summary
        v_summary_bullets = []
        if violations:
            for v in violations:
                v_summary_bullets.append(f"• [{v.get('severity', 'Medium')} Severity] {v.get('issue')}")
        if missing_fields:
            m_names = [m.get("field_name") for m in missing_fields if isinstance(m, dict)]
            if m_names:
                v_summary_bullets.append(f"• Missing Mandatory Declarations: {', '.join(m_names)}")
        if not v_summary_bullets:
            v_summary_bullets.append("• Label evaluated as compliant; proactive consumer verification.")
        violation_summary_text = "\n".join(v_summary_bullets)

        # Format Supporting Clauses
        clause_lines = []
        if violations:
            for v in violations:
                c = v.get("clause") or v.get("fssai_clause")
                if c:
                    clause_lines.append(f"• {c} ({v.get('regulation_source', 'FSSAI Gazette')})")
        if retrieved_regulations:
            for item in retrieved_regulations[:3]:
                for r in item.get("results", [])[:1]:
                    clause_lines.append(f"• {r.get('source')} (Page {r.get('page')}) - {r.get('section_header', 'Clause')}")
        if not clause_lines:
            clause_lines.append("• Food Safety and Standards (Labelling and Display) Regulations, 2020 (Clause 5).")
        supporting_clauses_text = "\n".join(list(dict.fromkeys(clause_lines))[:5])

        # Format Health Risks
        health_bullets = []
        high_nutrients = h_dict.get("high_nutrients", [])
        if high_nutrients:
            hn_strs = [f"{hn.get('nutrient')} ({hn.get('value')})" for hn in high_nutrients]
            health_bullets.append(f"• Elevated Critical Nutrients: {', '.join(hn_strs)}")
        demographic_alerts = h_dict.get("demographic_alerts", [])
        if demographic_alerts:
            cohorts = []
            for da in demographic_alerts:
                group_name = str(da.get("group") or da.get("demographic") or "Target Group")
                reason_text = str(da.get("reason") or da.get("recommendation") or da.get("message") or "")
                r_short = (reason_text[:60] + "...") if len(reason_text) > 60 else reason_text
                cohorts.append(f"{group_name} ({r_short})" if r_short else group_name)
            if cohorts:
                health_bullets.append(f"• Vulnerable Demographic Cohorts: {'; '.join(cohorts[:2])}")
        health_warnings = h_dict.get("warnings", [])
        for hw in health_warnings[:2]:
            health_bullets.append(f"• Additive Warning: {hw.get('ingredient')} - {hw.get('risk')}")
        if not health_bullets:
            health_bullets.append("• Low acute physiological risk; balanced moderate consumption indicated.")
        health_risks_text = "\n".join(health_bullets)

        if batch_number_override and batch_number_override.strip():
            batch_number = batch_number_override.strip()

        # Inspection & Complainant details
        org_name = organization_name.strip() if organization_name and organization_name.strip() else "Consumer Food Safety Cell / Independent Auditor"
        insp_date = inspection_date.strip() if inspection_date and inspection_date.strip() else timestamp_formatted
        insp_loc = inspection_location.strip() if inspection_location and inspection_location.strip() else "Retail Market / Point of Sale"
        insp_name = inspector_name.strip() if inspector_name and inspector_name.strip() else "Verified Consumer / Food Safety Auditor"
        act_rec = action_recommended.strip() if action_recommended and action_recommended.strip() else "Initiate statutory inquiry and issue Improvement Notice under Section 32 of FSS Act, 2006."
        
        remarks_text = descriptive_summary if descriptive_summary and descriptive_summary.strip() else (user_remarks if user_remarks and user_remarks.strip() else "Audited and verified through LabelLens automated food safety compliance scanner.")

        # Severity level & Status determination
        has_high_violation = any(v.get("severity") == "High" for v in violations)
        has_banned = any("banned" in str(w.get("category", "")).lower() for w in health_warnings)
        if has_banned or has_high_violation:
            severity_level = "Critical / High Priority"
            status = "Flagged for Investigation (Severe Violations)"
        elif violations or len(missing_fields) >= 2:
            severity_level = "Medium Priority"
            status = "Pending Regulatory Review"
        else:
            severity_level = "Low Priority"
            status = "Consumer Verification Record"

        # Compilation Dictionary for Templates
        tpl_vars = {
            "complaint_id": complaint_id,
            "timestamp": timestamp_formatted,
            "organization_name": org_name,
            "inspection_date": insp_date,
            "inspection_location": insp_loc,
            "inspector_name": insp_name,
            "action_recommended": act_rec,
            "descriptive_summary": remarks_text,
            "product_name": product_name,
            "brand": brand,
            "manufacturer": manufacturer,
            "fssai_license": fssai_license,
            "net_quantity": net_quantity,
            "batch_number": batch_number,
            "mfg_date": mfg_date,
            "exp_date": exp_date,
            "status": status,
            "violation_summary": violation_summary_text,
            "detailed_violations": detailed_violations_text,
            "supporting_clauses": supporting_clauses_text,
            "health_risks": health_risks_text,
            "user_remarks": remarks_text
        }

        # Render Formatted Texts
        try:
            formatted_complaint = self.complaint_tpl.format(**tpl_vars)
        except Exception as e:
            logger.warning(f"Complaint template formatting fallback: {e}")
            formatted_complaint = (
                f"COMPLAINT REF: {complaint_id}\n"
                f"Organization: {org_name}\n"
                f"Date: {insp_date} | Location: {insp_loc}\n"
                f"Auditor: {insp_name}\n"
                f"Product: {product_name} (Brand: {brand})\n"
                f"Violations:\n{violation_summary_text}\n"
                f"Action Recommended: {act_rec}\n"
                f"Summary Statement: {remarks_text}"
            )

        try:
            formatted_email_full = self.email_tpl.format(**tpl_vars)
            # Split subject and body if template starts with Subject:
            if formatted_email_full.startswith("Subject:"):
                subj_line, body_part = formatted_email_full.split("\n\n", 1)
                email_subject = subj_line.replace("Subject:", "").strip()
                email_body = body_part.strip()
            else:
                email_subject = f"[URGENT] Food Label Compliance Complaint: {product_name} ({complaint_id})"
                email_body = formatted_email_full
        except Exception as e:
            logger.warning(f"Email template formatting fallback: {e}")
            email_subject = f"[COMPLAINT] Food Packaging Violation: {product_name} - {complaint_id}"
            email_body = (
                f"Respected Authority,\n\n"
                f"Inspecting Entity: {org_name} ({insp_loc})\n"
                f"Auditor: {insp_name} | Date: {insp_date}\n\n"
                f"Violations detected on {product_name}:\n{violation_summary_text}\n\n"
                f"Executive Summary:\n{remarks_text}\n\n"
                f"Recommended Statutory Action:\n{act_rec}\n\n"
                f"Regards,\nLabelLens Regulatory Screening System"
            )

        try:
            formatted_whatsapp = self.whatsapp_tpl.format(**tpl_vars)
        except Exception as e:
            logger.warning(f"WhatsApp template formatting fallback: {e}")
            formatted_whatsapp = (
                f"🚨 *FOOD SAFETY AUDIT & COMPLAINT*\n"
                f"*Ref ID:* {complaint_id}\n"
                f"*Org:* {org_name}\n"
                f"*Location:* {insp_loc}\n"
                f"*Product:* {product_name} ({brand})\n"
                f"*Violations:* {violation_summary_text}\n"
                f"*Summary:* {remarks_text}\n"
                f"*Action:* {act_rec}"
            )

        complaint_object = {
            "complaint_id": complaint_id,
            "timestamp": timestamp_iso,
            "timestamp_formatted": timestamp_formatted,
            "status": status,
            "severity_level": severity_level,
            "inspection_details": {
                "organization_name": org_name,
                "inspection_date": insp_date,
                "inspection_location": insp_loc,
                "inspector_name": insp_name,
                "action_recommended": act_rec,
                "descriptive_summary": remarks_text,
                "product_image": product_image
            },
            "product_details": {
                "product_name": product_name,
                "brand": brand,
                "manufacturer": manufacturer,
                "fssai_license": fssai_license,
                "net_quantity": net_quantity,
                "dietary_type": dietary_type,
                "batch_number": batch_number,
                "manufacturing_date": mfg_date,
                "expiry_date": exp_date
            },
            "violation_summary": violation_summary_text,
            "detailed_violations": violations,
            "missing_declarations": missing_fields,
            "supporting_clauses": supporting_clauses_text,
            "fssai_clauses": supporting_clauses_text,
            "health_risks": health_risks_text,
            "user_remarks": remarks_text,
            "descriptive_summary": remarks_text,
            "attached_reports": {
                "pdf_path": attached_pdf_path,
                "json_path": attached_json_path
            },
            "communication_drafts": {
                "formal_complaint_text": formatted_complaint,
                "email_subject": email_subject,
                "email_body": email_body,
                "whatsapp_message": formatted_whatsapp
            }
        }

        return complaint_object


# Singleton instance
_DEFAULT_COMPLAINT_GEN: Optional[ComplaintGenerator] = None


def get_complaint_generator() -> ComplaintGenerator:
    """Returns singleton instance of ComplaintGenerator."""
    global _DEFAULT_COMPLAINT_GEN
    if _DEFAULT_COMPLAINT_GEN is None:
        _DEFAULT_COMPLAINT_GEN = ComplaintGenerator()
    return _DEFAULT_COMPLAINT_GEN
