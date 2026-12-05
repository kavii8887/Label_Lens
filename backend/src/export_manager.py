"""
src/export_manager.py
==============================================================================
Module: Multi-Format Complaint & Audit Dossier Export Engine
Project: LabelLens – AI Powered Food Label Auditor (Part 9: Complaint & Communication)
Description:
    Exports complaint dossiers and audit evidence into 4 standard formats:
    1. PDF: Publication-quality multi-page audit report via ReportLab
    2. JSON: Machine-readable structured complaint payload
    3. CSV: Tabular summary of violations, nutrient risks, and cohort alerts
    4. TXT: Formal legal letter dossier compiled from template
    Output directory: complaints/exports/
==============================================================================
"""

import os
import csv
import json
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional, Union

from src.report_generator import generate_audit_pdf

logger = logging.getLogger("ExportManager")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_EXPORTS_DIR = PROJECT_ROOT / "complaints" / "exports"
DEFAULT_EXPORTS_DIR.mkdir(parents=True, exist_ok=True)


class ExportManager:
    """
    Orchestrates multi-format exporting of food label audits and regulatory complaints.
    """

    def __init__(self, exports_dir: Union[str, Path] = DEFAULT_EXPORTS_DIR):
        self.exports_dir = Path(exports_dir)
        self.exports_dir.mkdir(parents=True, exist_ok=True)

    def export_json(
        self,
        complaint_obj: Dict[str, Any],
        custom_filename: Optional[str] = None
    ) -> Path:
        """Exports complaint payload as a formatted JSON document."""
        c_id = complaint_obj.get("complaint_id", "complaint")
        filename = custom_filename or f"{c_id}.json"
        out_path = self.exports_dir / filename

        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(complaint_obj, f, indent=2, ensure_ascii=False)

        logger.info(f"Exported JSON complaint: {out_path.resolve()}")
        return out_path

    def export_txt(
        self,
        complaint_obj: Dict[str, Any],
        custom_filename: Optional[str] = None
    ) -> Path:
        """Exports formal complaint letter as a clean plain text file."""
        c_id = complaint_obj.get("complaint_id", "complaint")
        filename = custom_filename or f"{c_id}_dossier.txt"
        out_path = self.exports_dir / filename

        drafts = complaint_obj.get("communication_drafts", {})
        txt_content = drafts.get("formal_complaint_text") or complaint_obj.get("formal_complaint_narrative", "")
        if not txt_content:
            txt_content = f"COMPLAINT DOSSIER: {c_id}\nProduct: {complaint_obj.get('product_details', {}).get('product_name')}"

        with open(out_path, "w", encoding="utf-8") as f:
            f.write(txt_content)

        logger.info(f"Exported TXT complaint dossier: {out_path.resolve()}")
        return out_path

    def export_csv(
        self,
        complaint_obj: Dict[str, Any],
        custom_filename: Optional[str] = None
    ) -> Path:
        """
        Exports a multi-section tabular CSV summary capturing product info,
        inspection metadata, statutory violations, high nutrients, and demographic advisories.
        """
        c_id = complaint_obj.get("complaint_id", "complaint")
        filename = custom_filename or f"{c_id}_summary.csv"
        out_path = self.exports_dir / filename

        prod = complaint_obj.get("product_details", {})
        insp = complaint_obj.get("inspection_details", {})
        violations = complaint_obj.get("detailed_violations", [])
        missing = complaint_obj.get("missing_declarations", [])

        rows = []
        # Header
        rows.append(["Record Section", "Item Parameter", "Observed Detail / Value", "Risk / Severity Tier", "Statutory Clause / Reference"])

        # 0. Official Ground Inspection Metadata
        if insp:
            rows.append(["Ground Inspection", "Inspecting Organization", insp.get("organization_name", "N/A"), "Official Body", "Enforcement Entity"])
            rows.append(["Ground Inspection", "Inspection Date", insp.get("inspection_date", "N/A"), "Audit Timestamp", "Chronological Record"])
            rows.append(["Ground Inspection", "Inspection Location", insp.get("inspection_location", "N/A"), "Retail Point of Sale", "Territorial Jurisdiction"])
            rows.append(["Ground Inspection", "Auditor / Inspector", insp.get("inspector_name", "N/A"), "Credentialed Officer", "Investigating Authority"])
            rows.append(["Ground Inspection", "Action Recommended", insp.get("action_recommended", "N/A"), "Enforcement Directive", "FSS Act Section 32/38"])
            rows.append(["Ground Inspection", "Auditor Summary", insp.get("descriptive_summary", "N/A"), "Observational Evidence", "Filing Statement"])

        # 1. Product Metadata
        rows.append(["Product Info", "Complaint Tracking ID", c_id, complaint_obj.get("severity_level", "Medium"), "Official Filing ID"])
        rows.append(["Product Info", "Product Name", prod.get("product_name", "N/A"), "Target Product", ""])
        rows.append(["Product Info", "Brand / Manufacturer", f"{prod.get('brand', 'N/A')} / {prod.get('manufacturer', 'N/A')}", "FBO Entity", ""])
        rows.append(["Product Info", "FSSAI License", prod.get("fssai_license", "Not Declared"), "Statutory License", "Labelling Reg Clause 5(4)"])
        rows.append(["Product Info", "Batch / Dates", f"Batch: {prod.get('batch_number')} | Mfg: {prod.get('manufacturing_date')} | Exp: {prod.get('expiry_date')}", "Traceability", "Labelling Reg Clause 5(5)"])

        # 2. Violations
        if violations:
            for idx, v in enumerate(violations, 1):
                rows.append([
                    "Statutory Violation",
                    f"Violation #{idx}",
                    v.get("issue", ""),
                    v.get("severity", "Medium"),
                    f"{v.get('clause', '')} ({v.get('regulation_source', '')})"
                ])
        else:
            rows.append(["Statutory Violation", "Direct Breaches", "None detected", "Compliant", "Standard satisfied"])

        # 3. Missing Declarations
        if missing:
            for idx, m in enumerate(missing, 1):
                rows.append([
                    "Missing Declaration",
                    m.get("field_name", f"Item #{idx}"),
                    m.get("statutory_requirement", ""),
                    m.get("importance", "Mandatory"),
                    "FSSAI Labelling Regulations 2020"
                ])

        # Write to CSV
        with open(out_path, "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerows(rows)

        logger.info(f"Exported CSV complaint summary: {out_path.resolve()}")
        return out_path

    def export_pdf(
        self,
        label_data: Dict[str, Any],
        compliance_data: Optional[Union[Dict[str, Any], Any]] = None,
        health_data: Optional[Union[Dict[str, Any], Any]] = None,
        retrieved_regulations: Optional[List[Dict[str, Any]]] = None,
        audit_metadata: Optional[Dict[str, Any]] = None,
        custom_filename: Optional[str] = None
    ) -> Path:
        """Generates and archives PDF report inside complaints/exports/."""
        p_name = label_data.get("product_information", {}).get("product_name") or label_data.get("product_name", "product")
        clean_name = "".join(c for c in p_name if c.isalnum() or c in ("-", "_"))[:15].strip()
        filename = custom_filename or f"audit_dossier_{clean_name}.pdf"
        from src.report_generator import ReportGenerator
        gen = ReportGenerator(reports_dir=self.exports_dir)
        return gen.generate_pdf(
            label_data=label_data,
            compliance_data=compliance_data,
            health_data=health_data,
            retrieved_regulations=retrieved_regulations,
            audit_metadata=audit_metadata,
            output_filename=filename
        )

    def export_all_formats(
        self,
        complaint_obj: Dict[str, Any],
        label_data: Optional[Dict[str, Any]] = None,
        compliance_data: Optional[Union[Dict[str, Any], Any]] = None,
        health_data: Optional[Union[Dict[str, Any], Any]] = None,
        retrieved_regulations: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Path]:
        """
        Exports all four dossier formats (PDF, JSON, CSV, TXT) simultaneously.
        """
        c_id = complaint_obj.get("complaint_id", "complaint")
        insp_meta = complaint_obj.get("inspection_details", {})

        # Provide synthesized fallbacks if raw models are omitted
        if label_data is None:
            prod = complaint_obj.get("product_details", {})
            label_data = {
                "product_information": {
                    "product_name": prod.get("product_name", "Packaged Product"),
                    "brand_name": prod.get("brand", "N/A"),
                    "net_quantity": prod.get("net_quantity", "N/A"),
                    "dietary_type": "Vegetarian",
                    "manufacturer_details": prod.get("manufacturer", "N/A")
                },
                "regulatory_details": {
                    "fssai_license_number": prod.get("fssai_license", "N/A"),
                    "batch_number": prod.get("batch_number", "N/A"),
                    "mfg_date": prod.get("manufacturing_date", "N/A"),
                    "expiry_date": prod.get("expiry_date", "N/A")
                },
                "ingredients": [],
                "nutrition_facts": {}
            }

        if compliance_data is None:
            compliance_data = {
                "is_compliant": len(complaint_obj.get("detailed_violations", [])) == 0,
                "overall_status": complaint_obj.get("status", "Non-Compliant"),
                "compliance_score": 50 if complaint_obj.get("detailed_violations") else 95,
                "violations": [
                    {
                        "issue": v.get("issue", "Violation"),
                        "fssai_clause": v.get("clause", "FSSAI Regulation"),
                        "severity": v.get("severity", "Medium"),
                        "detail": v.get("detail", "")
                    }
                    for v in complaint_obj.get("detailed_violations", [])
                ],
                "warnings": [],
                "missing_fields": complaint_obj.get("missing_declarations", [])
            }

        if health_data is None:
            health_data = {
                "overall_health_risk": "Moderate",
                "health_score": 65.0,
                "hazard_tier": "Moderate Risk",
                "high_nutrients": [],
                "health_warnings": [],
                "demographic_alerts": []
            }

        json_path = self.export_json(complaint_obj, custom_filename=f"{c_id}.json")
        txt_path = self.export_txt(complaint_obj, custom_filename=f"{c_id}_letter.txt")
        csv_path = self.export_csv(complaint_obj, custom_filename=f"{c_id}_summary.csv")
        pdf_path = self.export_pdf(
            label_data=label_data,
            compliance_data=compliance_data,
            health_data=health_data,
            retrieved_regulations=retrieved_regulations,
            audit_metadata=insp_meta,
            custom_filename=f"{c_id}_report.pdf"
        )

        return {
            "json": json_path,
            "txt": txt_path,
            "csv": csv_path,
            "pdf": pdf_path
        }


# Singleton instance
_DEFAULT_EXPORT_MGR: Optional[ExportManager] = None


def get_export_manager(exports_dir: Union[str, Path] = DEFAULT_EXPORTS_DIR) -> ExportManager:
    """Returns singleton instance of ExportManager."""
    global _DEFAULT_EXPORT_MGR
    if _DEFAULT_EXPORT_MGR is None:
        _DEFAULT_EXPORT_MGR = ExportManager(exports_dir=exports_dir)
    return _DEFAULT_EXPORT_MGR
