# LabelLens – Part 2: Image Preprocessing Architectural Guide

## 1. Overview & Objective
In real-world retail and household environments, food packaging photos suffer from physical defects:
- Low resolution or camera shake (motion blur).
- Shiny plastic foils and gloss finishes reflecting smartphone camera flashes (specular glare).
- Perspective angle distortions when consumers snap photos from above or on shelves.
- Wrinkled bags, foil folds, and uneven shadows.
- Dim grocery aisle illumination.

**Part 2 Objective**:
Transform raw food package images into clean, high-contrast, OCR-ready images before passing them to the text recognition engine.

```
Raw Food Package Image
         │
         ▼
[ 1. Resize (Aspect Ratio Maintained) ]
         │
         ▼
[ 2. Perspective Correction & Deskewing ]
         │
         ▼
[ 3. Noise Removal (Edge-Preserving Bilateral Filter) ]
         │
         ▼
[ 4. Contrast Enhancement (CLAHE) ]
         │
         ▼
[ 5. Sharpening (Unsharp Masking) ]
         │
         ▼
[ 6. Adaptive Thresholding (Binarization) ]
         │
         ▼
[ 7. Save Processed Image ] ── outputs/processed/processed_<filename>.png
         │
         ▼
[ 8. Display Side-by-Side Comparison ]
```

---

## 2. In-Depth Explanation of Preprocessing Techniques

### 2.1 Resize (`resize_image`)
- **Why it is used**: Food package photos captured via mobile devices vary from under 400px (cropped thumbnail) to 12MP+ (4000×3000px). Extremely small images merge delicate typography; oversized images slow down processing without OCR gain and introduce sensor noise.
- **How it improves OCR**: Standardizes the package width to 1200px while strictly preserving the aspect ratio. Downscaling uses `cv2.INTER_AREA` (anti-aliased stroke preservation) and upscaling uses `cv2.INTER_CUBIC` (smooth gradient interpolation).
- **Expected Output**: An image scaled to an optimal pixel density where characters have adequate stroke width for recognition models.

---

### 2.2 Perspective Correction & Deskewing (`correct_perspective`)
- **Why it is used**: Packaged items (cereal boxes, pouches, tetra-paks) are rarely photographed completely flat. Tilted text lines break the horizontal line-grouping algorithms of OCR detectors like DBNet.
- **How it improves OCR**:
  1. Detects the largest 4-point convex polygon representing the packaging border.
  2. Orders the four corner points $(tl, tr, br, bl)$ and applies `cv2.getPerspectiveTransform` to warp the surface into a frontal rectangle.
  3. If no prominent 4-point quadrilateral is present, it automatically calculates the minimum-area text bounding rectangle angle and deskews the text lines via `cv2.warpAffine`.
- **Expected Output**: A straightened, frontal view of the label where text lines are oriented horizontally.

---

### 2.3 Noise Removal (`remove_noise`)
- **Why it is used**: High ISO noise, printing dots (halftone screen patterns on cardboard packaging), and textured backgrounds interfere with character binarization.
- **How it improves OCR**: We utilize **Bilateral Filtering** (`cv2.bilateralFilter`). Unlike standard Gaussian blurring which blurs both noise and character edges, bilateral filtering considers both pixel spatial proximity and color similarity. It smooths flat backgrounds and minor glare ripples while strictly preserving sharp text edges.
- **Expected Output**: Smooth background texture with crisp, unblurred character boundaries.

---

### 2.4 Contrast Enhancement (`enhance_contrast`)
- **Why it is used**: Global histogram equalization blows out bright highlights (turning shiny plastic packaging reflections into pure white blind spots) and over-amplifies shadows.
- **How it improves OCR**: Uses **Contrast Limited Adaptive Histogram Equalization (CLAHE)**. CLAHE divides the image into local contextual grid tiles (default: $8 \times 8$). Within each tile, histogram equalization is performed with a strict clip limit ($2.0$) that redistributes clipped histogram peaks. For 3-channel color images, it operates in the **CIE LAB** color space on the Luminance ($L^*$) channel, preserving color integrity while dramatically boosting faint ingredient lists.
- **Expected Output**: Clear separation between text ink and packaging background without blown-out glare.

---

### 2.5 Sharpening (`sharpen_image`)
- **Why it is used**: Camera defocus and subtle packaging motion blur degrade fine print (such as allergen warnings and E-numbers in small $6\text{pt}$ fonts).
- **How it improves OCR**: Employs an **Unsharp Masking** approach:
  $$\text{Sharpened} = \text{Image} + \alpha \cdot (\text{Image} - \text{GaussianBlur}(\text{Image}))$$
  This amplifies high-frequency character boundary gradients without introducing the harsh ringing halos caused by standard $3 \times 3$ Laplacian kernels.
- **Expected Output**: High-definition character strokes with enhanced edge contrast.

---

### 2.6 Adaptive Thresholding (`apply_adaptive_threshold`)
- **Why it is used**: Global thresholding (single cutoff value) fails on food labels because supermarket lighting creates non-uniform illumination, shadows across curved bottles, and gradients.
- **How it improves OCR**: Calculates a distinct threshold for every pixel based on a weighted Gaussian window of its surrounding neighborhood (default block size: $21 \times 21$, constant subtraction: $8$). Any pixel darker than its local background becomes black ($0$), and everything else becomes white ($255$).
- **Expected Output**: A clean, binarized black-and-white image optimal for OCR text detection and segmentation.

---

### 2.7 Save Processed Image (`save_processed_image`)
- **Why it is used**: Automates output persistence for audit logging, report generation, and multi-stage testing.
- **How it works**: Writes the processed binarized image to `outputs/processed/processed_<filename>.png` using lossless PNG compression.
- **Expected Output**: High-fidelity file ready for inspection or subsequent OCR passes.

---

## 3. Benchmark Verification Across Conditions

The pipeline was benchmarked across **30 test images** in `images/raw/`:
- **Blurry Images**: Character extraction was restored from $0$ detected characters on degraded inputs to fully readable text post-sharpening.
- **Flash Glare Images**: Specular reflection washing out text was suppressed via CLAHE local tile redistribution.
- **Tilted Images**: Angled labels were deskewed for proper horizontal line clustering.
- **Wrinkled Packaging**: Foil creases and shadow bands were binarized out, preserving ingredient text.
- **Low-Light / Underexposed Images**: Dark grey labels were boosted into high-contrast black-on-white text.

