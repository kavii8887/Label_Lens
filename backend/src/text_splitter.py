"""
src/text_splitter.py
==============================================================================
Module: Table-Aware & Hierarchy-Preserving Semantic Text Splitter
Project: LabelLens – AI Powered Food Label Auditor (Part 4: Vector Knowledge Base)
Description:
    Engineered specifically for official statutory FSSAI documents.
    Solves two primary document-AI challenges:
    1. Table Integrity:
       Splits multi-column Markdown tables into bounded row clusters while
       automatically injecting the table title and column header row into
       every sub-chunk, ensuring zero context loss for downstream embeddings.
    2. Hierarchy & Clause Context:
       Tracks statutory section numbers, sub-regulations, and category hierarchies
       (e.g., '(4) Declaration regarding Veg or Non veg.-' or '1.6.4 Processed cheese')
       and prepends the legal context path to each paragraph chunk.
==============================================================================
"""

import os
import sys
import re
from pathlib import Path
from typing import List, Dict, Any, Optional

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))


def is_table_row(line: str) -> bool:
    """Checks if a stripped line is a Markdown table row."""
    s = line.strip()
    return s.startswith("|") and s.endswith("|") and len(s) > 2


def is_table_delimiter(line: str) -> bool:
    """Checks if a stripped line is a Markdown table column delimiter row (e.g. |---|---|)."""
    s = line.strip()
    if not is_table_row(s):
        return False
    # Check if inside the pipes are dashes and colons
    inner = s[1:-1].replace("|", "").replace("-", "").replace(":", "").replace(" ", "")
    return len(inner) == 0


def clean_cell_text(text: str) -> str:
    """Cleans internal HTML tags, breaks, and excessive asterisks from table cells."""
    t = re.sub(r"<br\s*/?>", " ", text)
    t = re.sub(r"</?sup>", "", t)
    t = re.sub(r"\*{2,}", "", t)  # Strip bolding inside tables for cleaner vector matching
    t = re.sub(r"\s+", " ", t)
    return t.strip()


def extract_section_title(line: str) -> Optional[str]:
    """
    Detects if a line represents a statutory heading or table name.
    Examples:
    - '# **Food Safety and Standards ...**'
    - 'TABLE 1: ANTIFOAMING AGENTS'
    - '(4) Declaration regarding Veg or Non veg.-'
    - '1.6.4 Processed cheese'
    - '2. Definitions'
    """
    s = line.strip()
    s_clean = re.sub(r"^[#\s*]+", "", s).rstrip("*# \t")

    # Table identifier
    if re.search(r"^(?:TABLE|Table)\s*[\dA-Za-z]+.*", s_clean, re.IGNORECASE):
        return s_clean

    # Subsection numbering like (4) Declaration regarding Veg or Non veg.-
    if re.search(r"^\(\d+\)\s+[A-Za-z].*", s_clean):
        return s_clean

    # Numerical clause like 1.6.4 Processed cheese or 1. Short title
    if re.search(r"^\d+(?:\.\d+)*\s+[A-Za-z].*", s_clean):
        return s_clean

    # Markdown header
    if line.startswith("#"):
        return s_clean

    return None


def chunk_table(
    table_lines: List[str],
    table_title: str,
    doc_title: str,
    max_rows_per_chunk: int = 7
) -> List[str]:
    """
    Splits a Markdown table into row clusters, guaranteeing that the table title
    and column headers are replicated at the top of each sub-chunk.
    """
    if len(table_lines) < 2:
        return ["\n".join(table_lines)]

    # Clean cell contents
    cleaned_lines = []
    for l in table_lines:
        cells = l.split("|")
        cleaned_cells = [clean_cell_text(c) for c in cells]
        cleaned_lines.append("|".join(cleaned_cells))

    # Identify header rows (row 0: column names, row 1: separator)
    header_row = cleaned_lines[0]
    delimiter_row = cleaned_lines[1] if is_table_delimiter(cleaned_lines[1]) else "|---|---|"
    data_rows = cleaned_lines[2:] if is_table_delimiter(cleaned_lines[1]) else cleaned_lines[1:]

    if not data_rows:
        return ["\n".join(cleaned_lines)]

    # If small table, return whole
    if len(data_rows) <= max_rows_per_chunk:
        header_text = f"### [Regulation Table: {table_title}]\n" if table_title else "### [Regulation Table]\n"
        return [header_text + "\n".join([header_row, delimiter_row] + data_rows)]

    # Split into batches of max_rows_per_chunk
    chunks = []
    total_rows = len(data_rows)
    for i in range(0, total_rows, max_rows_per_chunk):
        batch = data_rows[i: i + max_rows_per_chunk]
        part_num = (i // max_rows_per_chunk) + 1
        total_parts = (total_rows + max_rows_per_chunk - 1) // max_rows_per_chunk

        chunk_header = f"### [Regulation Table: {table_title} (Part {part_num}/{total_parts})]\n" if table_title else f"### [Regulation Table (Part {part_num}/{total_parts})]\n"
        full_chunk = chunk_header + "\n".join([header_row, delimiter_row] + batch)
        chunks.append(full_chunk)

    return chunks


def chunk_paragraph(
    text: str,
    section_title: str,
    doc_title: str,
    max_chunk_chars: int = 1200,
    overlap_chars: int = 120
) -> List[str]:
    """
    Splits narrative statutory text and numbered subclauses into semantic chunks
    along sentence boundaries, prepending the active legal context path.
    """
    text = text.strip()
    if not text:
        return []

    context_prefix = ""
    if section_title:
        context_prefix = f"### [Clause: {section_title}]\n\n"
    elif doc_title:
        context_prefix = f"### [{doc_title}]\n\n"

    # If short, return with context
    if len(text) <= max_chunk_chars:
        return [context_prefix + text]

    # Split along sentence boundaries
    sentences = re.split(r"(?<=[.;\n])\s+", text)
    chunks = []
    current_sentences = []
    current_length = 0

    for sentence in sentences:
        s_len = len(sentence)
        if current_length + s_len > max_chunk_chars and current_sentences:
            chunk_body = " ".join(current_sentences)
            chunks.append(context_prefix + chunk_body)

            # Keep last sentence for overlap
            overlap_sentence = current_sentences[-1] if len(current_sentences[-1]) < overlap_chars else ""
            current_sentences = [overlap_sentence, sentence] if overlap_sentence else [sentence]
            current_length = sum(len(s) for s in current_sentences)
        else:
            current_sentences.append(sentence)
            current_length += s_len

    if current_sentences:
        chunk_body = " ".join(current_sentences)
        chunks.append(context_prefix + chunk_body)

    return chunks


def chunk_single_page(page_doc: Dict[str, Any]) -> List[Dict[str, Any]]:
    """
    Chunks a single page into structured chunks, distinguishing between
    Markdown tables and legal paragraphs.
    """
    page_text = page_doc.get("text", "")
    metadata = page_doc.get("metadata", {})
    source = metadata.get("source", "unknown")
    doc_title = metadata.get("document_title", source)
    page_num = metadata.get("page", 1)

    lines = page_text.split("\n")
    chunks = []

    current_section = ""
    current_para_lines = []
    current_table_lines = []
    in_table = False

    def flush_paragraph():
        nonlocal current_para_lines
        if current_para_lines:
            para_text = "\n".join(current_para_lines).strip()
            if para_text:
                para_chunks = chunk_paragraph(para_text, current_section, doc_title)
                for pc in para_chunks:
                    chunks.append({
                        "text": pc,
                        "chunk_type": "clause",
                        "section_header": current_section or doc_title
                    })
            current_para_lines = []

    def flush_table():
        nonlocal current_table_lines, in_table
        if current_table_lines:
            tbl_chunks = chunk_table(current_table_lines, current_section, doc_title)
            for tc in tbl_chunks:
                chunks.append({
                    "text": tc,
                    "chunk_type": "table",
                    "section_header": current_section or "Regulation Table"
                })
            current_table_lines = []
            in_table = False

    for line in lines:
        stripped = line.strip()

        # Check for heading
        heading = extract_section_title(line)
        if heading and not in_table:
            flush_paragraph()
            current_section = heading
            continue

        # Check table row
        if is_table_row(stripped):
            if not in_table:
                # Switching from paragraph to table
                flush_paragraph()
                in_table = True
            current_table_lines.append(stripped)
        else:
            if in_table:
                # Switching from table to paragraph
                flush_table()
            current_para_lines.append(line)

    # Flush any remaining buffers
    flush_paragraph()
    flush_table()

    # Form final chunk structures with deterministic metadata
    final_chunks = []
    for idx, c in enumerate(chunks):
        chunk_id = f"{source}_p{page_num}_c{idx}"
        chunk_dict = {
            "id": chunk_id,
            "text": c["text"],
            "metadata": {
                "source": source,
                "document_title": doc_title,
                "page": page_num,
                "chunk_index": idx,
                "chunk_id": chunk_id,
                "chunk_type": c["chunk_type"],
                "section_header": c["section_header"],
                "char_length": len(c["text"])
            }
        }
        final_chunks.append(chunk_dict)

    return final_chunks


def chunk_documents(
    raw_documents: List[Dict[str, Any]],
    chunk_size: int = 450,
    chunk_overlap: int = 60
) -> List[Dict[str, Any]]:
    """
    Transforms raw multi-page regulatory documents into table-aware and
    hierarchy-preserving semantic chunks.

    Parameters:
    -----------
    raw_documents : List[Dict[str, Any]]
        List of structured page dictionaries from document_loader.py.

    Returns:
    --------
    List[Dict[str, Any]]
        Consolidated list of standardized chunk dictionaries ready for embedding.
    """
    print(f"[INFO] Segmenting {len(raw_documents)} regulatory pages into table-aware semantic chunks...")
    all_chunks = []

    for page_doc in raw_documents:
        page_chunks = chunk_single_page(page_doc)
        all_chunks.extend(page_chunks)

    table_chunks = sum(1 for c in all_chunks if c["metadata"]["chunk_type"] == "table")
    clause_chunks = sum(1 for c in all_chunks if c["metadata"]["chunk_type"] == "clause")

    print(f"[SUCCESS] Generated {len(all_chunks)} semantic chunks total:")
    print(f"          • Table Chunks  : {table_chunks}")
    print(f"          • Clause Chunks : {clause_chunks}")

    return all_chunks


if __name__ == "__main__":
    from src.document_loader import load_all_fssai_documents
    docs = load_all_fssai_documents()
    chunks = chunk_documents(docs)
    print(f"\nTotal Chunks: {len(chunks)}")
    if chunks:
        sample = chunks[0]
        print(f"Sample Chunk ID: {sample['id']}")
        print(f"Sample Chunk Metadata: {sample['metadata']}")
        print(f"Sample Chunk Text Preview:\n{sample['text'][:350]}")
