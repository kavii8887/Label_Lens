"""
build_database.py
==============================================================================
Script: FSSAI Vector Database Builder (High-Fidelity)
Project: LabelLens – AI Powered Food Label Auditor (Part 4: Vector Knowledge Base)
Description:
    Compiles official FSSAI statutory regulations into persistent ChromaDB:
    1. Loads all 8 official PDF documents from data/fssai/ preserving GFM tables
       and section numbering.
    2. Segments texts into table-aware clusters and context-annotated legal clauses.
    3. Computes 384-dimensional dense vectors using BAAI/bge-small-en-v1.5.
    4. Persists chunks, vectors, and metadata into ChromaDB (database/chromadb/).
==============================================================================
"""

import sys
import time
from pathlib import Path

# Add project root to path
PROJECT_ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(PROJECT_ROOT))

# Crucial compatibility fix for Protobuf >= 4.x with PaddlePaddle & PyTorch
import os
os.environ["PROTOCOL_BUFFERS_PYTHON_IMPLEMENTATION"] = "python"
import torch

from src.document_loader import load_all_fssai_documents
from src.text_splitter import chunk_documents
from src.vector_store import add_chunks_to_vector_store, get_database_stats


def build_knowledge_base():
    start_time = time.time()
    print("=" * 70)
    print("LabelLens – Building Authoritative FSSAI Knowledge Base (ChromaDB)")
    print("=" * 70)

    # 1. Load official documents
    fssai_dir = PROJECT_ROOT / "data" / "fssai"
    print(f"\n[Step 1/4] Ingesting official FSSAI documents from '{fssai_dir}'...")
    raw_docs = load_all_fssai_documents(directory=fssai_dir, use_cache=True)
    if not raw_docs:
        print("[ERROR] No FSSAI documents found to process. Terminating build.")
        sys.exit(1)

    # 2. Chunk documents
    print(f"\n[Step 2/4] Splitting documents into table-aware and clause-aware chunks...")
    chunks = chunk_documents(raw_docs)
    print(f"       -> Total semantic chunks created: {len(chunks)}")

    # 3 & 4. Embed & Store into ChromaDB
    db_dir = PROJECT_ROOT / "database" / "chromadb"
    print(f"\n[Step 3/4 & 4/4] Generating 384-d dense embeddings & persisting to ChromaDB at '{db_dir}'...")
    inserted_count = add_chunks_to_vector_store(
        chunks=chunks,
        collection_name="fssai_regulations",
        persist_directory=db_dir,
        batch_size=100,
        reset_collection=True
    )

    elapsed = round(time.time() - start_time, 2)
    print("\n" + "=" * 70)
    print("FSSAI Knowledge Base Compilation Summary")
    print("=" * 70)
    stats = get_database_stats(collection_name="fssai_regulations", persist_directory=db_dir)
    print(f"Collection Name : {stats['collection_name']}")
    print(f"Total Documents : {stats['total_documents']} PDF files")
    print(f"Total Chunks    : {stats['total_chunks']}")
    print(f"  • Table Chunks : {stats.get('table_chunks', 'N/A')}")
    print(f"  • Clause Chunks: {stats.get('clause_chunks', 'N/A')}")
    print(f"Storage Path    : {stats['storage_path']}")
    print(f"Elapsed Time    : {elapsed} seconds")
    print("\nDocument Breakdown:")
    for doc_name, count in stats.get("source_breakdown", {}).items():
        print(f"  • {doc_name:<35}: {count:>4} chunks")
    print("\n[SUCCESS] Authoritative FSSAI Knowledge Base is fully compiled and ready!")


if __name__ == "__main__":
    build_knowledge_base()
