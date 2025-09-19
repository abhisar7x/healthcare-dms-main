from typing import List, Optional, Tuple, Dict, Any
from uuid import UUID
from datetime import datetime, date, timedelta
import secrets
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, desc
from sqlalchemy.orm import selectinload
from ..models.audit_log import AuditLog
from ..models.user import User
from ..schemas.audit_log import AuditLogCreate


class AuditLogCRUD:
    def __init__(self, db: AsyncSession):
        self.db = db

    def _generate_log_id(self) -> str:
        """Generate unique log ID"""
        return f"LOG{secrets.randbelow(999999):06d}"

    async def get(self, id: UUID) -> Optional[AuditLog]:
        """Get audit log by ID"""
        result = await self.db.execute(
            select(AuditLog)
            .options(selectinload(AuditLog.user))
            .where(AuditLog.id == id)
        )
        return result.scalar_one_or_none()

    async def create(self, obj_in: dict) -> AuditLog:
        """Create new audit log"""
        # Generate unique log ID
        log_id = self._generate_log_id()
        obj_in["log_id"] = log_id
        
        db_log = AuditLog(**obj_in)
        self.db.add(db_log)
        await self.db.commit()
        await self.db.refresh(db_log)
        return db_log

    async def get_multi_with_filters(
        self,
        page: int = 1,
        size: int = 20,
        user_id: Optional[UUID] = None,
        action: Optional[str] = None,
        entity: Optional[str] = None,
        entity_id: Optional[str] = None,
        date_from: Optional[date] = None,
        date_to: Optional[date] = None
    ) -> Tuple[List[AuditLog], int]:
        """Get multiple audit logs with filters"""
        query = select(AuditLog).options(selectinload(AuditLog.user))
        count_query = select(func.count(AuditLog.id))

        # Apply filters
        filters = []
        if user_id:
            filters.append(AuditLog.user_id == user_id)
        if action:
            filters.append(AuditLog.action == action)
        if entity:
            filters.append(AuditLog.entity == entity)
        if entity_id:
            filters.append(AuditLog.entity_id == entity_id)
        if date_from:
            filters.append(func.date(AuditLog.timestamp) >= date_from)
        if date_to:
            filters.append(func.date(AuditLog.timestamp) <= date_to)

        if filters:
            query = query.where(and_(*filters))
            count_query = count_query.where(and_(*filters))

        # Get total count
        count_result = await self.db.execute(count_query)
        total = count_result.scalar()

        # Apply pagination and ordering
        query = query.offset((page - 1) * size).limit(size).order_by(AuditLog.timestamp.desc())

        result = await self.db.execute(query)
        logs = result.scalars().all()

        return logs, total

    async def get_user_logs(
        self,
        user_id: UUID,
        page: int = 1,
        size: int = 20,
        action: Optional[str] = None,
        date_from: Optional[date] = None,
        date_to: Optional[date] = None
    ) -> Tuple[List[AuditLog], int]:
        """Get audit logs for specific user"""
        return await self.get_multi_with_filters(
            page=page,
            size=size,
            user_id=user_id,
            action=action,
            date_from=date_from,
            date_to=date_to
        )

    async def get_entity_logs(
        self,
        entity: str,
        entity_id: Optional[str] = None,
        page: int = 1,
        size: int = 20,
        action: Optional[str] = None,
        date_from: Optional[date] = None,
        date_to: Optional[date] = None
    ) -> Tuple[List[AuditLog], int]:
        """Get audit logs for specific entity"""
        return await self.get_multi_with_filters(
            page=page,
            size=size,
            entity=entity,
            entity_id=entity_id,
            action=action,
            date_from=date_from,
            date_to=date_to
        )

    async def get_audit_stats(self, days: int = 30) -> Dict[str, Any]:
        """Get audit log statistics"""
        from_date = datetime.now() - timedelta(days=days)
        
        # Total actions
        total_result = await self.db.execute(
            select(func.count(AuditLog.id))
            .where(AuditLog.timestamp >= from_date)
        )
        total_actions = total_result.scalar()

        # Unique users
        unique_users_result = await self.db.execute(
            select(func.count(func.distinct(AuditLog.user_id)))
            .where(AuditLog.timestamp >= from_date)
        )
        unique_users = unique_users_result.scalar()

        # Actions by type
        actions_by_type_result = await self.db.execute(
            select(AuditLog.action, func.count(AuditLog.id))
            .where(AuditLog.timestamp >= from_date)
            .group_by(AuditLog.action)
            .order_by(func.count(AuditLog.id).desc())
        )
        actions_by_type = dict(actions_by_type_result.fetchall())

        # Actions by entity
        actions_by_entity_result = await self.db.execute(
            select(AuditLog.entity, func.count(AuditLog.id))
            .where(AuditLog.timestamp >= from_date)
            .group_by(AuditLog.entity)
            .order_by(func.count(AuditLog.id).desc())
        )
        actions_by_entity = dict(actions_by_entity_result.fetchall())

        # Daily activity
        daily_activity_result = await self.db.execute(
            select(
                func.date(AuditLog.timestamp).label('date'),
                func.count(AuditLog.id).label('count')
            )
            .where(AuditLog.timestamp >= from_date)
            .group_by(func.date(AuditLog.timestamp))
            .order_by(func.date(AuditLog.timestamp))
        )
        daily_activity = [
            {"date": str(row.date), "count": row.count}
            for row in daily_activity_result.fetchall()
        ]

        # Top active users
        top_active_users_result = await self.db.execute(
            select(
                User.username,
                func.count(AuditLog.id).label('action_count')
            )
            .join(User, AuditLog.user_id == User.id)
            .where(AuditLog.timestamp >= from_date)
            .group_by(User.id, User.username)
            .order_by(func.count(AuditLog.id).desc())
            .limit(10)
        )
        top_active_users = [
            {"username": row.username, "action_count": row.action_count}
            for row in top_active_users_result.fetchall()
        ]

        return {
            "total_actions": total_actions,
            "unique_users": unique_users,
            "actions_by_type": actions_by_type,
            "actions_by_entity": actions_by_entity,
            "daily_activity": daily_activity,
            "top_active_users": top_active_users
        }

    async def cleanup_old_logs(self, days_to_keep: int = 365) -> int:
        """Clean up old audit logs (for maintenance)"""
        cutoff_date = datetime.now() - timedelta(days=days_to_keep)
        
        result = await self.db.execute(
            select(func.count(AuditLog.id))
            .where(AuditLog.timestamp < cutoff_date)
        )
        count_to_delete = result.scalar()

        if count_to_delete > 0:
            await self.db.execute(
                AuditLog.__table__.delete()
                .where(AuditLog.timestamp < cutoff_date)
            )
            await self.db.commit()

        return count_to_delete


def get_audit_log_crud() -> type[AuditLogCRUD]:
    """Factory function for AuditLogCRUD"""
    return AuditLogCRUD
