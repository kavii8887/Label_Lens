"""
src/whatsapp_service.py
==============================================================================
Module: WhatsApp Click-to-Chat & Regulatory Alert Generator
Project: LabelLens – AI Powered Food Label Auditor (Part 9: Complaint & Communication)
Description:
    Generates structured, high-impact WhatsApp alerts and pre-filled Click-to-Chat
    URLs for WhatsApp Web and WhatsApp Mobile.
    Features:
    - Formats concise evidence briefs with Markdown typography (*bold*, bullet points)
    - Dynamic URL encoding via urllib.parse
    - Zero hardcoded phone numbers (supports optional recipient or contact selector)
    - Integrates report tracking reference, key statutory violations, and health risks
==============================================================================
"""

import re
import urllib.parse
import logging
from typing import Dict, Any, Optional, Union

logger = logging.getLogger("WhatsAppService")


class WhatsAppService:
    """
    Constructs WhatsApp communication messages and click-to-chat deep links.
    """

    WHATSAPP_WEB_BASE = "https://web.whatsapp.com/send"
    WHATSAPP_API_BASE = "https://api.whatsapp.com/send"
    WHATSAPP_WAME_BASE = "https://wa.me"

    @staticmethod
    def clean_phone_number(raw_phone: Optional[str]) -> str:
        """Strips spaces, dashes, parentheses, and leading plus signs."""
        if not raw_phone:
            return ""
        return re.sub(r"[^\d]", "", str(raw_phone))

    def generate_message(
        self,
        complaint_obj: Dict[str, Any],
        report_reference: Optional[str] = None,
        custom_note: Optional[str] = None
    ) -> str:
        """
        Builds a concise, formatted WhatsApp alert message.
        """
        # Check if pre-compiled message exists in drafts
        drafts = complaint_obj.get("communication_drafts", {})
        if "whatsapp_message" in drafts and not custom_note:
            base_msg = drafts["whatsapp_message"]
            if report_reference and "Reference ID" not in base_msg:
                base_msg += f"\n\n🔗 *Dossier Link:* {report_reference}"
            return base_msg

        c_id = complaint_obj.get("complaint_id", "COMP-UNKNOWN")
        prod = complaint_obj.get("product_details", {})
        p_name = prod.get("product_name", "Packaged Food Product")
        brand = prod.get("brand", "N/A")
        mfr = prod.get("manufacturer", "N/A")
        fssai = prod.get("fssai_license", "Not Declared")
        status = complaint_obj.get("status", "Flagged for Investigation")

        violations = complaint_obj.get("detailed_violations", [])
        v_lines = []
        if violations:
            for idx, v in enumerate(violations[:2], 1):
                v_lines.append(f"• {v.get('issue')} ({v.get('clause', 'FSSAI Reg')})")
        else:
            v_lines.append("• Label evaluated as compliant; consumer verification record.")

        h_risks = complaint_obj.get("health_risks", "Balanced intake indicated.")
        # Shorten health risks for WhatsApp brevity
        h_short = h_risks.split("\n")[0] if h_risks else "None noted."

        lines = [
            "🚨 *FOOD LABEL SAFETY ALERT & COMPLAINT* 🚨",
            f"*Tracking ID:* `{c_id}`",
            "",
            f"📦 *Product:* {p_name}",
            f"🏷️ *Brand:* {brand} ({mfr})",
            f"🛡️ *FSSAI Lic:* {fssai}",
            f"⚖️ *Audit Status:* {status}",
            "",
            "⚠️ *Key Violations Detected:*",
            "\n".join(v_lines),
            "",
            f"🩺 *Health Warning:* {h_short}"
        ]

        if custom_note:
            lines.append(f"\n💬 *Complainant Note:* {custom_note}")

        if report_reference:
            lines.append(f"\n📎 *Audit Dossier:* {report_reference}")

        lines.append("\n👉 *Verified by LabelLens AI Food Label Auditor*")
        return "\n".join(lines)

    def generate_web_url(
        self,
        message: Optional[Union[str, Dict[str, Any]]] = None,
        phone_number: Optional[str] = None,
        complaint_obj: Optional[Dict[str, Any]] = None,
        report_reference: Optional[str] = None
    ) -> str:
        """
        Generates a Click-to-Chat URL for WhatsApp Web.
        Accepts either raw text message or complaint object.
        """
        if message is None and complaint_obj is not None:
            msg_str = self.generate_message(complaint_obj, report_reference=report_reference)
        elif isinstance(message, dict):
            msg_str = self.generate_message(message, report_reference=report_reference)
        else:
            msg_str = str(message or "")

        encoded_text = urllib.parse.quote(msg_str)
        clean_num = self.clean_phone_number(phone_number)

        if clean_num:
            return f"{self.WHATSAPP_WEB_BASE}?phone={clean_num}&text={encoded_text}"
        return f"{self.WHATSAPP_WEB_BASE}?text={encoded_text}"

    def generate_mobile_url(
        self,
        message: Optional[Union[str, Dict[str, Any]]] = None,
        phone_number: Optional[str] = None,
        complaint_obj: Optional[Dict[str, Any]] = None,
        report_reference: Optional[str] = None
    ) -> str:
        """
        Generates a Click-to-Chat deep link for Mobile devices (wa.me / api.whatsapp.com).
        Accepts either raw text message or complaint object.
        """
        if message is None and complaint_obj is not None:
            msg_str = self.generate_message(complaint_obj, report_reference=report_reference)
        elif isinstance(message, dict):
            msg_str = self.generate_message(message, report_reference=report_reference)
        else:
            msg_str = str(message or "")

        encoded_text = urllib.parse.quote(msg_str)
        clean_num = self.clean_phone_number(phone_number)

        if clean_num:
            return f"{self.WHATSAPP_WAME_BASE}/{clean_num}?text={encoded_text}"
        return f"{self.WHATSAPP_API_BASE}?text={encoded_text}"

    def build_share_payload(
        self,
        complaint_obj: Dict[str, Any],
        phone_number: Optional[str] = None,
        report_reference: Optional[str] = None,
        custom_note: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Returns complete WhatsApp dispatch bundle.
        """
        msg_text = self.generate_message(
            complaint_obj=complaint_obj,
            report_reference=report_reference,
            custom_note=custom_note
        )
        web_link = self.generate_web_url(msg_text, phone_number=phone_number)
        mobile_link = self.generate_mobile_url(msg_text, phone_number=phone_number)

        return {
            "complaint_id": complaint_obj.get("complaint_id"),
            "raw_message": msg_text,
            "encoded_length": len(urllib.parse.quote(msg_text)),
            "phone_number": phone_number or "Unspecified (Contact Selector Mode)",
            "whatsapp_web_url": web_link,
            "whatsapp_mobile_url": mobile_link
        }


# Singleton instance
_DEFAULT_WHATSAPP_SVC: Optional[WhatsAppService] = None


def get_whatsapp_service() -> WhatsAppService:
    """Returns singleton instance of WhatsAppService."""
    global _DEFAULT_WHATSAPP_SVC
    if _DEFAULT_WHATSAPP_SVC is None:
        _DEFAULT_WHATSAPP_SVC = WhatsAppService()
    return _DEFAULT_WHATSAPP_SVC
