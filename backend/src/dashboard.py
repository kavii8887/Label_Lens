"""
src/dashboard.py
==============================================================================
Module: Interactive Streamlit Audit Dashboard & Complaint Management
Project: LabelLens – AI Powered Food Label Auditor (Part 8: Dashboard & Reporting)
Description:
    Core interactive user interface integrating all completed pipeline components:
    Image Upload (Front & Back) -> OpenCV Preprocessing -> PaddleOCR Extraction ->
    Entity Parsing -> ChromaDB Semantic Retrieval -> AI Compliance Reasoning ->
    Health Risk & Demographic Profiling -> PDF Audit Report -> Formal Complaint Generation.

    Layout Structure:
    - Sidebar: Front/Back Image Uploaders, Benchmark Samples, Run Analysis Button
    - Section 1: Product Overview (Name, Brand, Category, Net Qty, FSSAI Lic)
    - Section 2: Compliance Status (Traffic Light Indicator, Score, Percentage)
    - Section 3: Detected Violations (Severity Badges, Clauses, Legal Explanation)
    - Section 4: Health Analysis (Health Score, Hazard Tier, Demographic Alerts)
    - Section 5: Ingredient Analysis (Searchable Ingredients & INS Additives)
    - Section 6: Nutrition Facts (Granular FSSAI/WHO Risk Classification)
    - Section 7: Relevant FSSAI Clauses (Retrieved Regulatory Gazette Chunks)
    - Section 8: Export & Regulatory Complaint Filing (PDF, JSON, Complaint Filing)
==============================================================================
"""

import os
import sys
import json
import logging
from pathlib import Path
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional, Tuple

import streamlit as st
import pandas as pd
from PIL import Image

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

# Safe Protobuf & Torch imports
os.environ["PROTOCOL_BUFFERS_PYTHON_IMPLEMENTATION"] = "python"
import torch

from src.preprocessing import preprocess_pipeline, save_processed_image
from src.ocr import get_ocr_engine, extract_text_from_image, save_extracted_text
from src.parser import parse_food_label, save_parsed_json
from src.retriever import get_retriever, retrieve_regulations_for_label
from src.compliance_engine import AIComplianceEngine, run_compliance_audit, is_ollama_available
from src.health_engine import run_health_analysis
from src.report_generator import generate_audit_pdf
from src.complaint_manager import get_complaint_manager
from src.complaint_generator import get_complaint_generator
from src.export_manager import get_export_manager
from src.history_manager import get_history_manager
from src.email_service import get_email_service, EmailService
from src.whatsapp_service import get_whatsapp_service, WhatsAppService

logger = logging.getLogger("Dashboard")

LOGO_PATH = PROJECT_ROOT / "assets" / "logo.png"
RAW_DIR = PROJECT_ROOT / "images" / "raw"
OUTPUTS_DIR = PROJECT_ROOT / "outputs"
REPORTS_DIR = PROJECT_ROOT / "reports"
COMPLAINTS_DIR = PROJECT_ROOT / "complaints"


# ==============================================================================
# Helper Functions & OCR Engine Caching
# ==============================================================================
@st.cache_resource(show_spinner="Initializing PaddleOCR deep learning engine...")
def get_cached_ocr():
    return get_ocr_engine(use_angle_cls=True, lang="en", use_gpu=False)


def run_full_audit_pipeline(
    front_img: Optional[Image.Image],
    back_img: Optional[Image.Image],
    progress_bar,
    status_text
) -> Tuple[Dict[str, Any], Any, Any, List[Dict[str, Any]], str]:
    """
    Executes the end-to-end audit workflow from raw images to compliance & health models.
    """
    ocr_engine = get_cached_ocr()
    combined_extracted_text = []

    # 1. Process Front Image
    if front_img is not None:
        status_text.text("Step 1/5: Preprocessing and extracting text from Front Package Image...")
        progress_bar.progress(15)
        front_stages = preprocess_pipeline(front_img, target_width=1200, return_stages=True)
        front_text = extract_text_from_image(front_stages["thresholded"], ocr_engine=ocr_engine)
        if not front_text.strip():
            # Fallback to raw image if binarization was too stark
            front_text = extract_text_from_image(front_img, ocr_engine=ocr_engine)
        if front_text.strip():
            combined_extracted_text.append(front_text)

    # 2. Process Back Image
    if back_img is not None:
        status_text.text("Step 2/5: Preprocessing and extracting text from Back Package Image...")
        progress_bar.progress(35)
        back_stages = preprocess_pipeline(back_img, target_width=1200, return_stages=True)
        back_text = extract_text_from_image(back_stages["thresholded"], ocr_engine=ocr_engine)
        if not back_text.strip():
            back_text = extract_text_from_image(back_img, ocr_engine=ocr_engine)
        if back_text.strip():
            combined_extracted_text.append(back_text)

    full_ocr_text = "\n\n".join(combined_extracted_text).strip()
    if not full_ocr_text:
        raise ValueError("OCR could not detect readable text from the provided image(s). Please try a clearer photo.")

    # Save raw OCR text
    save_extracted_text(full_ocr_text, OUTPUTS_DIR / "result.txt")

    # 3. Entity Parsing
    status_text.text("Step 3/5: Parsing structured food entities (Ingredients, Nutrition, Claims, FSSAI)...")
    progress_bar.progress(55)
    parsed_json = parse_food_label(full_ocr_text)
    save_parsed_json(parsed_json, OUTPUTS_DIR / "result.json")

    # 4. Semantic RAG Retrieval from ChromaDB
    status_text.text("Step 4/5: Semantically retrieving FSSAI regulations from ChromaDB knowledge base...")
    progress_bar.progress(75)
    rag_output = retrieve_regulations_for_label(parsed_json, top_k=2)
    retrieved_regs = rag_output.get("all_retrievals", [])

    # Save RAG output
    with open(OUTPUTS_DIR / "retrieval_results.json", "w", encoding="utf-8") as f:
        json.dump(rag_output, f, indent=2, ensure_ascii=False)

    # 5. AI Compliance & Health Analysis
    status_text.text("Step 5/5: Executing AI statutory compliance & physiological health risk analysis...")
    progress_bar.progress(90)
    compliance_result = run_compliance_audit(parsed_json, retrieved_regs)
    health_result = run_health_analysis(parsed_json, compliance_result)

    # Save outputs
    with open(OUTPUTS_DIR / "compliance_report.json", "w", encoding="utf-8") as f:
        json.dump(compliance_result.model_dump(), f, indent=2, ensure_ascii=False)
    with open(OUTPUTS_DIR / "health_report.json", "w", encoding="utf-8") as f:
        json.dump(health_result.model_dump(), f, indent=2, ensure_ascii=False)

    progress_bar.progress(100)
    status_text.text("Audit Pipeline Successfully Completed!")
    return parsed_json, compliance_result, health_result, retrieved_regs, full_ocr_text


# ==============================================================================
# SECTION RENDERERS
# ==============================================================================

def render_header():
    """Renders the top branding banner."""
    col_l, col_r = st.columns([1.2, 3])
    with col_l:
        if LOGO_PATH.exists():
            st.image(str(LOGO_PATH), use_container_width=True)
        else:
            st.title("LabelLens")
    with col_r:
        st.markdown(
            "### **AI-Powered Food Label Auditor & Public Health Inspector**\n"
            "Automated Statutory Compliance • Ingredient Safety Intelligence • Official Complaint Preparation"
        )
    st.markdown("---")


def render_sidebar():
    """Renders the unified sidebar controls."""
    with st.sidebar:
        if LOGO_PATH.exists():
            st.image(str(LOGO_PATH), use_container_width=True)
        st.markdown("## 🔍 **Audit Controller**")
        st.caption("Upload packaged food images or select benchmark products.")

        # Uploaders
        st.markdown("#### 📷 1. Upload Packaging Images")
        front_file = st.file_uploader("Front Image (Brand & Claims)", type=["png", "jpg", "jpeg", "webp"], key="sb_front")
        back_file = st.file_uploader("Back Image (Ingredients & Nutrition)", type=["png", "jpg", "jpeg", "webp"], key="sb_back")

        # Benchmark presets
        st.markdown("#### 📦 2. Or Select Benchmark Sample")
        raw_options = ["None (Use uploaded images)"]
        if RAW_DIR.exists():
            sample_files = sorted([f.name for f in RAW_DIR.glob("*.png")])
            raw_options.extend(sample_files)
        selected_sample = st.selectbox("Benchmark Products (32 Available):", raw_options, index=1 if len(raw_options) > 1 else 0)

        # Run Button
        st.markdown("---")
        run_btn = st.button("🚀 Run Complete Food Label Audit", type="primary", use_container_width=True)

        st.markdown("---")
        st.markdown("#### ⚙️ System Status")
        ollama_status = is_ollama_available()
        if ollama_status:
            st.success("🟢 **Ollama Connected** (Local LLM Active)")
        else:
            st.info("🟡 **Grounded Statutory Engine** (Deterministic Mode Active)")

        st.caption("FSSAI Knowledge Base: **2,241 Chunks Active**")
        st.caption("LabelLens Final Year Project • Part 8")

        return front_file, back_file, selected_sample, run_btn


def render_product_overview(label_data: Dict[str, Any]):
    """Section 1: Product Overview."""
    st.markdown("### 📦 1. Product Overview")
    prod_info = label_data.get("product_information", {})
    reg_details = label_data.get("regulatory_details", {})
    dates = label_data.get("manufacturing_and_expiry", {})

    p_name = prod_info.get("product_name") or label_data.get("product_name", "Unknown Product")
    net_qty = prod_info.get("net_quantity") or label_data.get("net_quantity", "Not Declared")
    diet = prod_info.get("dietary_type") or label_data.get("dietary_type", "Not Declared")
    fssai_lic = reg_details.get("fssai_license_number") or label_data.get("fssai_license", "Not Declared")

    col1, col2, col3, col4 = st.columns(4)
    with col1:
        st.metric("Product Name", p_name)
    with col2:
        st.metric("Net Quantity", net_qty)
    with col3:
        diet_icon = "🟢" if diet == "Vegetarian" else ("🔴" if diet == "Non-Vegetarian" else "⚪")
        st.metric("Dietary Status", f"{diet_icon} {diet}")
    with col4:
        lic_icon = "🛡️" if fssai_lic != "Not Declared" and fssai_lic != "Not Available" else "⚠️"
        st.metric("FSSAI License", f"{lic_icon} {fssai_lic}")

    # Sub-row for Dates & Claims
    sub1, sub2, sub3, sub4 = st.columns(4)
    with sub1:
        st.caption(f"**Mfg Date:** `{dates.get('manufacturing_date', 'Not Available')}`")
    with sub2:
        st.caption(f"**Expiry / Best Before:** `{dates.get('expiry_date', 'Not Available')}`")
    with sub3:
        st.caption(f"**Batch / Lot No:** `{dates.get('batch_number', 'Not Available')}`")
    with sub4:
        claims = label_data.get("claims", ["None Declared"])
        st.caption(f"**Declared Claims:** {', '.join(claims) if claims else 'None'}")


def render_compliance_status(compliance_data: Any):
    """Section 2: Compliance Status with Traffic Light Indicator."""
    st.markdown("### ⚖️ 2. FSSAI Statutory Compliance Status")
    c_dict = compliance_data.model_dump() if hasattr(compliance_data, "model_dump") else compliance_data

    status = c_dict.get("status", "Under Review")
    score = c_dict.get("score", 0)
    conf = round(c_dict.get("confidence", 0.0) * 100, 1)

    # Traffic light banner
    if status == "Compliant":
        st.success(f"### 🟢 STATUTORY VERDICT: COMPLIANT (Score: {score}%)")
        st.markdown("The product package satisfies all primary FSSAI mandatory labelling and packaging regulations.")
    elif status == "Needs Review":
        st.warning(f"### 🟡 STATUTORY VERDICT: NEEDS REVIEW (Score: {score}%)")
        st.markdown("Minor omissions or missing mandatory declarations detected. Verification required before commercial distribution.")
    else:
        st.error(f"### 🔴 STATUTORY VERDICT: POTENTIALLY NON-COMPLIANT (Score: {score}%)")
        st.markdown("Critical statutory breaches or deceptive front-of-pack claims detected violating FSSAI regulations.")

    m1, m2, m3, m4 = st.columns(4)
    with m1:
        st.metric("Compliance Score", f"{score} / 100")
    with m2:
        st.metric("Model Confidence", f"{conf}%")
    with m3:
        st.metric("Statutory Breaches", f"{len(c_dict.get('violations', []))} Detected")
    with m4:
        st.metric("Cross-Referenced Rules", f"{len(c_dict.get('matched_rules', []))} Evaluated")


def render_detected_violations(compliance_data: Any):
    """Section 3: Detected Violations & Missing Fields."""
    st.markdown("### 🚨 3. Detected Statutory Violations & Legal Findings")
    c_dict = compliance_data.model_dump() if hasattr(compliance_data, "model_dump") else compliance_data
    violations = c_dict.get("violations", [])
    missing = c_dict.get("missing_information", [])

    if violations:
        for idx, v in enumerate(violations, 1):
            sev = v.get("severity", "Medium")
            color_badge = "red" if sev == "High" else ("orange" if sev == "Medium" else "blue")
            with st.expander(f"⚠️ Violation #{idx}: [{sev.upper()} SEVERITY] {v.get('issue')}", expanded=True):
                st.markdown(f"**Regulatory Breach:** :{color_badge}[{v.get('issue')}]")
                st.markdown(f"**Statutory Clause:** `{v.get('clause')}`")
                if v.get("regulation_source"):
                    st.caption(f"**Official Source Gazette:** `{v.get('regulation_source')}`")
    else:
        st.success("🎉 No regulatory violations detected! All evaluated statutory criteria were satisfied.")

    if missing:
        st.markdown("#### 📋 Missing Mandatory Label Declarations:")
        m_rows = []
        for m in missing:
            imp_icon = "🔴 Mandatory" if m.get("importance") == "Mandatory" else "🟡 Recommended"
            m_rows.append({
                "Missing Declaration": m.get("field_name"),
                "Statutory Mandate": m.get("statutory_requirement"),
                "Legal Importance": imp_icon
            })
        st.dataframe(pd.DataFrame(m_rows), use_container_width=True, hide_index=True)


def render_health_analysis(health_data: Any):
    """Section 4: Health Analysis & Demographic Alerts."""
    st.markdown("### 🩺 4. Health Risk Analysis & Vulnerable Cohort Profiling")
    h_dict = health_data.model_dump() if hasattr(health_data, "model_dump") else health_data

    h_score = h_dict.get("health_score", 0)
    risk_tier = h_dict.get("overall_risk", "Unclassified")

    # Hazard Card
    if risk_tier == "Low":
        st.success(f"### 🟢 OVERALL HEALTH HAZARD: LOW RISK (Health Score: {h_score}/100)")
    elif risk_tier == "Medium":
        st.warning(f"### 🟡 OVERALL HEALTH HAZARD: MEDIUM RISK (Health Score: {h_score}/100)")
    else:
        st.error(f"### 🔴 OVERALL HEALTH HAZARD: HIGH RISK (Health Score: {h_score}/100)")

    h1, h2, h3 = st.columns(3)
    with h1:
        st.metric("Nutritional Health Score", f"{h_score} / 100")
    with h2:
        st.metric("Critical Nutrients Exceeded", f"{len(h_dict.get('high_nutrients', []))} Items")
    with h3:
        st.metric("Demographic Cohort Alerts", f"{len(h_dict.get('demographic_alerts', []))} Groups")

    # High Nutrients
    high_nutrients = h_dict.get("high_nutrients", [])
    if high_nutrients:
        st.markdown("#### ⚠️ Nutrients Exceeding FSSAI / WHO Upper Benchmarks:")
        hn_rows = []
        for hn in high_nutrients:
            hn_rows.append({
                "Critical Nutrient": hn.get("nutrient"),
                "Detected Amount": hn.get("value"),
                "High-Risk Threshold": hn.get("threshold", "Upper Tier Limit")
            })
        st.dataframe(pd.DataFrame(hn_rows), use_container_width=True, hide_index=True)

    # Demographic alerts
    alerts = h_dict.get("demographic_alerts", [])
    if alerts:
        st.markdown("#### 👥 Personalized Demographic & Clinical Warnings:")
        for idx, da in enumerate(alerts, 1):
            badge = "🔴 High Concern" if da.get("risk_level") == "High" else "🟡 Moderate Concern"
            with st.expander(f"Cohort #{idx}: {da.get('group')} ({badge})", expanded=True):
                st.markdown(f"**Clinical Rationale:** {da.get('reason')}")
                if da.get("recommendation"):
                    st.info(f"💡 **Dietary Guidance:** {da.get('recommendation')}")


def render_ingredient_analysis(label_data: Dict[str, Any], health_data: Any):
    """Section 5: Searchable Ingredient & INS Additives Analysis."""
    st.markdown("### 🌾 5. Ingredient Safety Intelligence & Chemical Additives")
    h_dict = health_data.model_dump() if hasattr(health_data, "model_dump") else health_data

    search_query = st.text_input("🔍 Search ingredients or INS codes in this product:", "", key="ing_search_box")

    insights = h_dict.get("ingredient_insights", [])
    warnings = h_dict.get("warnings", [])

    if insights or warnings:
        all_rows = []
        for item in insights:
            name = item.get("matched_ingredient", "")
            cat = item.get("category", "")
            purpose = item.get("purpose", "")
            effects = item.get("health_effects", "")
            ref = item.get("reference", "")

            # Filter search
            if search_query.lower() in name.lower() or search_query.lower() in effects.lower() or search_query.lower() in cat.lower():
                all_rows.append({
                    "Ingredient": name,
                    "Category": cat,
                    "Technological Purpose": purpose,
                    "Health Impact / Risk": effects,
                    "Scientific Reference": ref
                })

        for w in warnings:
            ing = w.get("ingredient", "")
            if search_query.lower() in ing.lower() or search_query.lower() in w.get("risk", "").lower():
                all_rows.append({
                    "Ingredient": ing,
                    "Category": w.get("category", "Additive"),
                    "Technological Purpose": "Additive / Preservative / Flavour",
                    "Health Impact / Risk": f"[{w.get('severity', 'Medium')} SEVERITY] {w.get('risk')}",
                    "Scientific Reference": w.get("reference", "Statutory Schedule") or "FSSAI Regulations"
                })

        if all_rows:
            # Deduplicate by Ingredient
            dedup_rows = []
            seen_names = set()
            for r in all_rows:
                if r["Ingredient"] not in seen_names:
                    seen_names.add(r["Ingredient"])
                    dedup_rows.append(r)
            st.dataframe(pd.DataFrame(dedup_rows), use_container_width=True, hide_index=True)
        else:
            st.info(f"No ingredients matching '{search_query}'.")
    else:
        ings = label_data.get("ingredients", [])
        st.write("Declared Ingredients: ", ", ".join(ings) if ings else "Not Declared")


def render_nutrition_facts(health_data: Any):
    """Section 6: Nutrition Facts Table with Risk Tiering."""
    st.markdown("### 🥗 6. Extracted Nutrition Facts & Benchmark Classifications")
    h_dict = health_data.model_dump() if hasattr(health_data, "model_dump") else health_data
    breakdown = h_dict.get("nutrition_breakdown", [])

    if breakdown:
        rows = []
        for nb in breakdown:
            tier = nb.get("risk_level", "Medium")
            tier_badge = "🟢 Low Risk" if tier == "Low" else ("🟡 Medium" if tier == "Medium" else "🔴 High Risk")
            rows.append({
                "Nutrient": nb.get("nutrient"),
                "Amount": f"{nb.get('amount_value')} {nb.get('unit')}",
                "FSSAI/WHO Risk Tier": tier_badge,
                "Benchmark Standard": nb.get("benchmark_standard"),
                "Health Concern": nb.get("health_implication") or "Balanced intake recommended."
            })
        st.dataframe(pd.DataFrame(rows), use_container_width=True, hide_index=True)
    else:
        st.info("No nutrition facts table detected or extracted from the packaging.")


def render_fssai_clauses(retrieved_regs: List[Dict[str, Any]]):
    """Section 7: Relevant FSSAI Clauses."""
    st.markdown("### 📚 7. Retrieved FSSAI Statutory Clauses & Legal Grounding")
    if retrieved_regs:
        st.caption(f"Showing top matching FSSAI statutory gazette provisions retrieved from ChromaDB:")
        for item in retrieved_regs[:4]:
            with st.expander(f"Clause Query: '{item.get('query')}' (Entity: {item.get('entity_name')})"):
                for idx, r in enumerate(item.get("results", []), 1):
                    sim_pct = round(r.get("score", 0.0) * 100, 1)
                    st.markdown(f"**Match #{idx}:** `{r.get('source')}` (Page {r.get('page')}) — **Similarity: {sim_pct}%**")
                    st.caption(f"Section Header: `{r.get('section_header')}`")
                    st.markdown(r.get("text", ""), unsafe_allow_html=True)
                    st.markdown("---")
    else:
        st.info("No external FSSAI regulations retrieved.")


def render_export_and_complaint(
    label_data: Dict[str, Any],
    compliance_data: Any,
    health_data: Any,
    retrieved_regs: List[Dict[str, Any]]
):
    """Section 8: Multi-Format Evidence Export & Regulatory Complaint Filing (Part 9)."""
    st.markdown("---")
    st.markdown("### 📤 8. Multi-Format Evidence Export & Complaint Dispatch Hub (Part 9)")
    st.caption("Generate formal statutory complaints, export multi-format dossiers, dispatch via SMTP Email, and share via WhatsApp.")

    gen = get_complaint_generator()
    export_mgr = get_export_manager()
    hist_mgr = get_history_manager()
    wa_svc = get_whatsapp_service()

    c1, c2 = st.columns([1, 1], gap="large")

    with c1:
        st.markdown("#### 📄 8.1 Multi-Format Audit Evidence Downloads")
        st.caption("Publication-quality dossiers formatted in 4 standard compliance formats:")

        # Prepare complaint object
        complaint_obj = gen.generate_complaint(
            label_data=label_data,
            compliance_data=compliance_data,
            health_data=health_data,
            retrieved_regulations=retrieved_regs,
            user_remarks=st.session_state.get("dash_user_remarks", "")
        )

        # Export 4 formats
        exports = export_mgr.export_all_formats(
            complaint_obj=complaint_obj,
            label_data=label_data,
            compliance_data=compliance_data,
            health_data=health_data,
            retrieved_regulations=retrieved_regs
        )

        col_d1, col_d2 = st.columns(2)
        with col_d1:
            if exports.get("pdf") and Path(exports["pdf"]).exists():
                st.download_button(
                    "📑 Download PDF Report",
                    data=Path(exports["pdf"]).read_bytes(),
                    file_name=Path(exports["pdf"]).name,
                    mime="application/pdf",
                    use_container_width=True
                )
            if exports.get("json") and Path(exports["json"]).exists():
                st.download_button(
                    "📦 Download JSON Evidence",
                    data=Path(exports["json"]).read_bytes(),
                    file_name=Path(exports["json"]).name,
                    mime="application/json",
                    use_container_width=True
                )
        with col_d2:
            if exports.get("csv") and Path(exports["csv"]).exists():
                st.download_button(
                    "📊 Download CSV Summary",
                    data=Path(exports["csv"]).read_bytes(),
                    file_name=Path(exports["csv"]).name,
                    mime="text/csv",
                    use_container_width=True
                )
            if exports.get("txt") and Path(exports["txt"]).exists():
                st.download_button(
                    "📜 Download TXT Letter",
                    data=Path(exports["txt"]).read_bytes(),
                    file_name=Path(exports["txt"]).name,
                    mime="text/plain",
                    use_container_width=True
                )

        st.info(f"📁 Evidence dossiers archived in: `{export_mgr.exports_dir}`\n\n**Tracking ID:** `{complaint_obj['complaint_id']}`")

    with c2:
        st.markdown("#### 🚨 8.2 Statutory Complaint Preparation & Transmission")
        st.caption("Configure consumer observations, preview drafts, and transmit via Email or WhatsApp:")

        user_notes = st.text_area(
            "Consumer Remarks / Purchase Evidence:",
            placeholder="e.g. Purchased at local supermarket; packaging claimed 'No Added Preservatives' but ingredient list declared chemical preservative INS 211.",
            height=85,
            key="dash_complaint_remarks"
        )
        st.session_state["dash_user_remarks"] = user_notes

        col_act1, col_act2 = st.columns(2)
        with col_act1:
            if st.button("📝 Archive in SQLite History", type="primary", use_container_width=True):
                hist_mgr.add_complaint(
                    complaint_obj=complaint_obj,
                    export_location=str(exports.get("json", ""))
                )
                st.success(f"✅ Complaint `{complaint_obj['complaint_id']}` recorded in SQLite history database!")

        with col_act2:
            wa_url = wa_svc.generate_web_url(complaint_obj=complaint_obj)
            st.link_button("💬 Share via WhatsApp", url=wa_url, use_container_width=True)

        with st.expander("📄 View Formal Legal Complaint Dossier (TXT)", expanded=False):
            st.text(complaint_obj.get("communication_drafts", {}).get("formal_complaint_text", ""))

        with st.expander("📧 View Official Email Draft", expanded=False):
            st.markdown(f"**Subject:** `{complaint_obj.get('communication_drafts', {}).get('email_subject', '')}`")
            st.text(complaint_obj.get("communication_drafts", {}).get("email_body", ""))


# ==============================================================================
# MAIN DASHBOARD ENTRYPOINT
# ==============================================================================
def render_dashboard():
    """Main application loop."""
    render_header()
    front_file, back_file, selected_sample, run_btn = render_sidebar()

    # Session state for persistent dashboard results
    if "audit_data" not in st.session_state:
        st.session_state.audit_data = None

    # Load active images
    front_img = None
    back_img = None

    if front_file is not None:
        try:
            front_img = Image.open(front_file)
        except Exception as e:
            st.error(f"Error loading front image: {e}")

    if back_file is not None:
        try:
            back_img = Image.open(back_file)
        except Exception as e:
            st.error(f"Error loading back image: {e}")

    # Fallback to benchmark sample if no upload
    if front_img is None and back_img is None and selected_sample != "None (Use uploaded images)":
        sample_path = RAW_DIR / selected_sample
        if sample_path.exists():
            front_img = Image.open(sample_path)

    # When user triggers Run Analysis
    if run_btn:
        if front_img is None and back_img is None:
            st.warning("⚠️ Please upload a packaging photo or choose a benchmark sample from the sidebar.")
            return

        progress_bar = st.progress(0)
        status_text = st.empty()

        try:
            parsed_json, comp_res, health_res, retrieved_regs, raw_text = run_full_audit_pipeline(
                front_img=front_img,
                back_img=back_img,
                progress_bar=progress_bar,
                status_text=status_text
            )
            st.session_state.audit_data = {
                "label_data": parsed_json,
                "compliance_data": comp_res,
                "health_data": health_res,
                "retrieved_regs": retrieved_regs,
                "raw_text": raw_text
            }
        except Exception as e:
            st.error(f"Audit Pipeline Error: {e}")
            logger.error(f"Pipeline error: {e}", exc_info=True)

    # If audit data is in session state or default outputs exist
    if st.session_state.audit_data is None:
        # Check if previous audit outputs exist to show initial preview
        res_file = OUTPUTS_DIR / "result.json"
        comp_file = OUTPUTS_DIR / "compliance_report.json"
        health_file = OUTPUTS_DIR / "health_report.json"

        if res_file.exists() and comp_file.exists() and health_file.exists():
            try:
                with open(res_file, "r", encoding="utf-8") as f:
                    p_json = json.load(f)
                with open(comp_file, "r", encoding="utf-8") as f:
                    c_json = json.load(f)
                with open(health_file, "r", encoding="utf-8") as f:
                    h_json = json.load(f)
                ret_file = OUTPUTS_DIR / "retrieval_results.json"
                r_regs = []
                if ret_file.exists():
                    with open(ret_file, "r", encoding="utf-8") as f:
                        r_regs = json.load(f).get("all_retrievals", [])

                st.session_state.audit_data = {
                    "label_data": p_json,
                    "compliance_data": c_json,
                    "health_data": h_json,
                    "retrieved_regs": r_regs,
                    "raw_text": ""
                }
            except Exception:
                pass

    # Render dashboard sections if data available
    if st.session_state.audit_data:
        data = st.session_state.audit_data
        render_product_overview(data["label_data"])
        st.markdown("---")
        render_compliance_status(data["compliance_data"])
        st.markdown("---")
        render_detected_violations(data["compliance_data"])
        st.markdown("---")
        render_health_analysis(data["health_data"])
        st.markdown("---")
        render_ingredient_analysis(data["label_data"], data["health_data"])
        st.markdown("---")
        render_nutrition_facts(data["health_data"])
        st.markdown("---")
        render_fssai_clauses(data["retrieved_regs"])
        render_export_and_complaint(
            label_data=data["label_data"],
            compliance_data=data["compliance_data"],
            health_data=data["health_data"],
            retrieved_regs=data["retrieved_regs"]
        )
    else:
        st.info("👆 Please upload packaging images or select a sample from the sidebar and click **'Run Complete Food Label Audit'** to begin.")


if __name__ == "__main__":
    st.set_page_config(
        page_title="LabelLens – AI Food Label Auditor (Part 8 Dashboard)",
        page_icon="🔍",
        layout="wide",
        initial_sidebar_state="expanded"
    )
    render_dashboard()

