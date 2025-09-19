from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks, Request, Query
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from ...api.deps import (
    get_db, 
    get_current_user, 
    require_admin, 
    require_doctor_or_admin,
    require_any_staff,
    get_client_ip, 
    get_user_agent
)
from ...crud.user import get_user_crud
from ...models.user import User
from ...schemas.user import UserCreate, UserUpdate, UserInDB
from ...schemas.common import PaginatedResponse, Message
from ...services.audit import AuditService
from ...schemas.audit_log import AuditAction, AuditEntity

router = APIRouter()


@router.get("/", response_model=PaginatedResponse[UserInDB])
async def get_users(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(20, ge=1, le=100, description="Page size"),
    role: Optional[str] = Query(None, description="Filter by role"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    search: Optional[str] = Query(None, description="Search by username, email, or name"),
    current_user: User = Depends(require_any_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get paginated list of users (admin only)"""
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    
    users, total = await user_crud.get_multi_with_search(
        page=page,
        size=size,
        role=role,
        is_active=is_active,
        search=search
    )
    
    pages = (total + size - 1) // size
    
    return PaginatedResponse(
        items=users,
        total=total,
        page=page,
        size=size,
        pages=pages
    )


@router.post("/", response_model=UserInDB)
async def create_user(
    request: Request,
    background_tasks: BackgroundTasks,
    user_data: UserCreate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Create new user (admin only)"""
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    
    # Check if username or email already exists
    existing_user = await user_crud.get_by_username(username=user_data.username)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )
    
    existing_user = await user_crud.get_by_email(email=user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create user
    new_user = await user_crud.create(obj_in=user_data)
    
    # Log user creation
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.CREATE,
        entity=AuditEntity.USER,
        entity_id=str(new_user.id),
        details=f"Created user: {new_user.username} with role: {new_user.role}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return new_user


@router.get("/doctors", response_model=List[UserInDB])
async def get_doctors(
    current_user: User = Depends(require_doctor_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get list of doctors (for appointment scheduling)"""
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    doctors = await user_crud.get_by_role(role="doctor")
    return doctors


@router.get("/{user_id}", response_model=UserInDB)
async def get_user(
    user_id: UUID,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Get user by ID (admin only)"""
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    user = await user_crud.get(id=user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return user


@router.put("/{user_id}", response_model=UserInDB)
async def update_user(
    user_id: UUID,
    request: Request,
    background_tasks: BackgroundTasks,
    user_data: UserUpdate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Update user (admin only)"""
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    
    # Get existing user
    user = await user_crud.get(id=user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Check for unique constraints if email/username is being updated
    if user_data.email and user_data.email != user.email:
        existing_user = await user_crud.get_by_email(email=user_data.email)
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
    
    if user_data.username and user_data.username != user.username:
        existing_user = await user_crud.get_by_username(username=user_data.username)
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already registered"
            )
    
    # Update user
    updated_user = await user_crud.update(db_obj=user, obj_in=user_data)
    
    # Log user update
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.UPDATE,
        entity=AuditEntity.USER,
        entity_id=str(user_id),
        details=f"Updated user: {updated_user.username}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return updated_user


@router.delete("/{user_id}", response_model=Message)
async def delete_user(
    user_id: UUID,
    request: Request,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Delete user (admin only)"""
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    
    # Get existing user
    user = await user_crud.get(id=user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Prevent deleting self
    if user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete yourself"
        )
    
    # Soft delete (deactivate) instead of hard delete
    await user_crud.update(db_obj=user, obj_in={"is_active": False})
    
    # Log user deletion
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.DELETE,
        entity=AuditEntity.USER,
        entity_id=str(user_id),
        details=f"Deactivated user: {user.username}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return Message(message="User deactivated successfully")


@router.post("/{user_id}/activate", response_model=Message)
async def activate_user(
    user_id: UUID,
    request: Request,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Activate user (admin only)"""
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    
    # Get existing user
    user = await user_crud.get(id=user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Activate user
    await user_crud.update(db_obj=user, obj_in={"is_active": True})
    
    # Log user activation
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.ACTIVATE,
        entity=AuditEntity.USER,
        entity_id=str(user_id),
        details=f"Activated user: {user.username}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return Message(message="User activated successfully")

