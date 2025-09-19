from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel
from enum import Enum


class AuditAction(str, Enum):
    CREATE = "CREATE"
    UPDATE = "UPDATE"
    DELETE = "DELETE"
    VIEW = "VIEW"
    LOGIN = "LOGIN"
    LOGOUT = "LOGOUT"
    LOGIN_FAILED = "LOGIN_FAILED"
    TWO_FA_REQUIRED = "TWO_FA_REQUIRED"
    TWO_FA_FAILED = "TWO_FA_FAILED"
    TWO_FA_SETUP = "TWO_FA_SETUP"
    TWO_FA_ENABLED = "TWO_FA_ENABLED"
    TWO_FA_DISABLED = "TWO_FA_DISABLED"
    ACTIVATE = "ACTIVATE"
    DEACTIVATE = "DEACTIVATE"


class AuditEntity(str, Enum):
    PATIENT = "patient"
    APPOINTMENT = "appointment"
    USER = "user"
    SYSTEM = "system"


class AuditLogBase(BaseModel):
    user_id: UUID
    action: AuditAction
    entity: AuditEntity
    entity_id: Optional[str] = None
    details: str
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None


class AuditLogCreate(AuditLogBase):
    pass


class AuditLog(AuditLogBase):
    id: UUID
    log_id: str
    timestamp: datetime

    class Config:
        from_attributes = True


class AuditLogWithUser(AuditLog):
    user_email: str
    user_name: str


class AuditLogSearchParams(BaseModel):
    user_id: Optional[str] = None
    action: Optional[AuditAction] = None
    entity: Optional[AuditEntity] = None
    entity_id: Optional[str] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
    page: int = 1
    size: int = 20
