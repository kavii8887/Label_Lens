"""
src/retriever.py
==============================================================================
Module: RAG Retrieval Engine for FSSAI Regulatory Standards
Project: LabelLens – AI Powered Food Label Auditor (Part 5: RAG Retrieval Engine)
Description:
    Core retrieval component of the LabelLens RAG system.
    Connects to the persistent ChromaDB vector store and BAAI/bge-small-en-v1.5
    dense embeddings to execute sub-millisecond semantic retrieval across
    all official FSSAI statutory standards (tables, paragraphs, legal clauses).
    
    Features:
    - Single-query and batch semantic retrieval
    - Cosine similarity calculation: similarity = 1.0 - cosine_distance
    - Configurable Top-K and minimum similarity threshold filtering
    - Metadata filtering by source PDF and chunk type ('table' vs 'clause')
    - Latency benchmarking and search statistics tracking
    - Label-to-Regulation orchestration via query_builder.py
==============================================================================
"""

import os
import sys
import time
from pathlib import Path
from typing import List, Dict, Any, Optional, Union

# Set environment variable for protobuf compatibility
os.environ["PROTOCOL_BUFFERS_PYTHON_IMPLEMENTATION"] = "python"
import torch

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

import chromadb
from chromadb.config import Settings
from sentence_transformers import SentenceTransformer

from src.embedding import get_embedding_model, generate_embeddings
from src.query_builder import build_queries_from_json, QueryBuilder

DEFAULT_DB_DIR = PROJECT_ROOT / "database" / "chromadb"
DEFAULT_COLLECTION = "fssai_regulations"


class FSSAIRetriever:
    """
    RAG Retrieval Engine providing high-precision semantic search across
    official FSSAI regulations stored in ChromaDB.
    """

    def __init__(
        self,
        persist_directory: Union[str, Path] = DEFAULT_DB_DIR,
        collection_name: str = DEFAULT_COLLECTION,
        model_name: str = "BAAI/bge-small-en-v1.5"
    ):
        """
        Initializes the retriever, establishing connections to ChromaDB and
        pre-loading the dense SentenceTransformer model.

        Parameters:
        -----------
        persist_directory : Union[str, Path]
            Path to persistent ChromaDB storage directory.
        collection_name : str
            Name of target vector collection.
        model_name : str
            SentenceTransformer model identifier.
        """
        self.persist_directory = Path(persist_directory).resolve()
        self.collection_name = collection_name
        self.model_name = model_name

        # Initialize ChromaDB Persistent Client
        self.client = chromadb.PersistentClient(
            path=str(self.persist_directory),
            settings=Settings(anonymized_telemetry=False)
        )
        self.collection = self.client.get_or_create_collection(
            name=self.collection_name,
            metadata={"hnsw:space": "cosine"}
        )

        # Pre-load embedding model singleton
        self.embedding_model = get_embedding_model(model_name=self.model_name)
        self.total_chunks = self.collection.count()

    def retrieve(
        self,
        query: str,
        top_k: int = 5,
        similarity_threshold: float = 0.0,
        filter_source: Optional[str] = None,
        filter_chunk_type: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Executes dense semantic vector similarity search for a single query string.

        Parameters:
        -----------
        query : str
            Search query string (natural language or regulatory clause).
        top_k : int
            Maximum number of top results to return (default: 5).
        similarity_threshold : float
            Minimum cosine similarity score (between 0.0 and 1.0) required to include result.
        filter_source : Optional[str]
            Optional PDF filename filter (e.g. 'labelling_display.pdf').
        filter_chunk_type : Optional[str]
            Optional content type filter ('table' or 'clause').

        Returns:
        --------
        Dict[str, Any]
            Structured response containing query, search statistics, and ranked results.
        """
        start_time = time.perf_counter()
        query_str = query.strip()

        if not query_str or self.total_chunks == 0:
            return {
                "query": query_str,
                "search_stats": {
                    "search_time_ms": 0.0,
                    "total_chunks_in_db": self.total_chunks,
                    "returned_chunks": 0,
                    "avg_similarity": 0.0
                },
                "results": []
            }

        # 1. Compute unit-normalized dense query vector (384-d)
        query_vector = generate_embeddings(query_str, model=self.embedding_model, normalize=True)

        # 2. Build metadata filter condition if provided
        where_filter = None
        filter_conditions = []
        if filter_source and filter_source != "All Documents":
            filter_conditions.append({"source": filter_source})
        if filter_chunk_type and filter_chunk_type != "All Chunks":
            filter_conditions.append({"chunk_type": filter_chunk_type})

        if len(filter_conditions) == 1:
            where_filter = filter_conditions[0]
        elif len(filter_conditions) > 1:
            where_filter = {"$and": filter_conditions}

        # 3. Query ChromaDB vector index
        query_kwargs = {
            "query_embeddings": query_vector,
            "n_results": min(top_k * 2 if similarity_threshold > 0 else top_k, self.total_chunks),
            "include": ["documents", "metadatas", "distances"]
        }
        if where_filter:
            query_kwargs["where"] = where_filter

        raw_results = self.collection.query(**query_kwargs)

        docs = raw_results.get("documents", [[]])[0]
        metadatas = raw_results.get("metadatas", [[]])[0]
        distances = raw_results.get("distances", [[]])[0]

        # 4. Process and format results
        formatted_results: List[Dict[str, Any]] = []
        similarity_scores: List[float] = []

        for doc_text, meta, dist in zip(docs, metadatas, distances):
            # Cosine distance to similarity: similarity = 1.0 - distance
            similarity = max(0.0, min(1.0, 1.0 - float(dist)))
            similarity_rounded = round(similarity, 4)

            # Apply similarity threshold cutoff
            if similarity_rounded < similarity_threshold:
                continue

            formatted_results.append({
                "text": doc_text,
                "score": similarity_rounded,
                "source": meta.get("source", "Unknown"),
                "document_title": meta.get("document_title", meta.get("source", "Unknown")),
                "page": meta.get("page", 1),
                "chunk_id": meta.get("chunk_id", "N/A"),
                "chunk_type": meta.get("chunk_type", "clause"),
                "section_header": meta.get("section_header", "General Statutory Clause"),
                "char_length": meta.get("char_length", len(doc_text))
            })
            similarity_scores.append(similarity_rounded)

            if len(formatted_results) >= top_k:
                break

        elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)
        avg_score = round(sum(similarity_scores) / len(similarity_scores), 4) if similarity_scores else 0.0

        return {
            "query": query_str,
            "search_stats": {
                "search_time_ms": elapsed_ms,
                "total_chunks_in_db": self.total_chunks,
                "returned_chunks": len(formatted_results),
                "avg_similarity": avg_score
            },
            "results": formatted_results
        }

    def retrieve_batch(
        self,
        queries: List[Union[str, Dict[str, Any]]],
        top_k: int = 3,
        similarity_threshold: float = 0.0
    ) -> List[Dict[str, Any]]:
        """
        Executes semantic retrieval for a batch of query strings or query objects.

        Parameters:
        -----------
        queries : List[Union[str, Dict[str, Any]]]
            List of queries (strings or dictionaries from query_builder.py).
        top_k : int
            Top results per query.
        similarity_threshold : float
            Minimum similarity threshold.

        Returns:
        --------
        List[Dict[str, Any]]
            List of structured retrieval responses.
        """
        batch_responses = []
        for item in queries:
            if isinstance(item, dict):
                q_text = item.get("query", "")
                cat = item.get("category", "general")
                subcat = item.get("subcategory", "")
                entity = item.get("entity_name", "")
                val = item.get("entity_value", "")
                src_hint = item.get("suggested_source")
            else:
                q_text = str(item)
                cat, subcat, entity, val, src_hint = "general", "", q_text, q_text, None

            res = self.retrieve(
                query=q_text,
                top_k=top_k,
                similarity_threshold=similarity_threshold,
                filter_source=src_hint
            )
            # If filtered search yielded 0 results, retry without filter to prevent false negatives
            if not res["results"] and src_hint:
                res = self.retrieve(
                    query=q_text,
                    top_k=top_k,
                    similarity_threshold=similarity_threshold,
                    filter_source=None
                )

            res["category"] = cat
            res["subcategory"] = subcat
            res["entity_name"] = entity
            res["entity_value"] = val
            batch_responses.append(res)

        return batch_responses

    def retrieve_for_label(
        self,
        label_data: Union[Dict[str, Any], str, Path],
        top_k: int = 3,
        similarity_threshold: float = 0.0,
        include_mandatory: bool = True
    ) -> Dict[str, Any]:
        """
        High-level orchestrator: converts food label data into targeted queries,
        executes retrieval across ChromaDB, and returns categorized regulations.

        Parameters:
        -----------
        label_data : Union[Dict[str, Any], str, Path]
            Parsed OCR JSON dictionary or path to JSON file.
        top_k : int
            Results per entity query.
        similarity_threshold : float
            Minimum similarity score threshold.
        include_mandatory : bool
            Whether to retrieve mandatory statutory label rules.

        Returns:
        --------
        Dict[str, Any]
            Complete retrieval report with metadata, stats, and categorized regulations.
        """
        total_start = time.perf_counter()

        # Build queries
        queries = build_queries_from_json(label_data, include_mandatory=include_mandatory)

        # Execute batch retrieval
        retrieved_items = self.retrieve_batch(
            queries=queries,
            top_k=top_k,
            similarity_threshold=similarity_threshold
        )

        total_elapsed_ms = round((time.perf_counter() - total_start) * 1000, 2)

        # Categorize results
        categorized_results = {
            "claims": [],
            "additives": [],
            "ingredients": [],
            "nutrition": [],
            "mandatory_labels": []
        }

        all_scores = []
        total_clauses = 0

        for item in retrieved_items:
            cat = item.get("category", "mandatory_labels")
            if cat not in categorized_results:
                categorized_results[cat] = []
            categorized_results[cat].append(item)

            for r in item["results"]:
                all_scores.append(r["score"])
                total_clauses += 1

        overall_avg_sim = round(sum(all_scores) / len(all_scores), 4) if all_scores else 0.0

        return {
            "retrieval_summary": {
                "total_queries_executed": len(queries),
                "total_regulatory_clauses_retrieved": total_clauses,
                "total_retrieval_time_ms": total_elapsed_ms,
                "overall_average_similarity": overall_avg_sim,
                "knowledge_base_total_chunks": self.total_chunks,
                "database_path": str(self.persist_directory),
                "embedding_model": self.model_name
            },
            "categorized_retrievals": categorized_results,
            "all_retrievals": retrieved_items
        }


# Module-level singleton instance for zero-latency reuse
_DEFAULT_RETRIEVER: Optional[FSSAIRetriever] = None


def get_retriever(
    persist_directory: Union[str, Path] = DEFAULT_DB_DIR,
    collection_name: str = DEFAULT_COLLECTION
) -> FSSAIRetriever:
    """Returns a singleton instance of FSSAIRetriever."""
    global _DEFAULT_RETRIEVER
    if _DEFAULT_RETRIEVER is None:
        _DEFAULT_RETRIEVER = FSSAIRetriever(
            persist_directory=persist_directory,
            collection_name=collection_name
        )
    return _DEFAULT_RETRIEVER


def retrieve_regulations(
    query: str,
    top_k: int = 5,
    similarity_threshold: float = 0.0,
    filter_source: Optional[str] = None,
    filter_chunk_type: Optional[str] = None
) -> Dict[str, Any]:
    """Convenience function for single-query regulatory retrieval."""
    retriever = get_retriever()
    return retriever.retrieve(
        query=query,
        top_k=top_k,
        similarity_threshold=similarity_threshold,
        filter_source=filter_source,
        filter_chunk_type=filter_chunk_type
    )


def retrieve_regulations_for_label(
    label_data: Union[Dict[str, Any], str, Path],
    top_k: int = 3,
    similarity_threshold: float = 0.0
) -> Dict[str, Any]:
    """Convenience function for end-to-end food label RAG retrieval."""
    retriever = get_retriever()
    return retriever.retrieve_for_label(
        label_data=label_data,
        top_k=top_k,
        similarity_threshold=similarity_threshold
    )


if __name__ == "__main__":
    print("--- Testing FSSAI Retriever ---")
    retriever = get_retriever()
    sample_query = "What is the maximum permitted residual limit of Polydimethylsiloxane INS 900a in fruit juices?"
    res = retriever.retrieve(sample_query, top_k=3)
    print(f"\nQuery: {res['query']}")
    print(f"Stats: {res['search_stats']}")
    for i, r in enumerate(res["results"], 1):
        print(f"\nResult #{i}: [Score: {r['score']}] Source: {r['source']} (Page {r['page']}) Type: {r['chunk_type']}")
        print(f"Header: {r['section_header']}")
        print(f"Text Snippet:\n{r['text'][:250]}...")

