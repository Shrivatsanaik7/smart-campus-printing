from decimal import Decimal
from typing import Dict, Any
from app.models.pricing import Pricing
from app.models.document import Document
from app.services.pdf_analyzer import parse_page_ranges


def calculate_print_price(
    pricing: Pricing,
    doc: Document,
    copies: int = 1,
    pages_to_print: str = "all",
    color_mode: str = "bw",  # "bw", "color", "auto_detect"
    duplex: str = "simplex",  # "simplex", "duplex_long", "duplex_short"
) -> Dict[str, Any]:
    """
    Calculates dynamic price for printing a document according to shop rates.
    """
    total_pages = doc.total_pages or 1
    selected_pages = parse_page_ranges(pages_to_print, total_pages)
    selected_pages_count = len(selected_pages)

    # Determine B&W vs Color pages in selected range
    color_pages_count = 0
    bw_pages_count = 0

    if color_mode == "color":
        color_pages_count = selected_pages_count
        bw_pages_count = 0
    elif color_mode == "bw":
        bw_pages_count = selected_pages_count
        color_pages_count = 0
    else:  # auto_detect
        if doc.page_details:
            details_map = {p["page"]: p.get("is_color", False) for p in doc.page_details}
            for p in selected_pages:
                if details_map.get(p, False):
                    color_pages_count += 1
                else:
                    bw_pages_count += 1
        else:
            # Fallback to document totals
            color_pages_count = doc.color_pages_count or 0
            bw_pages_count = max(0, selected_pages_count - color_pages_count)

    # Rates based on duplex vs single
    is_duplex = duplex in ["duplex_long", "duplex_short"]
    bw_rate = Decimal(str(pricing.bw_duplex_rate if is_duplex else pricing.bw_single_rate))
    color_rate = Decimal(str(pricing.color_duplex_rate if is_duplex else pricing.color_single_rate))

    subtotal_bw = (Decimal(bw_pages_count) * bw_rate) * Decimal(copies)
    subtotal_color = (Decimal(color_pages_count) * color_rate) * Decimal(copies)
    total_price = subtotal_bw + subtotal_color

    return {
        "selected_pages_count": selected_pages_count,
        "bw_pages_count": bw_pages_count,
        "color_pages_count": color_pages_count,
        "copies": copies,
        "is_duplex": is_duplex,
        "bw_rate": float(bw_rate),
        "color_rate": float(color_rate),
        "subtotal_bw": float(subtotal_bw),
        "subtotal_color": float(subtotal_color),
        "total_price": float(total_price)
    }
