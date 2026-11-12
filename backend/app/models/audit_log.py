from sqlalchemy import Column, String, ForeignKey, JSON, Text
from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class AuditLog(Base, TimestampMixin):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(100), nullable=False, index=True)  # e.g., "LOGIN", "CREATE_ORDER", "AUTO_PRINT_SUBMIT"
    resource_type = Column(String(50), nullable=True)  # e.g., "order", "document", "print_job"
    resource_id = Column(String(50), nullable=True)
    details = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
