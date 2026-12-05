"""
src/preprocessing.py
==============================================================================
Module: Image Preprocessing Pipeline for Food Label OCR
Project: LabelLens – AI Powered Food Label Auditor (Part 2: Image Preprocessing)
Description:
    This module provides discrete, modular preprocessing functions designed
    to transform degraded, noisy, low-contrast, or tilted food packaging images
    into high-contrast, clean, OCR-ready representations.
==============================================================================
"""

import os
from pathlib import Path
from typing import Union, Tuple, Optional, Dict, List
import numpy as np
import cv2
from PIL import Image


# ==============================================================================
# 1. Image Format Standardization Helper
# ==============================================================================
def load_image(image_input: Union[str, Path, Image.Image, np.ndarray, bytes]) -> np.ndarray:
    """
    Standardize various image input types into a BGR numpy array.

    Parameters:
    -----------
    image_input : Union[str, Path, Image.Image, np.ndarray, bytes]
        Input image from disk path, PIL Image object, raw bytes, or numpy array.

    Returns:
    --------
    np.ndarray
        Standard 3-channel BGR numpy array.
    """
    if isinstance(image_input, (str, Path)):
        path_str = str(image_input)
        if not os.path.exists(path_str):
            raise FileNotFoundError(f"Image not found at path: {path_str}")
        img = cv2.imread(path_str)
        if img is None:
            raise ValueError(f"OpenCV could not decode image at: {path_str}")
        return img

    elif isinstance(image_input, Image.Image):
        # Convert PIL (RGB) to OpenCV (BGR)
        rgb_array = np.array(image_input.convert("RGB"))
        return cv2.cvtColor(rgb_array, cv2.COLOR_RGB2BGR)

    elif isinstance(image_input, bytes):
        nparr = np.frombuffer(image_input, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("Failed to decode raw bytes into a valid image.")
        return img

    elif isinstance(image_input, np.ndarray):
        # Ensure 3-channel BGR if grayscale
        if len(image_input.shape) == 2:
            return cv2.cvtColor(image_input, cv2.COLOR_GRAY2BGR)
        elif len(image_input.shape) == 3 and image_input.shape[2] == 4:
            return cv2.cvtColor(image_input, cv2.COLOR_BGRA2BGR)
        return image_input.copy()

    else:
        raise TypeError(f"Unsupported image input type: {type(image_input)}")


# ==============================================================================
# 2. Resize Image
# ==============================================================================
def resize_image(
    image: np.ndarray,
    target_width: int = 1200,
    max_height: int = 1800
) -> np.ndarray:
    """
    Resize the image while strictly maintaining its original aspect ratio.
    Optimal resolution ensures text character strokes are neither too faint
    nor bloated with high-frequency camera noise.

    Parameters:
    -----------
    image : np.ndarray
        Input image array.
    target_width : int
        Target width in pixels (default: 1200px, optimal for A4/packaging OCR).
    max_height : int
        Upper ceiling for height to prevent extreme vertical panoramas.

    Returns:
    --------
    np.ndarray
        Resized image maintaining aspect ratio.
    """
    h, w = image.shape[:2]
    if w == 0 or h == 0:
        return image

    # Compute scaling ratio based on target width
    scale = target_width / float(w)
    new_w = target_width
    new_h = int(h * scale)

    # If new height exceeds max_height, scale down based on height instead
    if new_h > max_height:
        scale = max_height / float(h)
        new_h = max_height
        new_w = int(w * scale)

    # Choose interpolation: INTER_AREA for downscaling (preserves edges),
    # INTER_CUBIC for upscaling (smoother stroke transitions)
    interp = cv2.INTER_AREA if scale < 1.0 else cv2.INTER_CUBIC
    resized = cv2.resize(image, (new_w, new_h), interpolation=interp)
    return resized


# ==============================================================================
# 3. Color Space Conversion
# ==============================================================================
def convert_color_space(image: np.ndarray, target: str = "GRAY") -> np.ndarray:
    """
    Convert image across various color spaces needed for specialized processing.

    Parameters:
    -----------
    image : np.ndarray
        Input BGR image array.
    target : str
        Target color space: 'GRAY', 'RGB', 'LAB', 'HSV'.

    Returns:
    --------
    np.ndarray
        Converted image.
    """
    target = target.upper()
    if target == "GRAY":
        if len(image.shape) == 2:
            return image
        return cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    elif target == "RGB":
        if len(image.shape) == 2:
            return cv2.cvtColor(image, cv2.COLOR_GRAY2RGB)
        return cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    elif target == "LAB":
        if len(image.shape) == 2:
            bgr = cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)
            return cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB)
        return cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
    elif target == "HSV":
        if len(image.shape) == 2:
            bgr = cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)
            return cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
        return cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
    else:
        raise ValueError(f"Unsupported color conversion target: {target}")


# ==============================================================================
# 4. Perspective Correction & Deskewing
# ==============================================================================
def correct_perspective(
    image: np.ndarray,
    min_area_ratio: float = 0.20
) -> Tuple[np.ndarray, bool]:
    """
    Detect dominant 4-point packaging label contour and perform perspective warp.
    If no prominent label quadrilateral is found, automatically performs
    angle deskewing based on minimum area text bounding boxes.

    Parameters:
    -----------
    image : np.ndarray
        Input image.
    min_area_ratio : float
        Minimum contour area as a fraction of total image area to consider
        it a valid packaging boundary.

    Returns:
    --------
    Tuple[np.ndarray, bool]
        (Corrected image, True if perspective/skew transform was applied else False)
    """
    h, w = image.shape[:2]
    total_area = h * w
    gray = convert_color_space(image, "GRAY")

    # Step A: Attempt 4-point quadrilateral detection for packaging bounds
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edged = cv2.Canny(blurred, 50, 200)

    # Dilate edges to close gaps in packaging contours
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
    dilated = cv2.dilate(edged, kernel, iterations=1)

    contours, _ = cv2.findContours(dilated, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    contours = sorted(contours, key=cv2.contourArea, reverse=True)[:5]

    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < total_area * min_area_ratio:
            break

        peri = cv2.arcLength(cnt, True)
        approx = cv2.approxPolyDP(cnt, 0.02 * peri, True)

        if len(approx) == 4:
            # Found 4-point polygon: perform perspective transform
            pts = approx.reshape(4, 2).astype("float32")
            rect = _order_points(pts)

            (tl, tr, br, bl) = rect
            width_a = np.sqrt(((br[0] - bl[0]) ** 2) + ((br[1] - bl[1]) ** 2))
            width_b = np.sqrt(((tr[0] - tl[0]) ** 2) + ((tr[1] - tl[1]) ** 2))
            max_w = max(int(width_a), int(width_b))

            height_a = np.sqrt(((tr[0] - br[0]) ** 2) + ((tr[1] - br[1]) ** 2))
            height_b = np.sqrt(((tl[0] - bl[0]) ** 2) + ((tl[1] - bl[1]) ** 2))
            max_h = max(int(height_a), int(height_b))

            if max_w > 100 and max_h > 100:
                dst = np.array([
                    [0, 0],
                    [max_w - 1, 0],
                    [max_w - 1, max_h - 1],
                    [0, max_h - 1]
                ], dtype="float32")

                m = cv2.getPerspectiveTransform(rect, dst)
                warped = cv2.warpPerspective(image, m, (max_w, max_h), flags=cv2.INTER_CUBIC)
                return warped, True

    # Step B: Fallback - Gentle angle deskewing based on thresholded text orientation
    deskewed, was_deskewed = _deskew_angle(image, gray)
    return deskewed, was_deskewed


def _order_points(pts: np.ndarray) -> np.ndarray:
    """Helper to order coordinates: top-left, top-right, bottom-right, bottom-left."""
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]  # Top-left has smallest sum
    rect[2] = pts[np.argmax(s)]  # Bottom-right has largest sum

    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]  # Top-right has smallest difference
    rect[3] = pts[np.argmax(diff)]  # Bottom-left has largest difference
    return rect


def _deskew_angle(image: np.ndarray, gray: np.ndarray) -> Tuple[np.ndarray, bool]:
    """Deskew tilted text lines if angle is between -45 and 45 degrees."""
    # Invert binary threshold so text pixels are white
    thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)[1]

    coords = np.column_stack(np.where(thresh > 0))
    if len(coords) < 100:
        return image, False

    angle = cv2.minAreaRect(coords)[-1]
    if angle < -45:
        angle = -(90 + angle)
    elif angle > 45:
        angle = 90 - angle

    # Ignore trivial angles (< 0.5 degrees) to avoid unnecessary resampling blur
    if abs(angle) < 0.5 or abs(angle) > 40.0:
        return image, False

    (h, w) = image.shape[:2]
    center = (w // 2, h // 2)
    m = cv2.getRotationMatrix2D(center, angle, 1.0)
    rotated = cv2.warpAffine(
        image, m, (w, h),
        flags=cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_REPLICATE
    )
    return rotated, True


# ==============================================================================
# 5. Noise Removal
# ==============================================================================
def remove_noise(
    image: np.ndarray,
    method: str = "bilateral",
    d: int = 9,
    sigma_color: float = 75.0,
    sigma_space: float = 75.0
) -> np.ndarray:
    """
    Denoise the image using edge-preserving filtering.
    Bilateral filter is the preferred choice for OCR because it smooths
    background texture and glare reflections while preserving crisp character edges.

    Parameters:
    -----------
    image : np.ndarray
        Input image.
    method : str
        Filtering method: 'bilateral' (default, edge-preserving),
        'gaussian', or 'median'.
    d : int
        Diameter of each pixel neighborhood (bilateral).
    sigma_color : float
        Filter sigma in the color space (bilateral).
    sigma_space : float
        Filter sigma in the coordinate space (bilateral).

    Returns:
    --------
    np.ndarray
        Denoised image.
    """
    method = method.lower()
    if method == "bilateral":
        return cv2.bilateralFilter(image, d, sigma_color, sigma_space)
    elif method == "gaussian":
        return cv2.GaussianBlur(image, (5, 5), 0)
    elif method == "median":
        return cv2.medianBlur(image, 3)
    else:
        raise ValueError(f"Unknown noise removal method: {method}")


# ==============================================================================
# 6. Contrast Enhancement (CLAHE)
# ==============================================================================
def enhance_contrast(
    image: np.ndarray,
    clip_limit: float = 2.0,
    tile_grid_size: Tuple[int, int] = (8, 8)
) -> np.ndarray:
    """
    Apply Contrast Limited Adaptive Histogram Equalization (CLAHE).
    Standard histogram equalization amplifies glare and shadows. CLAHE operates
    on localized contextual tiles with contrast clipping to dramatically boost
    faint nutritional text without blowing out shiny plastic packaging glare.

    Parameters:
    -----------
    image : np.ndarray
        Input image (Grayscale or BGR).
    clip_limit : float
        Threshold for contrast limiting (default: 2.0).
    tile_grid_size : Tuple[int, int]
        Size of grid for histogram equalization (default: 8x8).

    Returns:
    --------
    np.ndarray
        Contrast-enhanced image.
    """
    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid_size)

    if len(image.shape) == 2:
        # Grayscale image
        return clahe.apply(image)

    # For 3-channel color image: convert to LAB and apply CLAHE strictly on L-channel (luminance)
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    l_enhanced = clahe.apply(l)
    merged_lab = cv2.merge((l_enhanced, a, b))
    return cv2.cvtColor(merged_lab, cv2.COLOR_LAB2BGR)


# ==============================================================================
# 7. Image Sharpening
# ==============================================================================
def sharpen_image(
    image: np.ndarray,
    strength: float = 1.0,
    method: str = "unsharp_mask"
) -> np.ndarray:
    """
    Sharpen the image to recover fine typography, small ingredient fonts,
    and degraded character edges.

    Parameters:
    -----------
    image : np.ndarray
        Input image.
    strength : float
        Sharpening multiplier (default: 1.0).
    method : str
        'unsharp_mask' (smooth, artifact-free) or 'kernel' (Laplacian).

    Returns:
    --------
    np.ndarray
        Sharpened image.
    """
    if strength <= 0.0:
        return image

    if method == "unsharp_mask":
        # Unsharp masking: Image + strength * (Image - GaussianBlur)
        blurred = cv2.GaussianBlur(image, (0, 0), sigmaX=3.0)
        sharpened = cv2.addWeighted(image, 1.0 + strength, blurred, -strength, 0)
        return np.clip(sharpened, 0, 255).astype(np.uint8)

    elif method == "kernel":
        # 3x3 Laplacian sharpening kernel
        center_val = 4.0 * strength + 1.0
        neg_val = -1.0 * strength
        kernel = np.array([
            [0, neg_val, 0],
            [neg_val, center_val, neg_val],
            [0, neg_val, 0]
        ], dtype=np.float32)
        return cv2.filter2D(image, -1, kernel)

    else:
        raise ValueError(f"Unknown sharpening method: {method}")


# ==============================================================================
# 8. Adaptive Thresholding (Binarization)
# ==============================================================================
def apply_adaptive_threshold(
    image: np.ndarray,
    method: str = "gaussian",
    block_size: int = 21,
    c: int = 8
) -> np.ndarray:
    """
    Binarize the image to pure black-and-white using localized adaptive thresholding.
    Handles non-uniform packaging illumination, flash glare, and shadows across labels.

    Parameters:
    -----------
    image : np.ndarray
        Input image (will be converted to grayscale if multi-channel).
    method : str
        'gaussian' (weighted Gaussian neighborhood),
        'mean' (simple box mean),
        or 'otsu' (global bimodal threshold).
    block_size : int
        Size of pixel neighborhood (must be an odd integer, e.g. 15, 21, 31).
    c : int
        Constant subtracted from the mean or weighted mean.

    Returns:
    --------
    np.ndarray
        Single-channel binary image (uint8, values 0 or 255).
    """
    gray = convert_color_space(image, "GRAY")

    # Ensure block_size is odd and at least 3
    if block_size % 2 == 0:
        block_size += 1
    block_size = max(3, block_size)

    method = method.lower()
    if method == "gaussian":
        return cv2.adaptiveThreshold(
            gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY, block_size, c
        )
    elif method == "mean":
        return cv2.adaptiveThreshold(
            gray, 255, cv2.ADAPTIVE_THRESH_MEAN_C,
            cv2.THRESH_BINARY, block_size, c
        )
    elif method == "otsu":
        # Otsu thresholding with prior Gaussian smoothing
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        return thresh
    else:
        raise ValueError(f"Unknown thresholding method: {method}")


# ==============================================================================
# 9. Save Processed Image
# ==============================================================================
def save_processed_image(
    image: np.ndarray,
    output_path: Union[str, Path] = "outputs/processed/processed_label.png"
) -> Path:
    """
    Save processed image to disk. Automatically creates destination directory.

    Parameters:
    -----------
    image : np.ndarray
        Image array to write.
    output_path : Union[str, Path]
        Target file path.

    Returns:
    --------
    Path
        Absolute path of saved image.
    """
    target = Path(output_path).resolve()
    target.parent.mkdir(parents=True, exist_ok=True)

    success = cv2.imwrite(str(target), image)
    if not success:
        raise IOError(f"Failed to write image to: {target}")

    return target


# ==============================================================================
# 10. Complete End-to-End Preprocessing Pipeline
# ==============================================================================
def preprocess_pipeline(
    image_input: Union[str, Path, Image.Image, np.ndarray, bytes],
    target_width: int = 1200,
    denoise_method: str = "bilateral",
    clahe_clip_limit: float = 2.0,
    sharpen_strength: float = 0.8,
    threshold_method: str = "gaussian",
    block_size: int = 21,
    c: int = 8,
    return_stages: bool = False
) -> Union[np.ndarray, Dict[str, np.ndarray]]:
    """
    Executes the complete Part 2 Image Preprocessing pipeline sequentially:
        Raw Image -> Resize -> Perspective Correction -> Denoise ->
        CLAHE Contrast Enhancement -> Sharpening -> Adaptive Thresholding.

    Parameters:
    -----------
    image_input : Union[str, Path, Image.Image, np.ndarray, bytes]
        Input image.
    target_width : int
        Width to resize to.
    denoise_method : str
        Method for noise removal ('bilateral', 'gaussian', 'median').
    clahe_clip_limit : float
        Contrast limit for CLAHE.
    sharpen_strength : float
        Sharpening strength.
    threshold_method : str
        Thresholding method ('gaussian', 'mean', 'otsu').
    block_size : int
        Block size for adaptive threshold.
    c : int
        Subtraction constant for adaptive threshold.
    return_stages : bool
        If True, returns a dictionary of all intermediate stage images.
        If False, returns only the final processed binary image.

    Returns:
    --------
    Union[np.ndarray, Dict[str, np.ndarray]]
        Final processed image or dictionary containing all pipeline stages.
    """
    # 1. Standardize loading
    raw_bgr = load_image(image_input)

    # 2. Resize
    resized = resize_image(raw_bgr, target_width=target_width)

    # 3. Perspective Correction / Deskewing
    corrected, was_corrected = correct_perspective(resized)

    # 4. Noise Removal (Edge-preserving Bilateral Filter)
    denoised = remove_noise(corrected, method=denoise_method)

    # 5. Contrast Enhancement (CLAHE)
    contrast_enhanced = enhance_contrast(denoised, clip_limit=clahe_clip_limit)

    # 6. Sharpening (Unsharp Masking)
    sharpened = sharpen_image(contrast_enhanced, strength=sharpen_strength)

    # 7. Adaptive Thresholding
    thresholded = apply_adaptive_threshold(
        sharpened,
        method=threshold_method,
        block_size=block_size,
        c=c
    )

    if return_stages:
        return {
            "original": raw_bgr,
            "resized": resized,
            "corrected": corrected,
            "denoised": denoised,
            "contrast_enhanced": contrast_enhanced,
            "sharpened": sharpened,
            "thresholded": thresholded,
            "was_perspective_corrected": was_corrected
        }

    return thresholded


# ==============================================================================
# CLI Testing Interface
# ==============================================================================
if __name__ == "__main__":
    import sys
    print("--- LabelLens Part 2: Image Preprocessing CLI ---")
    if len(sys.argv) > 1:
        in_file = sys.argv[1]
        print(f"Processing image: {in_file}")
        stages = preprocess_pipeline(in_file, return_stages=True)

        out_dir = Path("outputs/processed")
        out_path = out_dir / f"processed_{Path(in_file).stem}.png"
        saved = save_processed_image(stages["thresholded"], out_path)
        print(f"[SUCCESS] Final preprocessed image saved to: {saved}")
        print(f"Perspective/deskew applied: {stages['was_perspective_corrected']}")
    else:
        print("Usage: python src/preprocessing.py <path_to_raw_image>")

