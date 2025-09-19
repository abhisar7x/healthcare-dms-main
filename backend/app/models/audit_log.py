import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Text, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from ..db.session import Base
from sqlalchemy.sql import func


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    log_id = Column(String(50), unique=True, index=True, nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    action = Column(String(20), nullable=False, index=True)  # CREATE, UPDATE, DELETE, VIEW, LOGIN, LOGOUT
    entity = Column(String(50), nullable=False, index=True)  # patient, appointment, user, system
    entity_id = Column(String(50), nullable=True, index=True)
    details = Column(Text, nullable=False)
    ip_address = Column(String(45), nullable=True)  # Support IPv6
    user_agent = Column(String(500), nullable=True)
    timestamp = Column(DateTime, default=func.now(), index=True)
    created_at = Column(DateTime, default=func.now(), index=True)
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    # Relationships
    user = relationship("User", back_populates="audit_logs")
    
    # Create indexes for performance
    __table_args__ = (
        Index('idx_audit_timestamp', 'timestamp'),
        Index('idx_audit_user_action', 'user_id', 'action'),
        Index('idx_audit_entity', 'entity', 'entity_id'),
        Index('idx_audit_action_timestamp', 'action', 'timestamp'),
    )
