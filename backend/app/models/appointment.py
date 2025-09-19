import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Text, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..db.session import Base


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    appointment_id = Column(String(20), unique=True, index=True, nullable=False)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    appointment_time = Column(DateTime, nullable=False, index=True)
    appointment_type = Column(String(50), nullable=False)  # consultation, follow-up, procedure, emergency
    status = Column(String(20), default="scheduled", index=True)  # scheduled, completed, cancelled, no-show
    reason = Column(Text, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=func.now(), index=True)
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    # Relationships
    patient = relationship("Patient", back_populates="appointments")
    doctor_user = relationship("User", back_populates="doctor_appointments")
    
    # Create indexes for performance
    __table_args__ = (
        Index('idx_appointment_time', 'appointment_time'),
        Index('idx_appointment_doctor_time', 'doctor_id', 'appointment_time'),
        Index('idx_appointment_patient', 'patient_id'),
        Index('idx_appointment_status', 'status'),
    )
