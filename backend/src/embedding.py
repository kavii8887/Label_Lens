"""
src/embedding.py
==============================================================================
Module: Dense Semantic Embedding Generator
Project: LabelLens – AI Powered Food Label Auditor (Part 4: Vector Knowledge Base)
Description:
    Generates dense vector embeddings using SentenceTransformers with the
    BAAI/bge-small-en-v1.5 model. Standardizes text representations for
    cosine similarity search in ChromaDB.
==============================================================================
"""

import os
from pathlib import Path
from typing import List, Union, Optional
import numpy as np
from sentence_transformers import SentenceTransformer

# Embedding Model Identifier
MODEL_NAME = "BAAI/bge-small-en-v1.5"

# Local models cache directory
PROJECT_ROOT = Path(__file__).resolve().parent.parent
LOCAL_EMBEDDINGS_DIR = PROJECT_ROOT / "models" / "embeddings"
LOCAL_EMBEDDINGS_DIR.mkdir(parents=True, exist_ok=True)

# Set environment variable so sentence-transformers caches model inside the project
os.environ["SENTENCE_TRANSFORMERS_HOME"] = str(LOCAL_EMBEDDINGS_DIR)

# Global singleton model reference
_GLOBAL_EMBEDDING_MODEL: Optional[SentenceTransformer] = None


def get_embedding_model(model_name: str = MODEL_NAME) -> SentenceTransformer:
    """
    Initializes and returns the SentenceTransformer embedding model.
    Caches the instance in memory to avoid repeated weight loading.
    Prefers local files if already cached to avoid unnecessary network latency.

    Parameters:
    -----------
    model_name : str
        HuggingFace model ID (default: 'BAAI/bge-small-en-v1.5').

    Returns:
    --------
    SentenceTransformer
        Loaded embedding model instance.
    """
    global _GLOBAL_EMBEDDING_MODEL
    if _GLOBAL_EMBEDDING_MODEL is None:
        print(f"[INFO] Loading SentenceTransformer model '{model_name}'...")
        # Check if local snapshot exists
        model_kwargs = {"cache_folder": str(LOCAL_EMBEDDINGS_DIR)}
        # If cache directory already contains downloaded files, force offline loading
        if any(LOCAL_EMBEDDINGS_DIR.iterdir()):
            os.environ["HF_HUB_OFFLINE"] = "1"
            model_kwargs["local_files_only"] = True

        try:
            _GLOBAL_EMBEDDING_MODEL = SentenceTransformer(model_name, **model_kwargs)
        except Exception as e:
            # Fallback if local_files_only fails
            os.environ.pop("HF_HUB_OFFLINE", None)
            _GLOBAL_EMBEDDING_MODEL = SentenceTransformer(model_name, cache_folder=str(LOCAL_EMBEDDINGS_DIR))

        dim = _GLOBAL_EMBEDDING_MODEL.get_sentence_embedding_dimension()
        print(f"[INFO] Embedding model loaded successfully. Dimension: {dim}")
    return _GLOBAL_EMBEDDING_MODEL


def generate_embeddings(
    texts: Union[str, List[str]],
    model: Optional[SentenceTransformer] = None,
    batch_size: int = 32,
    normalize: bool = True
) -> List[List[float]]:
    """
    Generates normalized dense vector embeddings for input text strings.

    Parameters:
    -----------
    texts : Union[str, List[str]]
        A single text string or list of text strings to embed.
    model : Optional[SentenceTransformer]
        Optional pre-loaded SentenceTransformer instance.
    batch_size : int
        Batch size for inference.
    normalize : bool
        Whether to normalize vectors to unit length for cosine similarity.

    Returns:
    --------
    List[List[float]]
        List of float vectors (each vector has 384 dimensions for bge-small-en-v1.5).
    """
    embedder = model if model is not None else get_embedding_model()

    if isinstance(texts, str):
        texts = [texts]

    # Clean empty inputs
    cleaned_texts = [t if t and t.strip() else "empty text" for t in texts]

    # Generate embeddings
    embeddings = embedder.encode(
        cleaned_texts,
        batch_size=batch_size,
        show_progress_bar=False,
        normalize_embeddings=normalize
    )

    # Convert numpy ndarray to Python float list for ChromaDB compatibility
    if isinstance(embeddings, np.ndarray):
        return embeddings.tolist()
    return embeddings


if __name__ == "__main__":
    print("--- Embedding Generator Test ---")
    model = get_embedding_model()
    sample_text = "FSSAI mandates that trans fat content shall not exceed 2% by weight of total oils and fats."
    vec = generate_embeddings(sample_text, model=model)
    print(f"Generated vector length: {len(vec[0])} dimensions.")
    print(f"First 5 dimensions of vector: {vec[0][:5]}")
