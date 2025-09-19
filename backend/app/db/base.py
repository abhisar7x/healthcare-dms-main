# Import Base class from session
from .session import Base

# Import all models here for Alembic auto-generation
from ..models.user import User
from ..models.patient import Patient
from ..models.appointment import Appointment
from ..models.audit_log import AuditLog

__all__ = ["Base", "User", "Patient", "Appointment", "AuditLog"]
