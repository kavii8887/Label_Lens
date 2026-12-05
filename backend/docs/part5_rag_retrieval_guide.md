# LabelLens – Part 5: RAG Retrieval Engine & FSSAI Regulation Search Guide

## 1. Overview & Objective

In Parts 1–3, LabelLens established the image preprocessing, optical character recognition (OCR), and entity parsing pipeline to transform packaged food photos into structured JSON. In Part 4, we indexed 702 pages of official Food Safety and Standards Authority of India (FSSAI) regulatory gazettes into 2,241 table-aware and clause-aware chunks stored in **ChromaDB**.

**Part 5 Objective**:
Build the **Retrieval-Augmented Generation (RAG) retrieval layer** that accepts extracted food label data, converts entities into domain-optimized search queries, and retrieves the most relevant statutory regulations, permitted additive limits, and statutory tables from ChromaDB with sub-second latency.

$$\text{Extracted Label JSON} \xrightarrow{\text{src/query\_builder.py}} \text{Optimized Queries} \xrightarrow{\text{src/retriever.py}} \text{Dense Embeddings} \xrightarrow{\text{ChromaDB}} \text{Ranked Regulatory Clauses}$$

> [!IMPORTANT]
> **Strict Scope Adherence (Part 5)**:
> In accordance with Part 5 specifications, no Large Language Model (LLM) reasoning (no GPT, Ollama, Qwen, or Llama), automated compliance verification, health scoring, or PDF generation is implemented in this phase. Part 5 focuses strictly on high-precision **semantic retrieval and grounding**.

---

## 2. System Architecture & Workflows

### 2.1 Architecture Diagram

```mermaid
flowchart TD
    subgraph Part3["Part 3: Extracted Label Data"]
        JSON["Structured Label JSON (outputs/result.json)<br>• Product Name, Net Qty, Dietary Type<br>• Nutrition Facts Table (Sugars, Fat, Trans Fat)<br>• INS Codes (e.g. INS 223, INS 322)<br>• Front-of-Pack Claims, Dates, FSSAI Lic"]
    end

    subgraph Part5Engine["Part 5: RAG Retrieval Engine"]
        QB["Query Builder (src/query_builder.py)<br>• Category-aware query generation<br>• INS chemical enrichment<br>• Statutory context injection"]
        RTR["Retriever Engine (src/retriever.py)<br>• Singleton ChromaDB client<br>• BAAI/bge-small-en-v1.5 model<br>• Cosine distance to similarity<br>• Metadata routing & filtering"]
    end

    subgraph Part4Store["Part 4: Regulatory Vector Store"]
        CDB["ChromaDB Collection (fssai_regulations)<br>• 2,241 statutory chunks<br>• 1,463 GFM Table Chunks<br>• 778 Legal Clause Chunks<br>• 8 Official FSSAI Gazettes (702 pages)"]
    end

    subgraph Outputs["Part 5 Outputs & UI"]
        CLI1["search.py (Interactive Query CLI)"]
        CLI2["search_from_json.py (End-to-End CLI)"]
        OUT_JSON["outputs/retrieval_results.json"]
        OUT_MD["outputs/retrieval_summary.md"]
        UI["Streamlit App (Tabs 1, 3 & 4)"]
    end

    JSON --> QB
    QB --> RTR
    RTR <--> CDB
    RTR --> CLI1
    RTR --> CLI2
    CLI2 --> OUT_JSON
    CLI2 --> OUT_MD
    RTR --> UI
```

---

### 2.2 Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as Streamlit / CLI
    participant QB as src/query_builder.py
    participant RTR as src/retriever.py
    participant EMB as src/embedding.py (bge-small)
    participant CDB as ChromaDB (2,241 Chunks)

    User->>UI: Selects food packaging image / runs audit
    UI->>QB: Passes extracted label JSON dictionary
    QB->>QB: Analyzes claims, additives, nutrition & mandatory labels
    QB->>QB: Enriches INS codes (e.g. INS 322 -> Lecithin emulsifier)
    QB-->>RTR: Returns list of 10-18 domain-optimized queries
    
    loop For each entity query
        RTR->>EMB: Generates 384-dimensional dense vector
        EMB-->>RTR: Returns unit-normalized query vector
        RTR->>CDB: collection.query(query_embeddings, n_results=top_k)
        CDB-->>RTR: Returns matching documents, distances & metadata
        RTR->>RTR: Computes similarity = 1.0 - distance
        RTR->>RTR: Filters by threshold and source hint if needed
    end

    RTR-->>UI: Returns categorized retrieval report + search stats
    UI-->>User: Displays relevant FSSAI clauses, tables & similarity scores
```

---

## 3. Core Concepts & Theoretical Foundations

### 3.1 How Semantic Vector Search Works
Unlike traditional lexical search engines that look for exact character overlaps, semantic search operates in an $N$-dimensional continuous vector space:
1. **Embedding Projection**: A pre-trained transformer model (`BAAI/bge-small-en-v1.5`) maps sentences and paragraphs into 384-dimensional dense float vectors ($\mathbb{R}^{384}$).
2. **Semantic Proximity**: Semantically related concepts cluster closely together in this space. For example, the vector for `"permitted additives in biscuits"` is geometrically close to `"Sodium metabisulphite dough conditioner in bakery wares"`, even if the exact keywords differ.
3. **Nearest Neighbor Search**: ChromaDB utilizes an HNSW (Hierarchical Navigable Small World) graph to perform approximate nearest-neighbor search across all 2,241 chunks in under 30 milliseconds.

---

### 3.2 Keyword Search (BM25/Lexical) vs. Vector Search (Dense Semantic)

| Feature | Lexical Search (BM25 / Keyword) | Dense Vector Search (LabelLens Part 5) |
| :--- | :--- | :--- |
| **Matching Mechanism** | Exact word token match, TF-IDF frequency. | High-dimensional geometric dot-product similarity. |
| **Synonym Handling** | Fails unless hardcoded in a synonym dictionary. | Natively understands synonyms (`Preservatives` $\approx$ `Class II chemical additives`). |
| **Vocabulary Mismatch** | Major bottleneck (e.g. `INS 322` does not match statutory text written as `Lecithins`). | Solved via domain query expansion and semantic embedding. |
| **Multi-Word Context** | Ignores word order and grammar nuances. | Captures semantic relationships (e.g. difference between `Fat free` and `High fat`). |
| **Table Understanding** | Treats table rows as disconnected tokens. | Matches across table column headers, units, and chemical entries simultaneously. |

---

### 3.3 Mathematical Formulation of Cosine Similarity

For a query embedding vector $\mathbf{q} \in \mathbb{R}^{384}$ and a regulatory chunk embedding $\mathbf{d} \in \mathbb{R}^{384}$:

$$\text{Cosine Similarity}(\mathbf{q}, \mathbf{d}) = \frac{\mathbf{q} \cdot \mathbf{d}}{\|\mathbf{q}\|_2 \|\mathbf{d}\|_2} = \frac{\sum_{i=1}^{384} q_i d_i}{\sqrt{\sum_{i=1}^{384} q_i^2} \sqrt{\sum_{i=1}^{384} d_i^2}}$$

In `src/embedding.py`, all generated vectors are L2-normalized upon creation:

$$\|\mathbf{q}\|_2 = 1.0, \quad \|\mathbf{d}\|_2 = 1.0$$

Therefore, the denominator equals $1.0$, reducing the computation to a dot product:

$$\text{Cosine Similarity}(\mathbf{q}, \mathbf{d}) = \mathbf{q} \cdot \mathbf{d} = \sum_{i=1}^{384} q_i d_i$$

ChromaDB reports Cosine Distance $D_{\text{cosine}} \in [0, 2]$:

$$D_{\text{cosine}} = 1.0 - \text{Cosine Similarity}$$

`src/retriever.py` computes the similarity score:

$$\text{Similarity Score} = \max\left(0.0, \min\left(1.0, 1.0 - D_{\text{cosine}}\right)\right)$$

$$\text{Similarity Percentage} = \text{Similarity Score} \times 100\%$$

---

### 3.4 Why Dense Embeddings Improve Retrieval Over String Matching
1. **Cross-Lingual & Regulatory Phrasing**: Food packages use consumer marketing terminology (e.g. `"No Added Preservatives"`), whereas FSSAI gazettes use formal legal terminology (`"Save as otherwise provided, claims regarding the non-addition of additives..."`). Dense embeddings bridge this phrasing gap.
2. **Additive Code Translation**: Food packaging often prints `"INS 223"` or `"322"`. Official FSSAI gazette tables list `"Sodium metabisulphite"` and `"Lecithins"`. `src/query_builder.py` expands the additive token, allowing the embedding model to retrieve both the statutory limits table and the permitted list.
3. **Structured Table Context**: When combined with Part 4 table-aware chunking (where column headers are replicated across sub-chunks), the vector retriever matches nutrient names, units, and statutory limits with high semantic confidence.

---

## 4. Module Responsibilities & Specifications

### 4.1 Query Builder (`src/query_builder.py`)
- **Input**: Raw dictionary or JSON file from Part 3.
- **Enrichment Engine**:
  - `INS_KNOWLEDGE_MAP`: Dictionary mapping 50+ common INS additive numbers to chemical names and technological roles (e.g. `INS 319` $\rightarrow$ `TBHQ Tertiary Butylhydroquinone antioxidant in edible oils`).
  - `_build_claim_query()`: Contextualizes front-of-pack claims (`"No Added Sugar"`, `"High Protein"`, `"Low Fat"`, `"Zero Trans Fat"`).
  - `_build_nutrition_query()`: Maps key nutrients (Energy, Protein, Carbs, Total Sugars, Added Sugars, Saturated Fat, Trans Fat, Sodium) to statutory labelling rules.
  - `_build_statutory_queries()`: Generates statutory queries for FSSAI 14-digit license display, Veg/Non-Veg logo color codes, and Date formats.

### 4.2 Retriever Engine (`src/retriever.py`)
- **Class `FSSAIRetriever`**:
  - Singleton pattern connecting to `database/chromadb/` and `BAAI/bge-small-en-v1.5`.
  - Method `retrieve(query, top_k=5, similarity_threshold=0.0, filter_source=None, filter_chunk_type=None)`: Returns ranked statutory clauses with execution time in milliseconds.
  - Method `retrieve_batch(queries, top_k=3)`: Batch executes queries for all entities.
  - Method `retrieve_for_label(label_data, top_k=3)`: End-to-end food label RAG pipeline returning categorized regulations.

### 4.3 Interactive Search Tool (`search.py`)
- Command-line tool supporting interactive search or direct CLI flag search (`-q`, `-k`, `-t`, `-s`, `-c`).
- Encoded safely for Windows terminal output (`sys.stdout.reconfigure(encoding='utf-8')`).

### 4.4 Automated Label Search Tool (`search_from_json.py`)
- CLI command: `python search_from_json.py outputs/result.json`
- Generates:
  1. Terminal summary table of matched regulations per entity.
  2. `outputs/retrieval_results.json`: Complete machine-readable structured RAG report.
  3. `outputs/retrieval_summary.md`: Clean Markdown executive summary.

---

## 5. End-to-End Verification on Real Food Label (Parle-G)

Running `python search_from_json.py outputs/result.json --top_k 2` on the benchmark Parle-G label:

```text
===========================================================================
LabelLens – Automated RAG Retrieval for Food Label
===========================================================================
Loading Extracted Label JSON: 'result.json'...
Product Identified: PARLE - G GLUCOSE BISCUITS
Knowledge Base Active: 2241 chunks loaded across 8 FSSAI gazettes.
Generating optimized domain queries and retrieving matching regulations...

===========================================================================
RAG Retrieval Performance Statistics
===========================================================================
Total Queries Executed  : 17
Regulatory Clauses Found: 34
Total Retrieval Time    : 459.0 ms (27.00 ms/query)
Overall Avg Similarity  : 80.0%

[ADDITIVES] (2 entities audited):
  * INS 223                        -> Top Match: appendix_a.pdf (Page 213) [79.5%]
  * INS 322                        -> Top Match: appendix_a.pdf (Page 115) [83.0%]

[INGREDIENTS] (2 entities audited):
  * Wheat Flour (66%)              -> Top Match: appendix_a.pdf (Page 190) [83.7%]
  * Sugar (24%)                    -> Top Match: appendix_a.pdf (Page 359) [82.8%]

[NUTRITION] (9 entities audited):
  * energy                         -> Top Match: labelling_display.pdf (Page 12) [77.5%]
  * protein                        -> Top Match: labelling_display.pdf (Page 13) [85.0%]
  * carbohydrates                  -> Top Match: labelling_display.pdf (Page 11) [78.4%]
  * total_sugars                   -> Top Match: labelling_display.pdf (Page 9)  [78.3%]
  * added_sugars                   -> Top Match: labelling_display.pdf (Page 21) [80.9%]
  * total_fat                      -> Top Match: labelling_display.pdf (Page 10) [84.6%]
  * saturated_fat                  -> Top Match: labelling_display.pdf (Page 10) [84.6%]
  * trans_fat                      -> Top Match: labelling_display.pdf (Page 10) [80.0%]
  * sodium                         -> Top Match: labelling_display.pdf (Page 18) [76.8%]

[MANDATORY_LABELS] (4 entities audited):
  * FSSAI License & Logo           -> Top Match: labelling_display.pdf (Page 16) [79.2%]
  * Veg / Non-Veg Logo             -> Top Match: labelling_display.pdf (Page 14) [84.0%]
  * Date of Manufacture & Expiry   -> Top Match: labelling_display.pdf (Page 16) [85.3%]
  * Net Quantity                   -> Top Match: labelling_display.pdf (Page 14) [72.3%]

[SAVED] Structured retrieval JSON saved to: 'outputs/retrieval_results.json'
[SAVED] Executive retrieval summary saved to: 'outputs/retrieval_summary.md'
[SUCCESS] Part 5 RAG Retrieval completed successfully!
```

---

## 6. How to Run and Test Part 5

### 1. Test Standalone Regulatory Search (CLI)
```powershell
cd "d:\projects\FY project\LabelLens"
.\venv\Scripts\python.exe search.py --query "What is the maximum limit of TBHQ in refined vegetable oils?" --top_k 3
```

### 2. Run Automated RAG Retrieval for an Extracted Food Label (CLI)
```powershell
.\venv\Scripts\python.exe search_from_json.py outputs/result.json --top_k 2
```

### 3. Launch Streamlit Web UI
```powershell
streamlit run app.py
```
Open `http://localhost:8501`:
1. **Tab 1: 🚀 End-to-End Extraction & RAG Retrieval**:
   - Upload any packaging image or select from 32 benchmark samples.
   - Click **"🚀 Run Full Extraction Pipeline"** (Preprocess $\rightarrow$ OCR $\rightarrow$ JSON).
   - Scroll down to Section 5: **"📚 5. Automated RAG Regulatory Retrieval"**.
   - Click **"🚀 Retrieve FSSAI Regulations for this Label"**.
   - View categorized statutory tabs (Additives, Claims, Nutrition, Mandatory Disclosures).
   - Download `retrieval_results.json` and `retrieval_summary.md`.
2. **Tab 3: 📚 FSSAI Knowledge Base & Semantic Search**:
   - Use the interactive query engine with document and table filters.
3. **Tab 4: 📊 System Benchmark Logs**:
   - View and download executive RAG retrieval logs.

---

## 7. Common Errors & Troubleshooting

| Issue / Error | Root Cause | Solution Implemented |
| :--- | :--- | :--- |
| `UnicodeEncodeError: 'charmap' codec...` | Windows terminal default CP1252 encoding failing on emojis in CLI scripts. | Added `sys.stdout.reconfigure(encoding='utf-8', errors='replace')` in `search.py` and `search_from_json.py`. |
| `WinError 127 in shm.dll` | Windows OpenMP DLL collision if PaddlePaddle loads before PyTorch. | Ensured `import torch` executes prior to PaddleOCR across `app.py`, `retriever.py`, and test scripts. |
| Missing table column context | Splitting large tables breaks rows away from column headers. | Table-aware chunking in `src/text_splitter.py` replicates table titles and column headers across all sub-chunks. |
| Zero results on filtered search | Querying a specific document where the clause actually belongs to another gazette. | Fallback mechanism in `retrieve_batch()` automatically falls back to an unfiltered search if a filtered search yields 0 matches. |

---

## 8. Future Roadmap: Foundation for Part 6

With Part 5 complete, the RAG retrieval pipeline is fully operational without any LLM dependency. 

In **Part 6 (LLM Compliance Auditing & Reasoning Engine)**, these retrieved regulations will be passed as authoritative context to an LLM:
$$\text{Extracted Food Label} + \text{Retrieved FSSAI Regulations} \xrightarrow{\text{LLM Reasoning (Part 6)}} \text{Compliance Verdict \& Actionable Audit Report}$$

