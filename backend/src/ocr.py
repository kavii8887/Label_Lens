"""
src/ocr.py
==============================================================================
Module: Optical Character Recognition (OCR) Engine
Project: LabelLens – AI Powered Food Label Auditor (Part 1: MVP Foundation)
Description:
    This module encapsulates all OCR operations using PaddleOCR.
    It provides functions to initialize the OCR engine, process image inputs
    (file paths, PIL images, or numpy arrays), extract text lines, and save
    the results to disk.
==============================================================================
"""

import os
os.environ["PROTOCOL_BUFFERS_PYTHON_IMPLEMENTATION"] = "python"

from pathlib import Path
from typing import Union, List, Optional
import numpy as np
from PIL import Image
import cv2
import paddleocr.paddleocr as ppocr
from paddleocr import PaddleOCR

# Global reference for default cached OCR instance
_GLOBAL_OCR_ENGINE: Optional[PaddleOCR] = None

# Base path definitions
PROJECT_ROOT = Path(__file__).resolve().parent.parent
LOCAL_MODELS_DIR = PROJECT_ROOT / "models" / "paddleocr"


def get_ocr_engine(
    use_angle_cls: bool = True,
    lang: str = "en",
    use_gpu: bool = False
) -> PaddleOCR:
    """
    Initialize and return a PaddleOCR instance.
    Uses singleton-style caching to avoid reloading deep learning models on every call.
    Checks for locally bundled model weights in models/paddleocr/ before falling back.

    Parameters:
    -----------
    use_angle_cls : bool
        Whether to enable text orientation angle classification (rotates tilted text).
    lang : str
        Language code for text recognition (default: 'en' for English).
    use_gpu : bool
        Whether to enable GPU acceleration if CUDA is available.

    Returns:
    --------
    PaddleOCR
        Configured PaddleOCR engine instance.
    """
    global _GLOBAL_OCR_ENGINE
    if _GLOBAL_OCR_ENGINE is None:
        print(f"[INFO] Initializing PaddleOCR (lang='{lang}', angle_cls={use_angle_cls}, gpu={use_gpu})...")

        # Point BASE_DIR to local project models folder if present
        kwargs = {
            "use_angle_cls": use_angle_cls,
            "lang": lang,
            "use_gpu": use_gpu,
            "show_log": False  # Keep console logs clean
        }

        # Check for local offline model weights
        if LOCAL_MODELS_DIR.exists():
            ppocr.BASE_DIR = str(LOCAL_MODELS_DIR)

            det_dir = LOCAL_MODELS_DIR / "det" / lang / "en_PP-OCRv3_det_infer"
            rec_dir = LOCAL_MODELS_DIR / "rec" / lang / "en_PP-OCRv4_rec_infer"
            cls_dir = LOCAL_MODELS_DIR / "cls" / "ch_ppocr_mobile_v2.0_cls_infer"

            if det_dir.exists():
                kwargs["det_model_dir"] = str(det_dir)
            if rec_dir.exists():
                kwargs["rec_model_dir"] = str(rec_dir)
            if cls_dir.exists():
                kwargs["cls_model_dir"] = str(cls_dir)

        _GLOBAL_OCR_ENGINE = PaddleOCR(**kwargs)
        print("[INFO] PaddleOCR models loaded successfully.")
    return _GLOBAL_OCR_ENGINE


def _convert_to_bgr_array(image_input: Union[str, Path, Image.Image, np.ndarray, bytes]) -> np.ndarray:
    """
    Helper function to convert various image input types into a BGR numpy array
    suitable for PaddleOCR processing.

    Parameters:
    -----------
    image_input : Union[str, Path, Image.Image, np.ndarray, bytes]
        Image provided as a file path, PIL Image, raw bytes, or numpy ndarray.

    Returns:
    --------
    np.ndarray
        Image as a BGR numpy array.
    """
    if isinstance(image_input, (str, Path)):
        path_str = str(image_input)
        if not os.path.exists(path_str):
            raise FileNotFoundError(f"Image file not found: {path_str}")
        image_bgr = cv2.imread(path_str)
        if image_bgr is None:
            raise ValueError(f"Failed to read image from path: {path_str}")
        return image_bgr

    elif isinstance(image_input, Image.Image):
        # Convert PIL Image to RGB array, then to BGR for OpenCV / PaddleOCR compatibility
        rgb_array = np.array(image_input.convert("RGB"))
        return cv2.cvtColor(rgb_array, cv2.COLOR_RGB2BGR)

    elif isinstance(image_input, bytes):
        # Decode raw image bytes into image array
        nparr = np.frombuffer(image_input, np.uint8)
        image_bgr = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if image_bgr is None:
            raise ValueError("Failed to decode raw bytes into a valid image.")
        return image_bgr

    elif isinstance(image_input, np.ndarray):
        # If image is grayscale (2D), convert to 3-channel BGR
        if len(image_input.shape) == 2:
            return cv2.cvtColor(image_input, cv2.COLOR_GRAY2BGR)
        return image_input

    else:
        raise TypeError(f"Unsupported image input type: {type(image_input)}")


def extract_text_from_image(
    image_input: Union[str, Path, Image.Image, np.ndarray, bytes],
    ocr_engine: Optional[PaddleOCR] = None,
    min_confidence: float = 0.3
) -> str:
    """
    Extracts all visible text from a food packaging image using PaddleOCR.

    Parameters:
    -----------
    image_input : Union[str, Path, Image.Image, np.ndarray, bytes]
        The input image to extract text from.
    ocr_engine : Optional[PaddleOCR]
        An optional pre-initialized PaddleOCR instance. If None, default instance is used.
    min_confidence : float
        Minimum detection confidence threshold (0.0 to 1.0) to filter noisy text artifacts.

    Returns:
    --------
    str
        Extracted text formatted as newline-separated strings.
        Returns empty string if no text is detected.
    """
    # 1. Initialize or retrieve the OCR engine
    engine = ocr_engine if ocr_engine is not None else get_ocr_engine()

    # 2. Standardize image input into BGR numpy array
    image_bgr = _convert_to_bgr_array(image_input)

    # 3. Perform OCR detection and recognition
    # PaddleOCR result structure: [ [ [ [box_coords], (text, confidence) ], ... ] ]
    raw_result = engine.ocr(image_bgr, cls=True)

    # 4. Handle edge cases where no text was detected or output is None
    if not raw_result or raw_result[0] is None:
        return ""

    # 5. Extract detected text lines above the confidence threshold
    detected_lines: List[str] = []
    for line in raw_result[0]:
        if line and len(line) >= 2:
            text_info = line[1]
            if isinstance(text_info, (tuple, list)) and len(text_info) >= 2:
                text, score = text_info[0], float(text_info[1])
                if score >= min_confidence and text.strip():
                    detected_lines.append(text.strip())

    # 6. Join lines into a single coherent text block
    full_text = "\n".join(detected_lines)
    return full_text


def save_extracted_text(
    text: str,
    output_path: Union[str, Path] = "outputs/result.txt"
) -> Path:
    """
    Saves extracted OCR text to a specified output file path.
    Ensures the parent directory exists before writing.

    Parameters:
    -----------
    text : str
        The extracted OCR text to write.
    output_path : Union[str, Path]
        The destination file path (default: 'outputs/result.txt').

    Returns:
    --------
    Path
        The absolute Path object of the saved file.
    """
    target_path = Path(output_path).resolve()
    # Create parent folder if it doesn't already exist
    target_path.parent.mkdir(parents=True, exist_ok=True)

    # Write text using UTF-8 encoding to preserve symbols, degrees, and accents
    with open(target_path, "w", encoding="utf-8") as f:
        f.write(text)

    return target_path


if __name__ == "__main__":
    import sys
    print("--- PaddleOCR Standalone Test Mode ---")
    if len(sys.argv) > 1:
        test_path = sys.argv[1]
        print(f"Testing OCR on: {test_path}")
        extracted = extract_text_from_image(test_path)
        print("\n--- Extracted Text ---")
        print(extracted if extracted else "[No text detected]")
        out_file = save_extracted_text(extracted)
        print(f"\n[SUCCESS] Result saved to: {out_file}")
    else:
        print("Usage: python src/ocr.py <path_to_image>")
