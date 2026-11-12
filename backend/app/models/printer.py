from sqlalchemy import Column, String, Boolean, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class PrinterStatus:
    ONLINE = "online"
    OFFLINE = "offline"
    BUSY = "busy"
    ERROR = "error"


class Printer(Base, TimestampMixin):
    __tablename__ = "printers"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    shop_id = Column(String(36), ForeignKey("shops.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    system_name = Column(String(255), nullable=False, comment="Exact OS printer queue name")
    connection_type = Column(String(50), default="usb")
    status = Column(String(50), default=PrinterStatus.ONLINE, nullable=False)
    
    # Supported capabilities stored as JSON: {"color": true, "duplex": true, "paper_sizes": ["A4", "A3"]}
    capabilities = Column(JSON, default=lambda: {"color": True, "duplex": True, "paper_sizes": ["A4"]})
    is_default = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    # Relationships
    shop = relationship("Shop", back_populates="printers")
    print_jobs = relationship("PrintJob", back_populates="printer")
