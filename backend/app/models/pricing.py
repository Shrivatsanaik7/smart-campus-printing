from sqlalchemy import Column, String, Numeric, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class Pricing(Base, TimestampMixin):
    __tablename__ = "pricings"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    shop_id = Column(String(36), ForeignKey("shops.id", ondelete="CASCADE"), nullable=False, index=True)
    paper_size = Column(String(20), default="A4", nullable=False)  # A4, A3
    
    # Rates per side/page in local currency (e.g. INR)
    bw_single_rate = Column(Numeric(10, 2), nullable=False, default=2.00)
    bw_duplex_rate = Column(Numeric(10, 2), nullable=False, default=1.50)
    color_single_rate = Column(Numeric(10, 2), nullable=False, default=10.00)
    color_duplex_rate = Column(Numeric(10, 2), nullable=False, default=8.00)
    
    is_active = Column(Boolean, default=True, nullable=False)

    # Relationships
    shop = relationship("Shop", back_populates="pricings")
