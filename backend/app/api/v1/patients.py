from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks, Request, Query
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from ...api.deps import (
    get_db, 
    get_current_user, 
    require_any_staff,
    require_doctor_or_admin,
    get_client_ip, 
    get_user_agent
)
from ...crud.patient import get_patient_crud
from ...models.user import User
from ...schemas.patient import PatientCreate, PatientUpdate, Patient as PatientSchema
from ...schemas.common import PaginatedResponse, Message
from ...services.audit import AuditService
from ...services.cache import CacheService
from ...schemas.audit_log import AuditAction, AuditEntity

router = APIRouter()


@router.get("/", response_model=PaginatedResponse[PatientSchema])
async def get_patients(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(20, ge=1, le=100, description="Page size"),
    search: Optional[str] = Query(None, description="Search by name, diagnosis, or medication"),
    created_by: Optional[UUID] = Query(None, description="Filter by creator"),
    created_after: Optional[str] = Query(None, description="Filter by created date (YYYY-MM-DD)"),
    current_user: User = Depends(require_any_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get paginated list of patients with caching"""
    # Create cache key
    cache_key = f"patients_{page}_{size}_{search or ''}_{created_by or ''}_{created_after or ''}"
    
    # Try to get from cache first
    cache_service = CacheService()
    cached_result = await cache_service.get(cache_key)
    if cached_result:
        return cached_result
    
    patient_crud_class = get_patient_crud()
    patient_crud = patient_crud_class(db)
    
    patients, total = await patient_crud.get_multi_with_search(
        page=page,
        size=size,
        search=search,
        created_by=created_by,
        created_after=created_after,
        mask_insurance=current_user.role == "nurse"  # Mask insurance for nurses
    )
    
    pages = (total + size - 1) // size
    
    result = PaginatedResponse(
        items=patients,
        total=total,
        page=page,
        size=size,
        pages=pages
    )
    
    # Cache result for 5 minutes
    await cache_service.set(cache_key, result, expire_minutes=5)
    
    return result


@router.post("/", response_model=PatientSchema)
async def create_patient(
    request: Request,
    background_tasks: BackgroundTasks,
    patient_data: PatientCreate,
    current_user: User = Depends(require_doctor_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Create new patient (doctor/admin only)"""
    patient_crud_class = get_patient_crud()
    patient_crud = patient_crud_class(db)
    
    # Create patient (patient_id will be auto-generated in CRUD)
    patient_dict = patient_data.dict()
    patient_dict["created_by"] = current_user.id
    
    new_patient = await patient_crud.create(obj_in=patient_dict)
    
    # Clear cache
    cache_service = CacheService()
    await cache_service.delete_pattern("patients_*")
    
    # Log patient creation
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.CREATE,
        entity=AuditEntity.PATIENT,
        entity_id=str(new_patient.id),
        details=f"Created patient: {new_patient.first_name} {new_patient.last_name} (ID: {new_patient.patient_id})",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return new_patient


@router.get("/{patient_id}", response_model=PatientSchema)
async def get_patient(
    patient_id: UUID,
    request: Request,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_any_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get patient by ID"""
    patient_crud_class = get_patient_crud()
    patient_crud = patient_crud_class(db)
    patient = await patient_crud.get(
        id=patient_id,
        mask_insurance=current_user.role == "nurse"
    )
    
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found"
        )
    
    # Log patient view
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.VIEW,
        entity=AuditEntity.PATIENT,
        entity_id=str(patient_id),
        details=f"Viewed patient: {patient.first_name} {patient.last_name}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return patient


@router.put("/{patient_id}", response_model=PatientSchema)
async def update_patient(
    patient_id: UUID,
    request: Request,
    background_tasks: BackgroundTasks,
    patient_data: PatientUpdate,
    current_user: User = Depends(require_doctor_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Update patient (doctor/admin only)"""
    patient_crud_class = get_patient_crud()
    patient_crud = patient_crud_class(db)
    
    # Get existing patient
    patient = await patient_crud.get(id=patient_id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found"
        )
    
    # Update patient (patient_id is not updatable)
    updated_patient = await patient_crud.update(db_obj=patient, obj_in=patient_data)
    
    # Clear cache
    cache_service = CacheService()
    await cache_service.delete_pattern("patients_*")
    
    # Log patient update
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.UPDATE,
        entity=AuditEntity.PATIENT,
        entity_id=str(patient_id),
        details=f"Updated patient: {updated_patient.first_name} {updated_patient.last_name}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return updated_patient


@router.delete("/{patient_id}", response_model=Message)
async def delete_patient(
    patient_id: UUID,
    request: Request,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_doctor_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Delete patient (doctor/admin only)"""
    patient_crud_class = get_patient_crud()
    patient_crud = patient_crud_class(db)
    
    # Get existing patient
    patient = await patient_crud.get(id=patient_id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found"
        )
    
    # Check if patient has appointments
    if patient.appointments:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete patient with existing appointments"
        )
    
    # Delete patient
    await patient_crud.remove(id=patient_id)
    
    # Clear cache
    cache_service = CacheService()
    await cache_service.delete_pattern("patients_*")
    
    # Log patient deletion
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.DELETE,
        entity=AuditEntity.PATIENT,
        entity_id=str(patient_id),
        details=f"Deleted patient: {patient.first_name} {patient.last_name}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return Message(message="Patient deleted successfully")


@router.get("/{patient_id}/appointments")
async def get_patient_appointments(
    patient_id: UUID,
    current_user: User = Depends(require_any_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get all appointments for a patient"""
    patient_crud_class = get_patient_crud()
    patient_crud = patient_crud_class(db)
    patient = await patient_crud.get(id=patient_id)
    
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found"
        )
    
    return patient.appointments


@router.post("/search", response_model=List[PatientSchema])
async def search_patients(
    search_query: str,
    limit: int = Query(10, ge=1, le=50, description="Number of results to return"),
    current_user: User = Depends(require_any_staff),
    db: AsyncSession = Depends(get_db)
):
    """Advanced search for patients using full-text search"""
    patient_crud_class = get_patient_crud()
    patient_crud = patient_crud_class(db)
    
    patients = await patient_crud.search_patients(
        search_query=search_query, 
        limit=limit,
        mask_insurance=current_user.role == "nurse"
    )
    
    return patients

