# LabelLens – Part 1: MVP Foundation Guide

## 1. Overview
LabelLens is an AI-powered system designed to audit packaged food labels. Part 1 sets up the **Minimum Viable Product (MVP)** foundation:

```
[ Food Package Image ]
         │
         ▼
[ Streamlit Web UI ] ── Upload Image
         │
         ▼
[ PaddleOCR Engine (DBNet + SVTR) ]
         │
         ▼
[ Extracted Text ] ── Displayed in Streamlit UI
         │
         ▼
[ File Storage ] ── outputs/result.txt
```

---

## 2. Scope & Boundaries (Part 1 vs Future Parts)

| Component | Part 1 (MVP) | Future Parts (2 to 5) |
|---|---|---|
| **Input** | Clean food package image upload | Multi-image, barcode scanning |
| **Preprocessing** | Basic format conversion (PIL to OpenCV BGR) | OpenCV binarization, adaptive thresholding, deskewing |
| **Text Extraction** | PaddleOCR text detection + recognition | Optimized OCR pipeline with region-of-interest cropping |
| **Parsing** | Raw text lines | RegEx & NLP ingredient list / nutrition table parsing |
| **Intelligence** | None (Raw OCR only) | FSSAI Compliance verification, RAG, LLM audit |
| **Output** | Streamlit UI + `outputs/result.txt` | PDF reports, WhatsApp alerts, interactive audit dashboards |

---

## 3. Directory Structure

```
LabelLens/
│
├── app.py                   # Streamlit web interface entry point
├── requirements.txt         # Project dependencies
├── README.md                # Comprehensive documentation & setup guide
├── create_sample_images.py  # Utility script generating 10 test food labels
│
├── src/                     # Core application source code
│   ├── __init__.py          # Package initializer
│   └── ocr.py               # PaddleOCR engine wrapper & file export
│
├── images/                  # Test images (Biscuits, Chips, Milk, Noodles, etc.)
├── outputs/                 # Stores generated OCR outputs (result.txt)
├── docs/                    # Technical documentation and guides
├── models/                  # Placeholder for local model weights
└── data/                    # Placeholder for reference datasets & standards
```

---

## 4. Key Components

### 4.1 `src/ocr.py`
- **`get_ocr_engine(use_angle_cls=True, lang='en')`**: Initializes PaddleOCR with angle classification enabled so tilted packaging text is correctly straightened before recognition.
- **`_convert_to_bgr_array(image_input)`**: Normalizes various input formats (file path, PIL Image, raw bytes, numpy array) into a standard BGR numpy array required by OpenCV and PaddleOCR.
- **`extract_text_from_image(image_input, ...)`**: Invokes the PaddleOCR detection & recognition pipelines, filters low-confidence detections, and joins the detected strings with newlines.
- **`save_extracted_text(text, output_path)`**: Automatically writes the extracted text using UTF-8 encoding to `outputs/result.txt`.

### 4.2 `app.py`
- Built using **Streamlit**.
- Uses `@st.cache_resource` on `load_cached_ocr_engine()` so the deep learning weights are only loaded into memory once, ensuring instantaneous subsequent OCR executions.
- Two-column layout:
  - **Left column**: Image preview with dimensions and file format.
  - **Right column**: Trigger button, spinner, text area with extracted text, and one-click download button.

