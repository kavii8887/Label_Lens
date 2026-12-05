"""
src/document_loader.py
==============================================================================
Module: High-Fidelity FSSAI Regulatory Document Loader
Project: LabelLens – AI Powered Food Label Auditor (Part 4: Vector Knowledge Base)
Description:
    Loads complex official FSSAI regulatory documents (PDFs) containing multi-column
    statutory tables, hierarchical clause numbers, and legal paragraphs.
    Uses PyMuPDF (pymupdf4llm) to convert complex table matrices directly into
    standardized GitHub-Flavored Markdown (GFM) tables while preserving section
    headers, bullet structures, and page metadata.
    Includes persistent caching to allow sub-second loading after initial ingestion.
==============================================================================
"""

import os
import re
import json
import hashlib
from pathlib import Path
from typing import List, Dict, Any, Optional

import pymupdf
import pymupdf4llm

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_FSSAI_DIR = PROJECT_ROOT / "data" / "fssai"
CACHE_DIR = PROJECT_ROOT / "data" / "cache"
CACHE_DIR.mkdir(parents=True, exist_ok=True)

# Canonical mapping of official FSSAI gazette filenames to descriptive regulatory titles
DOCUMENT_TITLES = {
    "labelling_display.pdf": "FSSAI Food Safety and Standards (Labelling and Display) Regulations, 2020 (Version VIII)",
    "appendix_a.pdf": "FSSAI Food Additives & Food Category System (Appendix A)",
    "appendix_b.pdf": "FSSAI Microbiological Requirements & Hygiene Indicator Organisms (Appendix B)",
    "appendix_c.pdf": "FSSAI Use of Processing Aids in Food Products (Appendix C)",
    "chapter 3_substances_added.pdf": "FSSAI Standards for Substances Added to Food (Nutrients, Botanicals, Amino Acids)",
    "advertising_claims.pdf": "FSSAI Food Safety and Standards (Advertising and Claims) Regulations, 2018",
    "packaging.pdf": "FSSAI Food Safety and Standards (Packaging) Regulations, 2018",
    "chapter1_general.pdf": "FSSAI General Statutory Regulations & Statutory Definitions"
}


def compute_file_hash(file_path: Path) -> str:
    """Computes SHA-256 hash of a file for cache invalidation."""
    hasher = hashlib.sha256()
    with open(file_path, "rb") as f:
        while chunk := f.read(65536):
            hasher.update(chunk)
    return hasher.hexdigest()[:16]


def clean_page_markdown(markdown_text: str) -> str:
    """
    Cleans structural artifacts from extracted PDF page markdown:
    - Strips repetitive page number and version footers (e.g. '13 | Version-VIII (09.09.2025)').
    - Normalizes cell line breaks (<br>) into spaces for clean reading.
    - Removes consecutive empty blank lines.
    """
    if not markdown_text:
        return ""

    lines = markdown_text.split("\n")
    cleaned_lines = []

    for line in lines:
        stripped = line.strip()

        # Remove page footers like '13 | Version-VIII (09.09.2025)' or '2 | Version 2 (01.08.2025)'
        if re.search(r"^\*{0,2}\d+\s*\|\s*\*?\*?\s*V\s*e?\s*r\s*s\s*i\s*o\s*n.*$", stripped, re.IGNORECASE):
            continue
        if re.search(r"^\d+\s*\|\s*Version.*$", stripped, re.IGNORECASE):
            continue

        # In table rows, normalize <br> tags to space so chemical names and numbers read naturally
        if stripped.startswith("|"):
            line = re.sub(r"<br\s*/?>", " ", line)
            line = re.sub(r"<sup>(\d+)</sup>", r"[\1]", line)  # Standardize superscript footnotes

        cleaned_lines.append(line)

    result = "\n".join(cleaned_lines)
    # Collapse multiple blank lines
    result = re.sub(r"\n{3,}", "\n\n", result)
    return result.strip()


def load_single_pdf(
    pdf_path: Path,
    use_cache: bool = True
) -> List[Dict[str, Any]]:
    """
    Loads and extracts structured Markdown from a single FSSAI PDF document.
    Preserves tables as GFM Markdown tables and paragraphs with hierarchical headings.
    Utilizes local JSON cache if the PDF has not changed.

    Parameters:
    -----------
    pdf_path : Path
        Path to the PDF file.
    use_cache : bool
        Whether to use or write to the JSON cache.

    Returns:
    --------
    List[Dict[str, Any]]
        List of page dictionaries:
        [{"text": "...", "metadata": {"source": "...", "page": 1, ...}}]
    """
    pdf_path = Path(pdf_path)
    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF file not found: {pdf_path}")

    filename = pdf_path.name
    friendly_title = DOCUMENT_TITLES.get(filename, filename.replace("_", " ").replace(".pdf", "").title())
    file_hash = compute_file_hash(pdf_path)
    cache_file = CACHE_DIR / f"{pdf_path.stem}_{file_hash}.json"

    # Check cache first
    if use_cache and cache_file.exists():
        try:
            with open(cache_file, "r", encoding="utf-8") as cf:
                cached_data = json.load(cf)
            return cached_data
        except Exception:
            pass  # Recompute if cache is corrupted

    # Extract using pymupdf4llm
    page_chunks = pymupdf4llm.to_markdown(str(pdf_path), page_chunks=True)
    total_pages = len(page_chunks)

    structured_pages = []
    for idx, page in enumerate(page_chunks, start=1):
        raw_text = page.get("text", "")
        clean_text = clean_page_markdown(raw_text)

        if not clean_text:
            continue

        page_meta = {
            "source": filename,
            "document_title": friendly_title,
            "page": idx,
            "total_pages": total_pages,
            "file_path": str(pdf_path.resolve())
        }

        structured_pages.append({
            "text": clean_text,
            "metadata": page_meta
        })

    # Save to cache
    if use_cache and structured_pages:
        try:
            with open(cache_file, "w", encoding="utf-8") as cf:
                json.dump(structured_pages, cf, ensure_ascii=False, indent=2)
        except Exception as e:
            print(f"[WARNING] Failed to write cache for {filename}: {e}")

    return structured_pages


def load_all_fssai_documents(
    directory: Path = DEFAULT_FSSAI_DIR,
    use_cache: bool = True
) -> List[Dict[str, Any]]:
    """
    Discovers and extracts text and tables from all official FSSAI regulatory PDFs
    in the designated folder.

    Parameters:
    -----------
    directory : Path
        Directory containing official FSSAI PDF files.
    use_cache : bool
        Whether to utilize pre-computed page caches.

    Returns:
    --------
    List[Dict[str, Any]]
        Flattened list of structured page dictionaries across all loaded documents.
    """
    directory = Path(directory)
    if not directory.exists():
        print(f"[ERROR] Directory does not exist: {directory}")
        return []

    pdf_files = sorted(list(directory.glob("*.pdf")))
    if not pdf_files:
        print(f"[WARNING] No PDF files found in {directory}")
        return []

    print(f"[INFO] Ingesting {len(pdf_files)} official FSSAI regulatory documents from '{directory}'...")
    all_pages = []

    for pdf_file in pdf_files:
        try:
            pages = load_single_pdf(pdf_file, use_cache=use_cache)
            all_pages.extend(pages)
            print(f"       -> Loaded '{pdf_file.name}' ({len(pages)} pages)")
        except Exception as e:
            print(f"[ERROR] Failed to load '{pdf_file.name}': {e}")

    print(f"[SUCCESS] Total pages loaded across {len(pdf_files)} documents: {len(all_pages)}")
    return all_pages


if __name__ == "__main__":
    print("--- Document Loader Quick Test ---")
    docs = load_all_fssai_documents()
    if docs:
        sample = docs[0]
        print(f"\nSample Page from '{sample['metadata']['source']}' (Page {sample['metadata']['page']}):")
        print(sample["text"][:400])
