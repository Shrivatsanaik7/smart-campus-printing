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
