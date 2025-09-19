from typing import Optional
from uuid import UUID
from datetime import datetime
from fastapi import BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import func
from ..crud.audit_log import get_audit_log_crud
from ..schemas.audit_log import AuditLogCreate, AuditAction, AuditEntity
from ..core.logging import logger
from ..db.session import AsyncSessionLocal


class AuditService:
    def __init__(self):
        """Initialize audit service without db dependency"""
        pass

    async def log_action(
        self,
        user_id: Optional[str],
        action: AuditAction,
        entity: AuditEntity,
        entity_id: Optional[str] = None,
        details: str = "",
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ) -> bool:
        """Log an audit action"""
        try:
            # Create a new database session for the background task
            async with AsyncSessionLocal() as db:
                audit_crud_class = get_audit_log_crud()
                audit_crud = audit_crud_class(db)
                
                audit_data = {
                    "user_id": user_id,  # Keep as string, don't convert to UUID
                    "action": action.value if hasattr(action, 'value') else action,
                    "entity": entity.value if hasattr(entity, 'value') else entity,
                    "entity_id": entity_id,
                    "details": details,
                    "ip_address": ip_address,
                    "user_agent": user_agent,
                    "timestamp": datetime.now()  # Use datetime.utcnow() instead of func.now()
                }
                
                await audit_crud.create(audit_data)
                return True
        except Exception as e:
            logger.error(f"Failed to create audit log: {e}")
            return False
        await self.log_action(
            user_id=user_id,
            action=AuditAction.CREATE,
            entity=AuditEntity.PATIENT,
            entity_id=patient_id,
            details=f"Created patient: {patient_name}",
            ip_address=ip_address,
            user_agent=user_agent
        )

    async def log_patient_updated(
        self,
        user_id: str,  # Changed from UUID to str
        patient_id: str,
        patient_name: str,
        changes: dict,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ):
        """Log patient update"""
        change_details = ", ".join([f"{k}: {v}" for k, v in changes.items()])
        await self.log_action(
            user_id=user_id,
            action=AuditAction.UPDATE,
            entity=AuditEntity.PATIENT,
            entity_id=patient_id,
            details=f"Updated patient {patient_name}. Changes: {change_details}",
            ip_address=ip_address,
            user_agent=user_agent
        )

    async def log_patient_viewed(
        self,
        user_id: str,  # Changed from UUID to str
        patient_id: str,
        patient_name: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ):
        """Log patient view"""
        await self.log_action(
            user_id=user_id,
            action=AuditAction.VIEW,
            entity=AuditEntity.PATIENT,
            entity_id=patient_id,
            details=f"Viewed patient: {patient_name}",
            ip_address=ip_address,
            user_agent=user_agent
        )

    async def log_appointment_created(
        self,
        user_id: str,  # Changed from UUID to str
        appointment_id: str,
        patient_name: str,
        doctor_name: str,
        appointment_time: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ):
        """Log appointment creation"""
        await self.log_action(
            user_id=user_id,
            action=AuditAction.CREATE,
            entity=AuditEntity.APPOINTMENT,
            entity_id=appointment_id,
            details=f"Created appointment for {patient_name} with {doctor_name} at {appointment_time}",
            ip_address=ip_address,
            user_agent=user_agent
        )

    async def log_appointment_updated(
        self,
        user_id: str,  # Changed from UUID to str
        appointment_id: str,
        changes: dict,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ):
        """Log appointment update"""
        change_details = ", ".join([f"{k}: {v}" for k, v in changes.items()])
        await self.log_action(
            user_id=user_id,
            action=AuditAction.UPDATE,
            entity=AuditEntity.APPOINTMENT,
            entity_id=appointment_id,
            details=f"Updated appointment. Changes: {change_details}",
            ip_address=ip_address,
            user_agent=user_agent
        )

    async def log_user_login(
        self,
        user_id: str,  # Changed from UUID to str
        username: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ):
        """Log user login"""
        await self.log_action(
            user_id=user_id,
            action=AuditAction.LOGIN,
            entity=AuditEntity.USER,
            entity_id=user_id,  # Remove str() conversion since it's already a string
            details=f"User {username} logged in",
            ip_address=ip_address,
            user_agent=user_agent
        )

    async def log_user_logout(
        self,
        user_id: str,  # Changed from UUID to str
        username: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ):
        """Log user logout"""
        await self.log_action(
            user_id=user_id,
            action=AuditAction.LOGOUT,
            entity=AuditEntity.USER,
            entity_id=user_id,  # Remove str() conversion since it's already a string
            details=f"User {username} logged out",
            ip_address=ip_address,
            user_agent=user_agent
        )


def log_audit_async(
    background_tasks: BackgroundTasks,
    db: AsyncSession,
    user_id: str,  # Changed from UUID to str
    action: AuditAction,
    entity: AuditEntity,
    entity_id: Optional[str] = None,
    details: str = "",
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
):
    """Add audit logging to background tasks"""
    async def create_audit_log():
        audit_service = AuditService()  # Remove db parameter since it creates its own session
        await audit_service.log_action(
            user_id=user_id,
            action=action,
            entity=entity,
            entity_id=entity_id,
            details=details,
            ip_address=ip_address,
            user_agent=user_agent
        )
    
    background_tasks.add_task(create_audit_log)
