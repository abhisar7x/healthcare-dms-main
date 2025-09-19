from typing import List, Optional, Tuple, Union
from uuid import UUID
from datetime import datetime, date
import secrets
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, text
from sqlalchemy.orm import selectinload
from ..models.patient import Patient
from ..models.user import User
from ..schemas.patient import PatientCreate, PatientUpdate


class PatientCRUD:
    def __init__(self, db: AsyncSession):
        self.db = db

    def _generate_patient_id(self) -> str:
        """Generate unique patient ID"""
        return f"P{secrets.randbelow(999999):06d}"

    async def get(self, id: UUID, mask_insurance: bool = False) -> Optional[Patient]:
        """Get patient by ID with optional insurance masking"""
        result = await self.db.execute(
            select(Patient)
            .options(selectinload(Patient.created_by_user))
            .where(Patient.id == id)
        )
        patient = result.scalar_one_or_none()
        
        if patient and mask_insurance:
            # Mask insurance info for nurses
            patient.insurance_info = "***MASKED***"
        
        return patient

    async def get_by_patient_id(self, patient_id: str) -> Optional[Patient]:
        """Get patient by patient_id"""
        result = await self.db.execute(
            select(Patient).where(Patient.patient_id == patient_id)
        )
        return result.scalar_one_or_none()

    async def create(self, obj_in: dict) -> Patient:
        """Create new patient"""
        # Generate unique patient ID if not provided
        if "patient_id" not in obj_in:
            patient_id = self._generate_patient_id()
            while await self.get_by_patient_id(patient_id):
                patient_id = self._generate_patient_id()
            obj_in["patient_id"] = patient_id

        db_patient = Patient(**obj_in)
        self.db.add(db_patient)
        await self.db.commit()
        await self.db.refresh(db_patient)
        return db_patient

    async def update(self, db_obj: Patient, obj_in: Union[PatientUpdate, dict]) -> Patient:
        """Update patient"""
        if isinstance(obj_in, dict):
            update_data = obj_in
        else:
            update_data = obj_in.dict(exclude_unset=True)
        
        for field, value in update_data.items():
            setattr(db_obj, field, value)

        await self.db.commit()
        await self.db.refresh(db_obj)
        return db_obj

    async def remove(self, id: UUID) -> None:
        """Delete patient"""
        result = await self.db.execute(
            select(Patient).where(Patient.id == id)
        )
        patient = result.scalar_one_or_none()
        
        if patient:
            await self.db.delete(patient)
            await self.db.commit()

    async def get_multi_with_search(
        self,
        page: int = 1,
        size: int = 20,
        search: Optional[str] = None,
        created_by: Optional[UUID] = None,
        created_after: Optional[str] = None,
        mask_insurance: bool = False
    ) -> Tuple[List[Patient], int]:
        """Get multiple patients with search and filtering"""
        query = select(Patient).options(selectinload(Patient.created_by_user))
        count_query = select(func.count(Patient.id))

        # Apply filters
        filters = []
        if created_by:
            filters.append(Patient.created_by == created_by)
        if created_after:
            try:
                date_filter = datetime.strptime(created_after, "%Y-%m-%d").date()
                filters.append(Patient.created_at >= date_filter)
            except ValueError:
                pass  # Invalid date format, ignore filter
        
        if search:
            search_term = f"%{search}%"
            filters.append(
                or_(
                    Patient.first_name.ilike(search_term),
                    Patient.last_name.ilike(search_term),
                    Patient.diagnosis.ilike(search_term),
                    Patient.medication.ilike(search_term),
                    Patient.patient_id.ilike(search_term)
                )
            )

        if filters:
            query = query.where(and_(*filters))
            count_query = count_query.where(and_(*filters))

        # Get total count
        count_result = await self.db.execute(count_query)
        total = count_result.scalar()

        # Apply pagination and ordering
        query = query.offset((page - 1) * size).limit(size).order_by(Patient.created_at.desc())

        result = await self.db.execute(query)
        patients = result.scalars().all()

        # Mask insurance info if requested
        if mask_insurance:
            for patient in patients:
                patient.insurance_info = "***MASKED***"

        return patients, total

    async def search_patients(
        self,
        search_query: str,
        limit: int = 10,
        mask_insurance: bool = False
    ) -> List[Patient]:
        """Advanced search using full-text capabilities"""
        search_term = f"%{search_query}%"
        
        # Use PostgreSQL's full-text search if available, fallback to ILIKE
        try:
            # Try using GIN index for full-text search
            query = select(Patient).where(
                or_(
                    Patient.first_name.ilike(search_term),
                    Patient.last_name.ilike(search_term),
                    Patient.diagnosis.ilike(search_term),
                    Patient.medication.ilike(search_term),
                    Patient.patient_id.ilike(search_term)
                )
            ).limit(limit).order_by(
                func.greatest(
                    func.similarity(Patient.first_name, search_query),
                    func.similarity(Patient.last_name, search_query),
                    func.similarity(Patient.diagnosis, search_query),
                    func.similarity(Patient.medication, search_query)
                ).desc()
            )
        except:
            # Fallback to simple ILIKE search
            query = select(Patient).where(
                or_(
                    Patient.first_name.ilike(search_term),
                    Patient.last_name.ilike(search_term),
                    Patient.diagnosis.ilike(search_term),
                    Patient.medication.ilike(search_term),
                    Patient.patient_id.ilike(search_term)
                )
            ).limit(limit)

        result = await self.db.execute(query)
        patients = result.scalars().all()

        # Mask insurance info if requested
        if mask_insurance:
            for patient in patients:
                patient.insurance_info = "***MASKED***"

        return patients


def get_patient_crud() -> type[PatientCRUD]:
    """Factory function for PatientCRUD"""
    return PatientCRUD
