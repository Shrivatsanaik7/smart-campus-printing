from sqlalchemy import Column, String, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class AgentStatus:
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"


class Agent(Base, TimestampMixin):
    __tablename__ = "agents"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    shop_id = Column(String(36), ForeignKey("shops.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    api_key_hash = Column(String(64), nullable=False, unique=True, index=True)
    status = Column(String(50), default=AgentStatus.DISCONNECTED, nullable=False)
    last_heartbeat = Column(DateTime, nullable=True)
    os_type = Column(String(50), nullable=True)  # windows, linux
    version = Column(String(50), default="1.0.0")
    system_info = Column(JSON, nullable=True)

    # Relationships
    shop = relationship("Shop", back_populates="agents")
    print_jobs = relationship("PrintJob", back_populates="agent")
