from typing import Optional, List, Any
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class DocumentBase(BaseModel):
    original_name: str
    file_size: int
    mime_type: str


class DocumentOut(DocumentBase):
    id: str
    stored_name: str
    total_pages: int
    bw_pages_count: int
    color_pages_count: int
    page_details: Optional[List[Any]] = None
    preview_path: Optional[str] = None
    status: str
    error_message: Optional[str] = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class DocumentUploadResponse(BaseModel):
    message: str
    documents: List[DocumentOut]


class PhotoGridRequest(BaseModel):
    document_ids: List[str]
    layout: str = "4"  # "1", "2_v", "2_h", "4", "6", "8", "9", "12", "16"
    margin_type: str = "compact"  # "none", "compact", "normal"
    show_cut_lines: bool = True
    orientation: str = "portrait"  # "portrait", "landscape"
    repeat_to_fill: bool = False
    output_title: Optional[str] = "Photo_Grid_A4.pdf"
