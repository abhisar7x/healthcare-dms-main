from typing import List, Optional
from datetime import datetime, date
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
from ...crud.appointment import get_appointment_crud
from ...crud.patient import get_patient_crud
from ...crud.user import get_user_crud
from ...models.user import User
from ...schemas.appointment import AppointmentCreate, AppointmentUpdate, Appointment as AppointmentSchema
from ...schemas.common import PaginatedResponse, Message
from ...services.audit import AuditService
from ...services.cache import CacheService
from ...schemas.audit_log import AuditAction, AuditEntity

router = APIRouter()


@router.get("/", response_model=PaginatedResponse[AppointmentSchema])
async def get_appointments(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(20, ge=1, le=100, description="Page size"),
    doctor_id: Optional[UUID] = Query(None, description="Filter by doctor"),
    patient_id: Optional[UUID] = Query(None, description="Filter by patient"),
    status: Optional[str] = Query(None, description="Filter by status"),
    appointment_type: Optional[str] = Query(None, description="Filter by appointment type"),
    date_from: Optional[date] = Query(None, description="Filter from date"),
    date_to: Optional[date] = Query(None, description="Filter to date"),
    current_user: User = Depends(require_any_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get paginated list of appointments with role-based filtering"""
    
    # If user is a doctor, only show their appointments
    if current_user.role == "doctor":
        doctor_id = current_user.id
    
    # Create cache key
    cache_key = f"appointments_{current_user.role}_{doctor_id or ''}_{page}_{size}_{patient_id or ''}_{status or ''}_{appointment_type or ''}_{date_from or ''}_{date_to or ''}"
    
    # Try to get from cache first
    cache_service = CacheService()
    cached_result = await cache_service.get(cache_key)
    if cached_result:
        return cached_result
    
    appointment_crud_class = get_appointment_crud()
    appointment_crud = appointment_crud_class(db)
    
    appointments, total = await appointment_crud.get_multi_with_filters(

        page=page,
        size=size,
        doctor_id=doctor_id,
        patient_id=patient_id,
        status=status,
        appointment_type=appointment_type,
        date_from=date_from,
        date_to=date_to
    )
    
    pages = (total + size - 1) // size
    
    result = PaginatedResponse(
        items=appointments,
        total=total,
        page=page,
        size=size,
        pages=pages
    )
    
    # Cache result for 2 minutes (shorter because appointments change frequently)
    await cache_service.set(cache_key, result, expire_minutes=2)
    
    return result


@router.post("/", response_model=AppointmentSchema)
async def create_appointment(
    request: Request,
    background_tasks: BackgroundTasks,
    appointment_data: AppointmentCreate,
    # Reads the JSON body.
# Parses it into Python types according to AppointmentCreate
    current_user: User = Depends(require_doctor_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Create new appointment (doctor/admin only)"""
    appointment_crud_class = get_appointment_crud()
    appointment_crud = appointment_crud_class(db)
    patient_crud_class = get_patient_crud()
    patient_crud = patient_crud_class(db)
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    
    # Validate patient exists
    patient = await patient_crud.get(id=appointment_data.patient_id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found"
        )
    
    # Validate doctor exists
    doctor = await user_crud.get(id=appointment_data.doctor_id)
    if not doctor or doctor.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor not found"
        )
    
    # Check for scheduling conflicts
    conflicts = await appointment_crud.check_time_conflicts(

        doctor_id=appointment_data.doctor_id,
        appointment_time=appointment_data.appointment_time,
        exclude_id=None
    )
    
    if conflicts:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Doctor has another appointment at this time"
        )
    
    # Generate appointment ID
    appointment_id = await appointment_crud.generate_appointment_id()
    appointment_dict = appointment_data.dict()
    appointment_dict["appointment_id"] = appointment_id
    
    # Create appointment
    new_appointment = await appointment_crud.create(obj_in=appointment_dict)
    
    # Clear cache
    cache_service = CacheService()
    await cache_service.delete_pattern("appointments_*")
    await cache_service.delete_pattern("doctor_appointments_*")
    
    # Log appointment creation
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.CREATE,
        entity=AuditEntity.APPOINTMENT,
        entity_id=str(new_appointment.id),
        details=f"Created appointment for patient {patient.first_name} {patient.last_name} with Dr. {doctor.first_name} {doctor.last_name}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return new_appointment


@router.get("/{appointment_id}", response_model=AppointmentSchema)
async def get_appointment(
    appointment_id: UUID,
    request: Request,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_any_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get appointment by ID"""
    appointment_crud_class = get_appointment_crud()
    appointment_crud = appointment_crud_class(db)
    appointment = await appointment_crud.get(id=appointment_id)
    
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found"
        )
    
    # Check if doctor can only view their own appointments
    if current_user.role == "doctor" and appointment.doctor_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only view your own appointments"
        )
    
    # Log appointment view
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.VIEW,
        entity=AuditEntity.APPOINTMENT,
        entity_id=str(appointment_id),
        details=f"Viewed appointment {appointment.appointment_id}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return appointment


@router.put("/{appointment_id}", response_model=AppointmentSchema)
async def update_appointment(
    appointment_id: UUID,
    request: Request,
    background_tasks: BackgroundTasks,
    appointment_data: AppointmentUpdate,
    current_user: User = Depends(require_doctor_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Update appointment (doctor/admin only)"""
    appointment_crud_class = get_appointment_crud()
    appointment_crud = appointment_crud_class(db)
    
    # Get existing appointment
    appointment = await appointment_crud.get(id=appointment_id)
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found"
        )
    
    # Check if doctor can only update their own appointments
    if current_user.role == "doctor" and appointment.doctor_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only update your own appointments"
        )
    
    # Check for scheduling conflicts if time or doctor is being changed
    if (appointment_data.appointment_time and appointment_data.appointment_time != appointment.appointment_time) or \
       (appointment_data.doctor_id and appointment_data.doctor_id != appointment.doctor_id):
        
        # Use the new values if they're being changed, otherwise use the existing ones
        doctor_id_for_check = appointment_data.doctor_id if appointment_data.doctor_id else appointment.doctor_id
        time_for_check = appointment_data.appointment_time if appointment_data.appointment_time else appointment.appointment_time
        
        conflicts = await appointment_crud.check_time_conflicts(
            doctor_id=doctor_id_for_check,
            appointment_time=time_for_check,
            exclude_id=appointment_id
        )
        
        if conflicts:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Doctor has another appointment at this time"
            )
    
    # Update appointment
    updated_appointment = await appointment_crud.update(db_obj=appointment, obj_in=appointment_data)
    
    # Clear cache
    cache_service = CacheService()
    await cache_service.delete_pattern("appointments_*")
    await cache_service.delete_pattern("doctor_appointments_*")
    
    # Log appointment update
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.UPDATE,
        entity=AuditEntity.APPOINTMENT,
        entity_id=str(appointment_id),
        details=f"Updated appointment {appointment.appointment_id}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return updated_appointment


@router.patch("/{appointment_id}/status", response_model=AppointmentSchema)
async def update_appointment_status(
    appointment_id: UUID,
    request: Request,
    background_tasks: BackgroundTasks,
    status: str,
    notes: Optional[str] = None,
    current_user: User = Depends(require_doctor_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Update appointment status (doctor/admin only)"""
    valid_statuses = ["scheduled", "in-progress", "completed", "cancelled", "no-show"]
    
    if status not in valid_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status. Must be one of: {valid_statuses}"
        )
    
    appointment_crud_class = get_appointment_crud()
    appointment_crud = appointment_crud_class(db)
    
    # Get existing appointment
    appointment = await appointment_crud.get(id=appointment_id)
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found"
        )
    
    # Check if doctor can only update their own appointments
    if current_user.role == "doctor" and appointment.doctor_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only update your own appointments"
        )
    
    # Update appointment status
    update_data = {"status": status}
    if notes:
        update_data["notes"] = notes
    
    updated_appointment = await appointment_crud.update(db_obj=appointment, obj_in=update_data)
    
    # Clear cache
    cache_service = CacheService()
    await cache_service.delete_pattern("appointments_*")
    await cache_service.delete_pattern("doctor_appointments_*")
    
    # Log status update
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.UPDATE,
        entity=AuditEntity.APPOINTMENT,
        entity_id=str(appointment_id),
        details=f"Updated appointment {appointment.appointment_id} status to {status}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return updated_appointment


@router.delete("/{appointment_id}", response_model=Message)
async def delete_appointment(
    appointment_id: UUID,
    request: Request,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_doctor_or_admin),
    db: AsyncSession = Depends(get_db)
):
    """Delete appointment (doctor/admin only)"""
    appointment_crud_class = get_appointment_crud()
    appointment_crud = appointment_crud_class(db)
    
    # Get existing appointment
    appointment = await appointment_crud.get(id=appointment_id)
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found"
        )
    
    # Check if doctor can only delete their own appointments
    if current_user.role == "doctor" and appointment.doctor_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only delete your own appointments"
        )
    
    # Don't allow deletion of completed appointments
    if appointment.status == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete completed appointments"
        )
    
    # Delete appointment
    await appointment_crud.remove(id=appointment_id)
    
    # Clear cache
    cache_service = CacheService()
    await cache_service.delete_pattern("appointments_*")
    await cache_service.delete_pattern("doctor_appointments_*")
    
    # Log appointment deletion
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_action,
        user_id=str(current_user.id),
        action=AuditAction.DELETE,
        entity=AuditEntity.APPOINTMENT,
        entity_id=str(appointment_id),
        details=f"Deleted appointment {appointment.appointment_id}",
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return Message(message="Appointment deleted successfully")


@router.get("/doctor/{doctor_id}/schedule")
async def get_doctor_schedule(
    doctor_id: UUID,
    date_from: date = Query(..., description="Start date"),
    date_to: date = Query(..., description="End date"),
    current_user: User = Depends(require_any_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get doctor's schedule for date range"""
    
    # Doctors can only view their own schedule
    if current_user.role == "doctor" and doctor_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only view your own schedule"
        )
    
    # Create cache key
    cache_key = f"doctor_appointments_{doctor_id}_{date_from}_{date_to}"
    
    # Try to get from cache first
    cache_service = CacheService()
    cached_result = await cache_service.get(cache_key)
    if cached_result:
        return cached_result
    
    appointment_crud_class = get_appointment_crud()
    appointment_crud = appointment_crud_class(db)
    appointments = await appointment_crud.get_doctor_schedule(

        doctor_id=doctor_id,
        date_from=date_from,
        date_to=date_to
    )
    
    # Cache result for 5 minutes
    await cache_service.set(cache_key, appointments, expire_minutes=5)
    
    return appointments

