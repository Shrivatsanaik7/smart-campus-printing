import os
import pymupdf
from PIL import Image
from typing import Dict, Any, List, Tuple


def convert_image_to_pdf(image_path: str, output_pdf_path: str) -> str:
    """Converts a standard image (PNG, JPG, JPEG) to a high-quality single-page PDF."""
    image = Image.open(image_path)
    if image.mode in ("RGBA", "P"):
        image = image.convert("RGB")
    image.save(output_pdf_path, "PDF", resolution=150.0)
    return output_pdf_path


def is_pixmap_colored(pix: pymupdf.Pixmap, threshold: int = 15, min_colored_pixels: int = 25) -> bool:
    """
    Determines if a page rendered as a pixmap contains chromatic color (non-grayscale).
    threshold: absolute difference between R, G, B channels to consider a pixel non-gray.
    min_colored_pixels: minimum number of colored pixels required to count page as color (avoids scanner speckles).
    """
    if pix.colorspace and pix.colorspace.n < 3:
        return False  # Grayscale colorspace

    samples = pix.samples
    n = pix.n  # Number of components per pixel (e.g. 3 for RGB, 4 for RGBA)
    stride = pix.stride
    colored_pixels_found = 0

    # Sample pixels across rows and cols
    for y in range(0, pix.height, 2):  # Step by 2 for high performance
        row_offset = y * stride
        for x in range(0, pix.width, 2):
            idx = row_offset + x * n
            r = samples[idx]
            g = samples[idx + 1]
            b = samples[idx + 2]

            if abs(r - g) > threshold or abs(g - b) > threshold or abs(r - b) > threshold:
                colored_pixels_found += 1
                if colored_pixels_found >= min_colored_pixels:
                    return True

    return False


def analyze_document_file(
    file_path: str,
    preview_dir: str,
    doc_id: str
) -> Dict[str, Any]:
    """
    Analyzes document pages, detects color vs B&W per page, and generates a preview thumbnail.
    Returns:
    {
        "total_pages": int,
        "bw_pages_count": int,
        "color_pages_count": int,
        "page_details": [{"page": 1, "is_color": False}, ...],
        "preview_path": str,
        "pdf_path": str
    }
    """
    ext = os.path.splitext(file_path)[1].lower()
    pdf_path = file_path

    # If it's an image, convert to PDF first
    if ext in [".png", ".jpg", ".jpeg"]:
        pdf_path = os.path.splitext(file_path)[0] + "_converted.pdf"
        convert_image_to_pdf(file_path, pdf_path)

    os.makedirs(preview_dir, exist_ok=True)
    preview_filename = f"{doc_id}_preview.png"
    preview_full_path = os.path.join(preview_dir, preview_filename)

    doc = pymupdf.open(pdf_path)
    total_pages = len(doc)
    page_details = []
    bw_count = 0
    color_count = 0

    for page_idx in range(total_pages):
        page_num = page_idx + 1
        page = doc[page_idx]

        # Render pixmap for color detection at 72 DPI (fast & accurate)
        pix = page.get_pixmap(dpi=72)
        has_color = is_pixmap_colored(pix)

        if has_color:
            color_count += 1
        else:
            bw_count += 1

        page_details.append({
            "page": page_num,
            "is_color": has_color
        })

        # Save thumbnail of first page for UI preview
        if page_idx == 0:
            thumb_pix = page.get_pixmap(dpi=120)
            thumb_pix.save(preview_full_path)

    doc.close()

    return {
        "total_pages": total_pages,
        "bw_pages_count": bw_count,
        "color_pages_count": color_count,
        "page_details": page_details,
        "preview_path": preview_full_path if os.path.exists(preview_full_path) else None,
        "pdf_path": pdf_path
    }


def parse_page_ranges(pages_str: str, total_pages: int) -> List[int]:
    """
    Parses page selection expressions like 'all', '1-5', '1, 3, 5-8' into 1-based page list.
    Validates range against total_pages.
    """
    clean_str = (pages_str or "all").strip().lower()
    if clean_str in ["all", "", "*"]:
        return list(range(1, total_pages + 1))

    selected = set()
    parts = clean_str.split(",")
    for part in parts:
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            sub = part.split("-")
            if len(sub) == 2:
                start, end = int(sub[0]), int(sub[1])
                start = max(1, start)
                end = min(total_pages, end)
                for p in range(start, end + 1):
                    selected.add(p)
        else:
            p = int(part)
            if 1 <= p <= total_pages:
                selected.add(p)

    sorted_pages = sorted(list(selected))
    if not sorted_pages:
        return list(range(1, total_pages + 1))
    return sorted_pages
