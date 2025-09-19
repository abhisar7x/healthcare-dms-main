from typing import List, Optional, Tuple
from uuid import UUID
from datetime import datetime
import secrets
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import selectinload
from ..models.audit_log import AuditLog
from ..models.user import User
from ..schemas.audit_log import AuditLogCreate, AuditLogSearchParams


class AuditLogCRUD:
    def __init__(self, db: AsyncSession):
        self.db = db

    def _generate_log_id(self) -> str:
        """Generate unique log ID"""
        return f"LOG{secrets.randbelow(9999999):07d}"

    async def create(self, audit_data: AuditLogCreate) -> AuditLog:
        """Create new audit log entry"""
        # Generate unique log ID
        log_id = self._generate_log_id()
        while await self.get_by_log_id(log_id):
            log_id = self._generate_log_id()

        db_audit = AuditLog(
            log_id=log_id,
            **audit_data.dict()
        )
        self.db.add(db_audit)
        await self.db.commit()
        await self.db.refresh(db_audit)
        return db_audit

    async def get_by_id(self, audit_id: UUID) -> Optional[AuditLog]:
        """Get audit log by ID"""
        result = await self.db.execute(
            select(AuditLog)
            .options(selectinload(AuditLog.user))
            .where(AuditLog.id == audit_id)
        )
        return result.scalar_one_or_none()

    async def get_by_log_id(self, log_id: str) -> Optional[AuditLog]:
        """Get audit log by log_id"""
        result = await self.db.execute(
            select(AuditLog).where(AuditLog.log_id == log_id)
        )
        return result.scalar_one_or_none()

    async def search(self, params: AuditLogSearchParams) -> Tuple[List[AuditLog], int]:
        """Search audit logs with filtering and pagination"""
        query = select(AuditLog).options(selectinload(AuditLog.user))
        count_query = select(func.count(AuditLog.id))

        # Apply filters
        conditions = []

        if params.user_id:
            conditions.append(AuditLog.user_id == params.user_id)

        if params.action:
            conditions.append(AuditLog.action == params.action)

        if params.entity:
            conditions.append(AuditLog.entity == params.entity)

        if params.entity_id:
            conditions.append(AuditLog.entity_id == params.entity_id)

        if params.date_from:
            conditions.append(AuditLog.timestamp >= params.date_from)

        if params.date_to:
            conditions.append(AuditLog.timestamp <= params.date_to)

        if conditions:
            query = query.where(and_(*conditions))
            count_query = count_query.where(and_(*conditions))

        # Get total count
        total_result = await self.db.execute(count_query)
        total = total_result.scalar()

        # Apply pagination and ordering
        query = (
            query
            .order_by(AuditLog.timestamp.desc())
            .offset((params.page - 1) * params.size)
            .limit(params.size)
        )

        result = await self.db.execute(query)
        audit_logs = result.scalars().all()

        return audit_logs, total

    async def get_user_activities(
        self,
        user_id: UUID,
        skip: int = 0,
        limit: int = 100,
        date_from: Optional[datetime] = None,
        date_to: Optional[datetime] = None
    ) -> List[AuditLog]:
        """Get activities for a specific user"""
        query = (
            select(AuditLog)
            .where(AuditLog.user_id == user_id)
        )

        if date_from:
            query = query.where(AuditLog.timestamp >= date_from)
        if date_to:
            query = query.where(AuditLog.timestamp <= date_to)

        query = (
            query
            .order_by(AuditLog.timestamp.desc())
            .offset(skip)
            .limit(limit)
        )

        result = await self.db.execute(query)
        return result.scalars().all()

    async def get_entity_activities(
        self,
        entity: str,
        entity_id: str,
        skip: int = 0,
        limit: int = 100
    ) -> List[AuditLog]:
        """Get activities for a specific entity"""
        query = (
            select(AuditLog)
            .options(selectinload(AuditLog.user))
            .where(
                and_(
                    AuditLog.entity == entity,
                    AuditLog.entity_id == entity_id
                )
            )
            .order_by(AuditLog.timestamp.desc())
            .offset(skip)
            .limit(limit)
        )

        result = await self.db.execute(query)
        return result.scalars().all()

    async def get_recent_activities(
        self,
        limit: int = 50,
        actions: Optional[List[str]] = None
    ) -> List[AuditLog]:
        """Get recent activities across the system"""
        query = select(AuditLog).options(selectinload(AuditLog.user))

        if actions:
            query = query.where(AuditLog.action.in_(actions))

        query = (
            query
            .order_by(AuditLog.timestamp.desc())
            .limit(limit)
        )

        result = await self.db.execute(query)
        return result.scalars().all()


def get_audit_log_crud(db: AsyncSession) -> AuditLogCRUD:
    return AuditLogCRUD(db)
