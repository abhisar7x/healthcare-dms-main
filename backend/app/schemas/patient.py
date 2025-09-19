from datetime import datetime, date
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, EmailStr, validator


class PatientBase(BaseModel):
    first_name: str
    last_name: str
    date_of_birth: date
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    diagnosis: str
    medication: str
    insurance_info: str
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relationship: Optional[str] = None


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    diagnosis: Optional[str] = None
    medication: Optional[str] = None
    insurance_info: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relationship: Optional[str] = None


class Patient(PatientBase):
    id: UUID
    patient_id: str
    created_by: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PatientMasked(BaseModel):
    """Patient schema with sensitive data masked for certain roles"""
    id: UUID
    patient_id: str
    first_name: str
    last_name: str
    date_of_birth: date
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    diagnosis: str
    medication: str
    insurance_info: str  # Will be masked based on role
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relationship: Optional[str] = None
    created_by: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PatientSearchParams(BaseModel):
    search: Optional[str] = None
    diagnosis: Optional[str] = None
    medication: Optional[str] = None
    created_by: Optional[UUID] = None
    page: int = 1
    size: int = 20
