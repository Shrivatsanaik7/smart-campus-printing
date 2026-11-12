from sqlalchemy import Column, String, Boolean, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class NotificationType:
    ORDER_STATUS = "order_status"
    PICKUP_READY = "pickup_ready"
    PAYMENT = "payment"
    SYSTEM = "system"


class Notification(Base, TimestampMixin):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), default=NotificationType.ORDER_STATUS, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    action_url = Column(String(255), nullable=True)

    # Relationships
    user = relationship("User", back_populates="notifications")
