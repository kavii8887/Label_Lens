"""
src/complaint_center_view.py
==============================================================================
Module: Streamlit Complaint & Communication Center (Part 9 UI)
Project: LabelLens – AI Powered Food Label Auditor
Description:
    Interactive UI module for statutory complaint management, multi-format export,
    SMTP email dispatch, WhatsApp Click-to-Chat alerts, and SQLite history tracking.
    Features:
    1. Metrics Bar: Total Complaints, High Severity, Emails Sent, WhatsApp Shares
    2. Active Complaint Review & Formulation:
       - Product metadata, statutory violations, health warnings, FSSAI clauses
       - Editable consumer observations and remarks
       - On-the-fly regeneration of complaint dossiers
    3. Multi-Format 4-Way Export Bar:
       - PDF Technical Audit Report
       - JSON Machine-Readable Payload
       - CSV Audit & Nutrient Risk Summary
       - TXT Formal Statutory Letter
    4. Dual Dispatch Hub:
       - SMTP Email Dispatcher (Gmail / Outlook / Custom SMTP) with PDF/JSON attachments
       - WhatsApp Click-to-Chat Alert Generator (Web & Mobile URLs, no hardcoded phone)
    5. Persistent SQLite Complaint History Table:
       - Real-time audit history from database/complaints.db
       - Status badge management (Pending Review, Submitted, Under Investigation, Resolved)
==============================================================================
"""

import os
import json
import logging
from pathlib import Path
from datetime import datetime, timezone
from typing import Dict, Any, Optional

import streamlit as st
import pandas as pd

from src.complaint_generator import ComplaintGenerator, get_complaint_generator
from src.email_service import EmailService, get_email_service, SMTP_PRESETS
from src.whatsapp_service import WhatsAppService, get_whatsapp_service
from src.export_manager import ExportManager, get_export_manager
from src.history_manager import HistoryManager, get_history_manager

logger = logging.getLogger("ComplaintCenterView")
PROJECT_ROOT = Path(__file__).resolve().parent.parent


def render_complaint_center(audit_data: Optional[Dict[str, Any]] = None):
    """
    Renders the complete Part 9 Complaint & Communication Center interface.
    """
    st.markdown("## 🏛️ Regulatory Complaint & Communication Center")
    st.caption(
        "FSSAI Statutory Grievance Formulation • Multi-Format Evidence Export • "
        "SMTP Email Dispatch • WhatsApp Alert Generator • SQLite Audit History"
    )

    # 1. Initialize Singletons & Services
    gen = get_complaint_generator()
    export_mgr = get_export_manager()
    hist_mgr = get_history_manager()
    wa_svc = get_whatsapp_service()

    # 2. Historical Summary Metrics Bar
    stats = hist_mgr.get_history_stats()
    m1, m2, m3, m4 = st.columns(4)
    with m1:
        st.metric("Total Filed Complaints", stats.get("total_complaints", 0), help="Archived in database/complaints.db")
    with m2:
        st.metric("Severe / Critical Alerts", stats.get("high_severity_complaints", 0), delta="High Priority", delta_color="inverse")
    with m3:
        st.metric("Emails Dispatched", stats.get("emails_transmitted", 0), help="Transmitted via SMTP")
    with m4:
        st.metric("WhatsApp Dispatches", stats.get("whatsapp_dispatched", 0), help="Prepared Click-to-Chat links")

    st.markdown("---")

    # 3. Determine Active Audit Data
    # Fallback to session state if not passed directly
    if audit_data is None and "audit_data" in st.session_state:
        audit_data = st.session_state.audit_data

    # If still None, check if disk cache exists
    if audit_data is None:
        res_file = PROJECT_ROOT / "outputs" / "result.json"
        comp_file = PROJECT_ROOT / "outputs" / "compliance_report.json"
        health_file = PROJECT_ROOT / "outputs" / "health_report.json"
        if res_file.exists() and comp_file.exists() and health_file.exists():
            try:
                with open(res_file, "r", encoding="utf-8") as f:
                    p_json = json.load(f)
                with open(comp_file, "r", encoding="utf-8") as f:
                    c_json = json.load(f)
                with open(health_file, "r", encoding="utf-8") as f:
                    h_json = json.load(f)
                ret_file = PROJECT_ROOT / "outputs" / "retrieval_results.json"
                r_regs = []
                if ret_file.exists():
                    with open(ret_file, "r", encoding="utf-8") as f:
                        r_regs = json.load(f).get("all_retrievals", [])
                audit_data = {
                    "label_data": p_json,
                    "compliance_data": c_json,
                    "health_data": h_json,
                    "retrieved_regs": r_regs
                }
            except Exception as e:
                logger.warning(f"Failed to auto-load disk audit artifacts: {e}")

    if not audit_data:
        st.info("ℹ️ No active label audit data available. Run an audit on a food package in Tab 1 or Tab 2 to formulate a statutory complaint.")
        render_complaint_history_section(hist_mgr)
        return

    label_data = audit_data.get("label_data", {})
    compliance_data = audit_data.get("compliance_data", {})
    health_data = audit_data.get("health_data", {})
    retrieved_regs = audit_data.get("retrieved_regs", [])

    # Product quick info
    prod_info = label_data.get("product_information", {})
    prod_name = prod_info.get("product_name") or label_data.get("product_name", "Packaged Food Product")
    fssai_lic = label_data.get("regulatory_details", {}).get("fssai_license_number", "Not Declared")

    st.markdown(f"### 📋 Active Target: **{prod_name}** `(FSSAI Lic: {fssai_lic})`")

    # Editable remarks
    col_rem1, col_rem2 = st.columns([2, 1], gap="medium")
    with col_rem1:
        user_notes = st.text_area(
            "Consumer Remarks / Purchase Observation:",
            value=st.session_state.get("active_complaint_remarks", ""),
            placeholder="e.g. Purchased at retail store; packaging claims 'Zero Added Sugar' while nutrition table reports 24g added sugars.",
            height=110,
            key="complaint_user_notes"
        )
    with col_rem2:
        st.markdown("**Statutory Filing Authority:**")
        authority = st.selectbox(
            "Target Enforcement Agency:",
            [
                "Food Safety and Standards Authority of India (FSSAI)",
                "National Consumer Helpline (NCH), Dept of Consumer Affairs",
                "State Food Safety Commissioner (Enforcement Directorate)",
                "Advertising Standards Council of India (ASCI)"
            ]
        )
        refresh_btn = st.button("🔄 Generate / Refresh Complaint Dossier", type="primary", use_container_width=True)

    # Initialize or refresh complaint object in session state
    if "active_complaint" not in st.session_state or refresh_btn:
        st.session_state.active_complaint = gen.generate_complaint(
            label_data=label_data,
            compliance_data=compliance_data,
            health_data=health_data,
            retrieved_regulations=retrieved_regs,
            user_remarks=user_notes
        )
        st.session_state.active_complaint_remarks = user_notes
        # Auto export files
        exported_paths = export_mgr.export_all_formats(
            complaint_obj=st.session_state.active_complaint,
            label_data=label_data,
            compliance_data=compliance_data,
            health_data=health_data,
            retrieved_regulations=retrieved_regs
        )
        st.session_state.active_exports = exported_paths
        # Log to SQLite
        hist_mgr.add_complaint(
            complaint_obj=st.session_state.active_complaint,
            export_location=str(exported_paths.get("json", ""))
        )
        st.success(f"✅ Dossier compiled! ID: `{st.session_state.active_complaint['complaint_id']}`")

    active_complaint = st.session_state.active_complaint
    exports = st.session_state.get("active_exports", {})

    st.markdown("---")

    # 4. Multi-Format Export Center (4 Buttons)
    st.markdown("### 💾 1. Multi-Format Evidence Export Center")
    st.caption("Download the compiled statutory audit evidence in standard formats:")

    c_exp1, c_exp2, c_exp3, c_exp4 = st.columns(4)

    with c_exp1:
        pdf_p = exports.get("pdf")
        if pdf_p and Path(pdf_p).exists():
            st.download_button(
                "📑 Download PDF Report",
                data=Path(pdf_p).read_bytes(),
                file_name=Path(pdf_p).name,
                mime="application/pdf",
                use_container_width=True
            )
        else:
            st.button("📑 PDF Report (Generating...)", disabled=True, use_container_width=True)

    with c_exp2:
        json_p = exports.get("json")
        if json_p and Path(json_p).exists():
            st.download_button(
                "📦 Download JSON Evidence",
                data=Path(json_p).read_bytes(),
                file_name=Path(json_p).name,
                mime="application/json",
                use_container_width=True
            )
        else:
            st.button("📦 JSON Data", disabled=True, use_container_width=True)

    with c_exp3:
        csv_p = exports.get("csv")
        if csv_p and Path(csv_p).exists():
            st.download_button(
                "📊 Download CSV Summary",
                data=Path(csv_p).read_bytes(),
                file_name=Path(csv_p).name,
                mime="text/csv",
                use_container_width=True
            )
        else:
            st.button("📊 CSV Summary", disabled=True, use_container_width=True)

    with c_exp4:
        txt_p = exports.get("txt")
        if txt_p and Path(txt_p).exists():
            st.download_button(
                "📜 Download TXT Letter",
                data=Path(txt_p).read_bytes(),
                file_name=Path(txt_p).name,
                mime="text/plain",
                use_container_width=True
            )
        else:
            st.button("📜 TXT Letter", disabled=True, use_container_width=True)

    st.markdown("---")

    # 5. Dual Communication Station: Email & WhatsApp
    st.markdown("### 📡 2. Statutory Communication Hub (Email & WhatsApp)")
    col_email, col_wa = st.columns([1, 1], gap="large")

    # Left: Email Dispatch
    with col_email:
        st.markdown("#### 📧 Regulatory Email Transmitter (SMTP)")
        st.caption("Review draft, configure SMTP credentials, and transmit formal complaint:")

        email_provider = st.selectbox("SMTP Provider Profile:", ["Gmail", "Outlook", "Custom"], index=0)
        preset_info = SMTP_PRESETS[email_provider.lower()]
        st.caption(f"Server: `{preset_info['host']}:{preset_info['port']}` • {preset_info['description']}")

        # Sender & Recipient fields
        env_user = os.environ.get("SMTP_USER", "")
        sender_email = st.text_input("Sender Email Address:", value=env_user, placeholder="your-email@gmail.com")
        sender_password = st.text_input("Sender App Password / Token:", type="password", placeholder="16-character App Password")

        recipient_default = "complaints@fssai.gov.in"
        recipient_email = st.text_input("Authority Recipient Email:", value=recipient_default)

        # Draft preview
        email_svc = EmailService(
            provider=email_provider.lower(),
            smtp_user=sender_email,
            smtp_password=sender_password
        )
        draft = email_svc.generate_email_draft(
            complaint_obj=active_complaint,
            recipient_email=recipient_email,
            custom_remarks=user_notes
        )

        with st.expander("📝 Inspect Full Email Subject & Body Draft", expanded=False):
            st.markdown(f"**Subject:** `{draft['subject']}`")
            st.text_area("Body Draft:", value=draft["body"], height=200, disabled=True)
            st.caption(f"📎 Attached files: {', '.join([a['filename'] for a in draft.get('attachments', [])]) if draft.get('attachments') else 'None'}")

        send_email_btn = st.button("🚀 Dispatch Official Email via SMTP", type="secondary", use_container_width=True)
        if send_email_btn:
            if not sender_email or not sender_password:
                st.error("⚠️ Sender email and App Password are required to transmit via SMTP. Please provide them above or set SMTP_USER / SMTP_PASSWORD in .env.")
            else:
                with st.spinner("Connecting to SMTP server and dispatching complaint..."):
                    att_paths = []
                    if exports.get("pdf") and Path(exports["pdf"]).exists():
                        att_paths.append(exports["pdf"])
                    if exports.get("json") and Path(exports["json"]).exists():
                        att_paths.append(exports["json"])

                    res = email_svc.send_email(
                        subject=draft["subject"],
                        body=draft["body"],
                        recipient=recipient_email,
                        attachment_paths=att_paths
                    )
                    if res.get("success"):
                        st.success(f"✅ {res.get('message')}")
                        hist_mgr.update_status(
                            complaint_id=active_complaint["complaint_id"],
                            email_status="Sent Successfully",
                            email_recipient=recipient_email
                        )
                    else:
                        st.error(f"❌ Transmission Error: {res.get('error') or res.get('message')}")
                        st.info("💡 Note: For Gmail, ensure you use a 16-character Google App Password (not your personal account password).")

    # Right: WhatsApp Dispatch
    with col_wa:
        st.markdown("#### 💬 WhatsApp Alert & Click-to-Chat")
        st.caption("Generate structured WhatsApp message with direct click-to-chat links:")

        target_phone = st.text_input(
            "Recipient Phone Number (Optional, e.g. +91 9876543210):",
            value="",
            placeholder="Leave empty to use WhatsApp Contact Selector"
        )

        wa_payload = wa_svc.build_share_payload(
            complaint_obj=active_complaint,
            phone_number=target_phone,
            custom_note=user_notes
        )

        with st.expander("📱 Inspect WhatsApp Message Preview", expanded=True):
            st.markdown(wa_payload["raw_message"].replace("\n", "  \n"))

        st.caption(f"Encoded Message Length: `{wa_payload['encoded_length']}` characters • UTF-8 Safe")

        col_w1, col_w2 = st.columns(2)
        with col_w1:
            st.link_button(
                "🌐 Open in WhatsApp Web",
                url=wa_payload["whatsapp_web_url"],
                use_container_width=True
            )
        with col_w2:
            st.link_button(
                "📱 Open on Mobile",
                url=wa_payload["whatsapp_mobile_url"],
                use_container_width=True
            )

        # Mark shared
        if st.button("🔖 Mark as Shared via WhatsApp", use_container_width=True):
            hist_mgr.update_status(
                complaint_id=active_complaint["complaint_id"],
                whatsapp_status="Shared via WhatsApp"
            )
            st.success("✅ Recorded in SQLite history database!")

    st.markdown("---")

    # 6. Persistent SQLite Complaint History Table
    render_complaint_history_section(hist_mgr)


def render_complaint_history_section(hist_mgr: HistoryManager):
    """Renders the interactive SQLite history table and status update tools."""
    st.markdown("### 📜 3. Persistent Complaint History & Audit Archive")
    st.caption("Local SQLite database (`database/complaints.db`) preserving all audit filings and statuses:")

    complaints_list = hist_mgr.list_complaints(limit=100)

    if complaints_list:
        df = pd.DataFrame(complaints_list)
        # Select user-friendly display columns
        display_cols = [
            "complaint_id", "timestamp", "product_name", "brand",
            "severity_level", "status", "violations_count",
            "email_status", "whatsapp_status"
        ]
        available_cols = [c for c in display_cols if c in df.columns]
        st.dataframe(df[available_cols], use_container_width=True, hide_index=True)

        # Status Update Controls
        col_u1, col_u2, col_u3 = st.columns([2, 2, 1], gap="medium")
        with col_u1:
            selected_cid = st.selectbox(
                "Select Complaint to Update:",
                [c["complaint_id"] for c in complaints_list],
                key="update_cid_select"
            )
        with col_u2:
            new_status = st.selectbox(
                "New Investigation Status:",
                [
                    "Draft Prepared",
                    "Submitted to FSSAI",
                    "Under Active Investigation",
                    "Show-Cause Notice Issued",
                    "Resolved / Corrected by FBO",
                    "Dismissed / Non-Actionable"
                ],
                key="new_status_select"
            )
        with col_u3:
            st.write("")
            st.write("")
            if st.button("Update Status", type="primary", use_container_width=True):
                hist_mgr.update_status(complaint_id=selected_cid, status=new_status)
                st.success(f"Status updated to '{new_status}'!")
                st.rerun()

        # Detailed record viewer
        with st.expander("🔍 Inspect Full Archival Record Payload (JSON)", expanded=False):
            rec = hist_mgr.get_complaint(selected_cid)
            if rec:
                st.json(rec.get("payload", {}))
    else:
        st.info("No complaint records currently stored in SQLite. Generate a complaint above to create the first record.")

