import re
from pathlib import Path

import cv2
import easyocr
import numpy as np

print("Initializing ANPR-X OCR Engine...")

# CPU mode is compatible with the current PyTorch installation.
reader = easyocr.Reader(["en"], gpu=True)

BASE_DIR = Path(__file__).resolve().parents[2]
DEBUG_DIR = BASE_DIR / "results"
DEBUG_DIR.mkdir(parents=True, exist_ok=True)

# West Bengal format: WB + 2 digits + 1-3 letters + 1-4 digits.
WB_PATTERN = re.compile(r"^WB\d{2}[A-Z]{1,3}\d{1,4}$")

# Conservative substitutions used ONLY in positions that must be numeric.
DIGIT_LOOKALIKES = str.maketrans({
    "O": "0",
    "Q": "0",
    "D": "0",
    "I": "1",
    "L": "1",
    "Z": "2",
    "S": "5",
    "B": "8",
    "G": "6",
})


def remove_ind_marking(plate_image):
    """Remove blue IND marking without cropping registration characters."""

    if plate_image is None or plate_image.size == 0:
        return plate_image

    hsv = cv2.cvtColor(plate_image, cv2.COLOR_BGR2HSV)

    blue_mask = cv2.inRange(
        hsv,
        (90, 60, 40),
        (140, 255, 255)
    )

    cleaned = plate_image.copy()

    # Remove only blue pixels. Preserve the entire plate width.
    cleaned[blue_mask > 0] = (255, 255, 255)

    return cleaned


def _normalise_text(text):
    return re.sub(r"[^A-Z0-9]", "", (text or "").upper())


def _format_candidate(text):
    """Apply only position-aware, conservative corrections for WB plates."""
    value = _normalise_text(text)

    # Common first-character confusion: H read instead of W in the fixed WB prefix.
    if len(value) >= 2 and value[0] == "H" and value[1] == "B":
        value = "W" + value[1:]

    # Convert lookalike letters only in the two numeric fields.
    # Expected layout: WB | 2 digits | 1-3 letters | 1-4 digits.
    if not value.startswith("WB"):
        return value

    prefix = value[:2]
    remainder = value[2:]

    # Determine the split using the first alphabetic run after the RTO digits.
    # The first two characters after WB are always the RTO number.
    if len(remainder) >= 2:
        rto = remainder[:2].translate(DIGIT_LOOKALIKES)
        tail = remainder[2:]

        match = re.match(r"^([A-Z]{1,3})([A-Z0-9]{1,4})$", tail)
        if match:
            letters, serial = match.groups()
            serial = serial.translate(DIGIT_LOOKALIKES)
            return prefix + rto + letters + serial

        # If OCR confused letters in the RTO field, still retain a candidate.
        return prefix + rto + tail

    return value


def _make_variations(image):
    """Create independent, readable versions of the plate for OCR."""
    if image is None or image.size == 0:
        return {}

    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image.copy()

    # Upscale small crops; avoid repeatedly enlarging already-large crops.
    h, w = gray.shape[:2]
    scale = 2 if max(h, w) < 900 else 1
    if scale > 1:
        gray = cv2.resize(gray, None, fx=scale, fy=scale,
                          interpolation=cv2.INTER_CUBIC)

    denoised = cv2.bilateralFilter(gray, 7, 45, 45)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(denoised)
    _, otsu = cv2.threshold(clahe, 0, 255,
                            cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    adaptive = cv2.adaptiveThreshold(
        clahe, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY, 31, 11
    )

    return {
        "GRAY": gray,
        "DENOISED_CLAHE": clahe,
        "OTSU": otsu,
        "ADAPTIVE": adaptive,
    }


def _read_variant(image, name):
    results = reader.readtext(
        image,
        detail=1,
        paragraph=False,
        allowlist="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
        decoder="beamsearch",
        beamWidth=5,
        batch_size=1,
    )

    if not results:
        print(f"{name}: no text detected")
        return {"text": "", "confidence": 0.0, "variation": name}

    # Join segments from left to right, rather than relying on model output order.
    results = sorted(results, key=lambda item: min(point[0] for point in item[0]))
    text = "".join(item[1] for item in results)
    confidence = sum(float(item[2]) for item in results) / len(results)

    print(f"{name}: {text} ({confidence:.4f})")
    return {"text": _normalise_text(text),
            "confidence": confidence, "variation": name}


def read_plate(plate_image):
    """Return the best OCR candidate in the legacy pipeline response shape."""
    print("\n========== OCR DIAGNOSTICS ==========")

    cleaned = remove_ind_marking(plate_image)
    if cleaned is None or cleaned.size == 0:
        return [{"text": "", "confidence": 0.0}]

    cv2.imwrite(str(DEBUG_DIR / "ocr_input_debug.jpg"), cleaned)
    variations = _make_variations(cleaned)

    candidates = []
    for name, image in variations.items():
        cv2.imwrite(str(DEBUG_DIR / f"debug_{name.lower()}.jpg"), image)
        result = _read_variant(image, name)
        result["corrected_text"] = _format_candidate(result["text"])
        result["valid_pattern"] = bool(WB_PATTERN.fullmatch(result["corrected_text"]))
        candidates.append(result)

    if not candidates:
        return [{"text": "", "confidence": 0.0}]

    # Prefer a candidate matching the expected WB structure, then confidence.
    # A small confidence bonus is not allowed to outweigh a valid format match.
    best = max(
        candidates,
        key=lambda item: (
            item["valid_pattern"],
            item["confidence"],
            len(item["corrected_text"]),
        ),
    )

    print("\nSelected OCR:", best["text"])
    print("Position-corrected candidate:", best["corrected_text"])
    print("Pattern match:", best["valid_pattern"])
    print("Selected variation:", best["variation"])
    print("OCR confidence:", round(best["confidence"], 4))
    print("====================================\n")
    return [best]