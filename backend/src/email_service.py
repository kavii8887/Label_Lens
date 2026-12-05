"""
src/email_service.py
=============================================================================
Module: SMTP Email Dispatcher & Complaint Transmitter
Project: LabelLens – AI Powered Food Label Auditor (Part 9: Complaint & Communication)
Description:
    Generates, previews, and dispatches formal regulatory complaint emails
    with dual PDF and JSON evidence attachments.
    Supports:
    - Pre-configured SMTP profiles: Gmail, Outlook/Office365, and Custom SMTP
    - Secure credential resolution via environment variables (.env)
    - Full draft preview prior to transmission
    - Resilient error handling (SMTP failure, internet unavailability, missing files)
=============================================================================
"""

import os
import smtplib
import logging
from pathlib import Path
from email.message import EmailMessage
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional, Tuple, Union

from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger("EmailService")

PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Preset Provider SMTP Configurations
SMTP_PRESETS = {
    "gmail": {
        "host": "smtp.gmail.com",
        "port": 587,
        "use_tls": True,
        "description": "Google Gmail (Requires 16-character App Password)"
    },
    "outlook": {
        "host": "smtp.office365.com",
        "port": 587,
        "use_tls": True,
        "description": "Microsoft Outlook / Office 365"
    },
    "custom": {
        "host": os.environ.get("SMTP_HOST", "localhost"),
        "port": int(os.environ.get("SMTP_PORT", 587)),
        "use_tls": os.environ.get("SMTP_USE_TLS", "true").lower() == "true",
        "description": "Custom SMTP Server"
    }
}


class EmailService:
    """
    Handles drafting, inspecting, and transmitting regulatory complaint emails.
    """

    def __init__(
        self,
        provider: str = "gmail",
        smtp_user: Optional[str] = None,
        smtp_password: Optional[str] = None,
        custom_host: Optional[str] = None,
        custom_port: Optional[int] = None
    ):
        self.provider = provider.lower() if provider.lower() in SMTP_PRESETS else "custom"
        preset = SMTP_PRESETS.get(self.provider, SMTP_PRESETS["custom"])

        self.smtp_host = custom_host or os.environ.get("SMTP_HOST") or preset["host"]
        self.smtp_port = custom_port or int(os.environ.get("SMTP_PORT", preset["port"]))
        self.use_tls = preset.get("use_tls", True)

        # Credentials resolved from arguments or environment variables
        self.smtp_user = (
            smtp_user
            or os.environ.get("SMTP_USER")
            or os.environ.get("EMAIL_USER")
            or ""
        )
        self.smtp_password = (
            smtp_password
            or os.environ.get("SMTP_PASSWORD")
            or os.environ.get("EMAIL_PASSWORD")
            or os.environ.get("SMTP_APP_PASSWORD")
            or ""
        )

    def is_configured(self) -> bool:
        """Returns True if sender credentials are fully specified."""
        return bool(self.smtp_user and self.smtp_password and self.smtp_host)

    def generate_email_draft(
        self,
        complaint_obj: Dict[str, Any],
        recipient_email: str = "complaints@fssai.gov.in",
        custom_remarks: Optional[str] = None,
        additional_notes: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Creates an editable email draft with subject, body, and attachment metadata.
        """
        drafts = complaint_obj.get("communication_drafts", {})
        subject = drafts.get("email_subject") or f"Regulatory Non-Compliance: {complaint_obj.get('product_details', {}).get('product_name')}"
        body = drafts.get("email_body") or complaint_obj.get("violation_summary", "")

        notes = additional_notes or custom_remarks
        if notes:
            body += f"\n\nAdditional Consumer Evidence / Remarks:\n{notes}"

        attached = complaint_obj.get("attached_reports", {})
        pdf_path = attached.get("pdf_path")
        json_path = attached.get("json_path")

        attachment_list = []
        if pdf_path and Path(pdf_path).exists():
            attachment_list.append({"type": "PDF Report", "filename": Path(pdf_path).name, "path": str(pdf_path)})
        if json_path and Path(json_path).exists():
            attachment_list.append({"type": "JSON Data", "filename": Path(json_path).name, "path": str(json_path)})

        return {
            "complaint_id": complaint_obj.get("complaint_id"),
            "subject": subject,
            "sender": self.smtp_user or "auditor@labellens.local",
            "recipient": recipient_email,
            "body": body,
            "attachments": attachment_list,
            "provider": self.provider,
            "smtp_server": f"{self.smtp_host}:{self.smtp_port}",
            "is_smtp_ready": self.is_configured(),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }

    def create_mime_message(
        self,
        subject: str,
        body: str,
        recipient: str,
        sender: Optional[str] = None,
        pdf_path: Optional[Union[str, Path]] = None,
        json_path: Optional[Union[str, Path]] = None,
        attachment_paths: Optional[List[Union[str, Path]]] = None
    ) -> Tuple[EmailMessage, List[str]]:
        """
        Builds the standard Python EmailMessage with attachments.
        Returns (EmailMessage, missing_attachment_paths).
        """
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = sender or self.smtp_user or "labellens-auditor@fssai-audit.org"
        msg["To"] = recipient
        msg.set_content(body)

        all_targets = []
        if pdf_path:
            all_targets.append(pdf_path)
        if json_path:
            all_targets.append(json_path)
        if attachment_paths:
            all_targets.extend(attachment_paths)

        attached_names = []
        missing_paths = []

        for item in all_targets:
            p = Path(item)
            if p.exists() and p.is_file():
                try:
                    data = p.read_bytes()
                    suffix = p.suffix.lower()
                    if suffix == ".pdf":
                        maintype, subtype = "application", "pdf"
                    elif suffix == ".json":
                        maintype, subtype = "application", "json"
                    elif suffix == ".csv":
                        maintype, subtype = "text", "csv"
                    elif suffix == ".txt":
                        maintype, subtype = "text", "plain"
                    else:
                        maintype, subtype = "application", "octet-stream"

                    msg.add_attachment(
                        data,
                        maintype=maintype,
                        subtype=subtype,
                        filename=p.name
                    )
                    attached_names.append(p.name)
                except Exception as e:
                    logger.warning(f"Failed to attach {p}: {e}")
                    missing_paths.append(str(p))
            else:
                logger.warning(f"Attachment file not found: {p}")
                missing_paths.append(str(p))

        return msg, missing_paths

    def send_email(
        self,
        subject: str,
        body: str,
        recipient: str,
        sender: Optional[str] = None,
        pdf_path: Optional[Union[str, Path]] = None,
        json_path: Optional[Union[str, Path]] = None,
        attachment_paths: Optional[List[Union[str, Path]]] = None,
        timeout: int = 15
    ) -> Dict[str, Any]:
        """
        Connects via SMTP and sends the regulatory complaint email.
        """
        if not self.is_configured():
            err_msg = (
                f"SMTP credentials missing. Please configure SMTP_USER and SMTP_PASSWORD in .env "
                f"or initialize EmailService with credentials."
            )
            logger.warning(err_msg)
            return {
                "success": False,
                "error": err_msg,
                "message": err_msg,
                "code": "MISSING_CREDENTIALS",
                "recipient": recipient
            }

        msg, missing_paths = self.create_mime_message(
            subject=subject,
            body=body,
            recipient=recipient,
            sender=sender or self.smtp_user,
            pdf_path=pdf_path,
            json_path=json_path,
            attachment_paths=attachment_paths
        )

        try:
            logger.info(f"Connecting to SMTP server {self.smtp_host}:{self.smtp_port}...")
            with smtplib.SMTP(self.smtp_host, self.smtp_port, timeout=timeout) as server:
                server.ehlo()
                if self.use_tls:
                    server.starttls()
                    server.ehlo()

                server.login(self.smtp_user, self.smtp_password)
                server.send_message(msg)

            success_msg = f"Email successfully sent to {recipient}"
            logger.info(success_msg)
            return {
                "success": True,
                "recipient": recipient,
                "message": success_msg,
                "missing_attachments": missing_paths,
                "timestamp": datetime.now(timezone.utc).isoformat()
            }

        except smtplib.SMTPAuthenticationError as e:
            err = f"SMTP Authentication failed: {e.smtp_error.decode() if isinstance(e.smtp_error, bytes) else e.smtp_error}"
            logger.error(err)
            return {
                "success": False,
                "error": err,
                "message": err,
                "code": "AUTH_ERROR",
                "recipient": recipient
            }
        except Exception as e:
            err = f"SMTP Error sending email: {e}"
            logger.error(err)
            return {
                "success": False,
                "error": str(e),
                "message": err,
                "code": "SMTP_ERROR",
                "recipient": recipient
            }


# Singleton instance
_DEFAULT_EMAIL_SVC: Optional[EmailService] = None


def get_email_service(provider: str = "gmail") -> EmailService:
    """Returns singleton instance of EmailService."""
    global _DEFAULT_EMAIL_SVC
    if _DEFAULT_EMAIL_SVC is None or _DEFAULT_EMAIL_SVC.provider != provider.lower():
        _DEFAULT_EMAIL_SVC = EmailService(provider=provider)
    return _DEFAULT_EMAIL_SVC
