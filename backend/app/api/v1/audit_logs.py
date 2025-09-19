from typing import List, Optional
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from ...api.deps import get_db, require_admin, require_doctor_or_admin
from ...crud.audit_log import get_audit_log_crud
from ...models.user import User
from ...schemas.audit_log import AuditLog as AuditLogSchema
from ...schemas.common import PaginatedResponse

router = APIRouter()


@router.get("/", response_model=PaginatedResponse[AuditLogSchema])
async def get_audit_logs(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(20, ge=1, le=100, description="Page size"),
    user_id: Optional[UUID] = Query(None, description="Filter by user"),
    action: Optional[str] = Query(None, description="Filter by action"),
    entity: Optional[str] = Query(None, description="Filter by entity"),
    entity_id: Optional[str] = Query(None, description="Filter by entity ID"),
    date_from: Optional[date] = Query(None, description="Filter from date"),
    date_to: Optional[date] = Query(None, description="Filter to date"),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get paginated audit logs (admin only)"""
    audit_log_crud_class = get_audit_log_crud()
    audit_log_crud = audit_log_crud_class(db)
    
    logs, total = await audit_log_crud.get_multi_with_filters(

        page=page,
        size=size,
        user_id=user_id,
        action=action,
        entity=entity,
        entity_id=entity_id,
        date_from=date_from,
        date_to=date_to
    )
    
    pages = (total + size - 1) // size
    
    return PaginatedResponse(
        items=logs,
        total=total,
        page=page,
        size=size,
        pages=pages
    )


@router.get("/{log_id}", response_model=AuditLogSchema)
async def get_audit_log(
    log_id: UUID,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get specific audit log (admin only)"""
    audit_log_crud_class = get_audit_log_crud()
    audit_log_crud = audit_log_crud_class(db)
    log = await audit_log_crud.get(id=log_id)
    
    if not log:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audit log not found"
        )
    
    return log


@router.get("/user/{user_id}/logs", response_model=PaginatedResponse[AuditLogSchema])
async def get_user_audit_logs(
    user_id: UUID,
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(20, ge=1, le=100, description="Page size"),
    action: Optional[str] = Query(None, description="Filter by action"),
    date_from: Optional[date] = Query(None, description="Filter from date"),
    date_to: Optional[date] = Query(None, description="Filter to date"),
    current_user: User = Depends(require_doctor_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get audit logs for specific user (admin or doctor only)"""
    audit_log_crud_class = get_audit_log_crud()
    audit_log_crud = audit_log_crud_class(db)
    
    logs, total = await audit_log_crud.get_user_logs(

        user_id=user_id,
        page=page,
        size=size,
        action=action,
        date_from=date_from,
        date_to=date_to
    )
    
    pages = (total + size - 1) // size
    
    return PaginatedResponse(
        items=logs,
        total=total,
        page=page,
        size=size,
        pages=pages
    )


@router.get("/entity/{entity}/logs", response_model=PaginatedResponse[AuditLogSchema])
async def get_entity_audit_logs(
    entity: str,
    entity_id: Optional[str] = Query(None, description="Specific entity ID"),
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(20, ge=1, le=100, description="Page size"),
    action: Optional[str] = Query(None, description="Filter by action"),
    date_from: Optional[date] = Query(None, description="Filter from date"),
    date_to: Optional[date] = Query(None, description="Filter to date"),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get audit logs for specific entity type (admin only)"""
    audit_log_crud_class = get_audit_log_crud()
    audit_log_crud = audit_log_crud_class(db)
    
    logs, total = await audit_log_crud.get_entity_logs(

        entity=entity,
        entity_id=entity_id,
        page=page,
        size=size,
        action=action,
        date_from=date_from,
        date_to=date_to
    )
    
    pages = (total + size - 1) // size
    
    return PaginatedResponse(
        items=logs,
        total=total,
        page=page,
        size=size,
        pages=pages
    )


@router.get("/stats/summary")
async def get_audit_stats(
    days: int = Query(30, ge=1, le=365, description="Number of days to analyze"),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get audit log statistics (admin only)"""
    audit_log_crud_class = get_audit_log_crud()
    audit_log_crud = audit_log_crud_class(db)
    
    stats = await audit_log_crud.get_audit_stats(days=days)
    
    return {
        "period_days": days,
        "total_actions": stats.get("total_actions", 0),
        "unique_users": stats.get("unique_users", 0),
        "actions_by_type": stats.get("actions_by_type", {}),
        "actions_by_entity": stats.get("actions_by_entity", {}),
        "daily_activity": stats.get("daily_activity", []),
        "top_active_users": stats.get("top_active_users", [])
    }

