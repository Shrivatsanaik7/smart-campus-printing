from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class PrintJobStatus:
    QUEUED = "queued"
    SENT_TO_AGENT = "sent_to_agent"
    DOWNLOADING = "downloading"
    PRINTING = "printing"
    PRINTED = "printed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class PrintJob(Base, TimestampMixin):
    __tablename__ = "print_jobs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_id = Column(String(36), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    shop_id = Column(String(36), ForeignKey("shops.id", ondelete="CASCADE"), nullable=False, index=True)
    printer_id = Column(String(36), ForeignKey("printers.id", ondelete="SET NULL"), nullable=True, index=True)
    agent_id = Column(String(36), ForeignKey("agents.id", ondelete="SET NULL"), nullable=True, index=True)

    status = Column(String(50), default=PrintJobStatus.QUEUED, nullable=False, index=True)
    queue_position = Column(Integer, default=1, nullable=False)
    
    # Duplicate-prevention and idempotency
    agent_ack_token = Column(String(64), nullable=True, unique=True, index=True)
    
    retry_count = Column(Integer, default=0, nullable=False)
    max_retries = Column(Integer, default=3, nullable=False)
    
    submitted_at = Column(DateTime, nullable=True)
    started_printing_at = Column(DateTime, nullable=True)
    printed_at = Column(DateTime, nullable=True)
    failed_at = Column(DateTime, nullable=True)
    error_message = Column(Text, nullable=True)

    # Relationships
    order = relationship("Order", back_populates="print_jobs")
    shop = relationship("Shop", back_populates="print_jobs")
    printer = relationship("Printer", back_populates="print_jobs")
    agent = relationship("Agent", back_populates="print_jobs")
