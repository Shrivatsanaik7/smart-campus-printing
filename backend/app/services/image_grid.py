import os
from PIL import Image, ImageDraw, ImageOps
from typing import List, Tuple, Optional


LAYOUT_CONFIGS = {
    "1": (1, 1),      # 1 photo per page (full)
    "2_v": (2, 1),    # 2 photos stacked (top/bottom)
    "2_h": (1, 2),    # 2 photos side by side
    "4": (2, 2),      # 4 photos (2x2 grid)
    "6": (3, 2),      # 6 photos (3x2 grid)
    "8": (4, 2),      # 8 photos (4x2 grid)
    "9": (3, 3),      # 9 photos (3x3 grid)
    "12": (4, 3),     # 12 passport photos (4 rows x 3 cols)
    "16": (4, 4),     # 16 stamp photos (4x4 grid)
}

# A4 dimensions at 150 DPI for fast & crisp campus laser printing
A4_PORTRAIT = (1240, 1754)
A4_LANDSCAPE = (1754, 1240)


def create_photo_grid_sheet(
    image_paths: List[str],
    output_pdf_path: str,
    layout: str = "4",
    margin_type: str = "compact",
    show_cut_lines: bool = True,
    orientation: str = "portrait",
    repeat_to_fill: bool = False
) -> str:
    """
    Arranges multiple photos into a clean A4 sheet grid (like MS Word / Canva photo layout)
    and saves as a printable A4 PDF.
    """
    rows, cols = LAYOUT_CONFIGS.get(layout, (2, 2))
    slots_per_page = rows * cols
    page_w, page_h = A4_PORTRAIT if orientation == "portrait" else A4_LANDSCAPE

    # Margin settings
    margin_px = 60 if margin_type == "normal" else (30 if margin_type == "compact" else 10)
    spacing_px = 25 if margin_type == "normal" else (15 if margin_type == "compact" else 5)

    usable_w = page_w - (2 * margin_px)
    usable_h = page_h - (2 * margin_px)

    cell_w = int((usable_w - (cols - 1) * spacing_px) / cols)
    cell_h = int((usable_h - (rows - 1) * spacing_px) / rows)

    # Prepare photo list (repeating single photo if requested to fill all slots)
    photos_to_place = list(image_paths)
    if repeat_to_fill and len(photos_to_place) == 1:
        photos_to_place = [photos_to_place[0]] * slots_per_page
    elif not photos_to_place:
        raise ValueError("No images provided for photo grid.")

    # Chunk photos into pages
    page_chunks = [
        photos_to_place[i:i + slots_per_page]
        for i in range(0, len(photos_to_place), slots_per_page)
    ]

    generated_pages = []

    for chunk in page_chunks:
        # Create white A4 sheet
        page_img = Image.new("RGB", (page_w, page_h), "white")
        draw = ImageDraw.Draw(page_img)

        for slot_idx, img_path in enumerate(chunk):
            if not os.path.exists(img_path):
                continue

            r = slot_idx // cols
            c = slot_idx % cols

            x0 = margin_px + c * (cell_w + spacing_px)
            y0 = margin_px + r * (cell_h + spacing_px)
            x1 = x0 + cell_w
            y1 = y0 + cell_h

            try:
                # Open photo and auto-orient EXIF
                with Image.open(img_path) as src_img:
                    src_img = ImageOps.exif_transpose(src_img)
                    if src_img.mode in ("RGBA", "P"):
                        src_img = src_img.convert("RGB")

                    # Fit photo proportionally inside cell
                    img_w, img_h = src_img.size
                    scale = min(cell_w / img_w, cell_h / img_h)
                    new_w = max(1, int(img_w * scale))
                    new_h = max(1, int(img_h * scale))

                    resized = src_img.resize((new_w, new_h), Image.Resampling.LANCZOS)

                    # Center photo in cell
                    offset_x = x0 + (cell_w - new_w) // 2
                    offset_y = y0 + (cell_h - new_h) // 2

                    page_img.paste(resized, (offset_x, offset_y))

                    # Draw subtle scissor cut lines around photo cell
                    if show_cut_lines:
                        draw.rectangle(
                            [offset_x - 1, offset_y - 1, offset_x + new_w + 1, offset_y + new_h + 1],
                            outline="#d1d5db",  # Light gray cut line
                            width=1
                        )
            except Exception as e:
                print(f"[!] Error placing image {img_path} in slot: {e}")

        generated_pages.append(page_img)

    # Save as PDF
    if generated_pages:
        first_page = generated_pages[0]
        if len(generated_pages) > 1:
            first_page.save(
                output_pdf_path,
                "PDF",
                resolution=150.0,
                save_all=True,
                append_images=generated_pages[1:]
            )
        else:
            first_page.save(output_pdf_path, "PDF", resolution=150.0)

    return output_pdf_path
