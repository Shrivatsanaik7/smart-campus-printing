from sqlalchemy import Column, String, Integer, ForeignKey, JSON, Text
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class DocumentStatus:
    UPLOADED = "uploaded"
    PROCESSING = "processing"
    ANALYZED = "analyzed"
    ERROR = "error"


class Document(Base, TimestampMixin):
    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    
    original_name = Column(String(255), nullable=False)
    stored_name = Column(String(255), nullable=False, unique=True)
    file_path = Column(String(500), nullable=False)
    file_size = Column(Integer, nullable=False)  # in bytes
    mime_type = Column(String(100), nullable=False)
    
    # Page analysis
    total_pages = Column(Integer, default=0, nullable=False)
    bw_pages_count = Column(Integer, default=0, nullable=False)
    color_pages_count = Column(Integer, default=0, nullable=False)
    page_details = Column(JSON, nullable=True)  # List of page analyses
    
    preview_path = Column(String(500), nullable=True)
    status = Column(String(50), default=DocumentStatus.UPLOADED, nullable=False)
    error_message = Column(Text, nullable=True)

    # Relationships
    user = relationship("User", back_populates="documents")
    order_items = relationship("OrderItem", back_populates="document")
