from sqlalchemy import Column, String, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class College(Base, TimestampMixin):
    __tablename__ = "colleges"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False, unique=True, index=True)
    code = Column(String(50), nullable=False, unique=True, index=True)
    address = Column(String(500), nullable=True)
    domain = Column(String(100), nullable=True, comment="e.g. campus.edu for email domain restriction")
    is_active = Column(Boolean, default=True, nullable=False)

    # Relationships
    shops = relationship("Shop", back_populates="college", cascade="all, delete-orphan")
    users = relationship("User", back_populates="college")


class Shop(Base, TimestampMixin):
    __tablename__ = "shops"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    college_id = Column(String(36), ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    location = Column(String(255), nullable=False)
    contact_phone = Column(String(20), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    auto_print_enabled = Column(Boolean, default=True, nullable=False)

    # Relationships
    college = relationship("College", back_populates="shops")
    printers = relationship("Printer", back_populates="shop", cascade="all, delete-orphan")
    agents = relationship("Agent", back_populates="shop", cascade="all, delete-orphan")
    pricings = relationship("Pricing", back_populates="shop", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="shop")
    print_jobs = relationship("PrintJob", back_populates="shop")
