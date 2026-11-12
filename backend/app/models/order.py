from sqlalchemy import Column, String, Integer, Numeric, Boolean, DateTime, ForeignKey, JSON, Text
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class OrderStatus:
    UPLOADED = "uploaded"
    AWAITING_PAYMENT = "awaiting_payment"
    PAID = "paid"
    QUEUED = "queued"
    PRINTING = "printing"
    PRINTED = "printed"
    READY_FOR_PICKUP = "ready_for_pickup"
    COLLECTED = "collected"
    FAILED = "failed"
    CANCELLED = "cancelled"


class Order(Base, TimestampMixin):
    __tablename__ = "orders"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_number = Column(String(50), unique=True, index=True, nullable=False)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    shop_id = Column(String(36), ForeignKey("shops.id", ondelete="CASCADE"), nullable=False, index=True)
    
    total_amount = Column(Numeric(10, 2), nullable=False, default=0.00)
    currency = Column(String(10), default="INR", nullable=False)
    status = Column(String(50), default=OrderStatus.AWAITING_PAYMENT, nullable=False, index=True)
    
    # Pickup verification
    pickup_otp = Column(String(10), nullable=True, index=True)
    pickup_otp_expires_at = Column(DateTime, nullable=True)
    is_collected = Column(Boolean, default=False, nullable=False)
    collected_at = Column(DateTime, nullable=True)
    
    notes = Column(Text, nullable=True)

    # Relationships
    user = relationship("User", back_populates="orders")
    shop = relationship("Shop", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payment = relationship("Payment", back_populates="order", uselist=False, cascade="all, delete-orphan")
    print_jobs = relationship("PrintJob", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base, TimestampMixin):
    __tablename__ = "order_items"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_id = Column(String(36), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    document_id = Column(String(36), ForeignKey("documents.id", ondelete="RESTRICT"), nullable=False, index=True)
    
    copies = Column(Integer, default=1, nullable=False)
    pages_to_print = Column(String(100), default="all", nullable=False)  # "all" or "1-3,5"
    selected_pages_count = Column(Integer, nullable=False)
    
    color_mode = Column(String(20), default="bw", nullable=False)  # "bw", "color", "auto_detect"
    duplex = Column(String(20), default="simplex", nullable=False)  # "simplex", "duplex_long", "duplex_short"
    paper_size = Column(String(20), default="A4", nullable=False)
    orientation = Column(String(20), default="auto", nullable=False)  # "auto", "portrait", "landscape"
    
    bw_pages_printed = Column(Integer, default=0, nullable=False)
    color_pages_printed = Column(Integer, default=0, nullable=False)
    item_subtotal = Column(Numeric(10, 2), nullable=False)
    
    print_settings = Column(JSON, nullable=True)  # Snapshot of options

    # Relationships
    order = relationship("Order", back_populates="items")
    document = relationship("Document", back_populates="order_items")
