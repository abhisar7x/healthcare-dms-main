from typing import List, Optional, Tuple
from uuid import UUID
from datetime import datetime
import secrets
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import selectinload
from ..models.appointment import Appointment
from ..models.patient import Patient
from ..models.user import User
from ..schemas.appointment import AppointmentCreate, AppointmentUpdate, AppointmentSearchParams


class AppointmentCRUD:
    def __init__(self, db: AsyncSession):
        self.db = db

    def _generate_appointment_id(self) -> str:
        """Generate unique appointment ID"""
        return f"A{secrets.randbelow(999999):06d}"

    async def get_by_id(self, appointment_id: UUID) -> Optional[Appointment]:
        """Get appointment by ID with related data"""
        result = await self.db.execute(
            select(Appointment)
            .options(
                selectinload(Appointment.patient),
                selectinload(Appointment.doctor_user)
            )
            .where(Appointment.id == appointment_id)
        )
        return result.scalar_one_or_none()

    async def get_by_appointment_id(self, appointment_id: str) -> Optional[Appointment]:
        """Get appointment by appointment_id"""
        result = await self.db.execute(
            select(Appointment).where(Appointment.appointment_id == appointment_id)
        )
        return result.scalar_one_or_none()

    async def create(self, appointment_data: AppointmentCreate) -> Appointment:
        """Create new appointment"""
        # Generate unique appointment ID
        appointment_id = self._generate_appointment_id()
        while await self.get_by_appointment_id(appointment_id):
            appointment_id = self._generate_appointment_id()

        db_appointment = Appointment(
            appointment_id=appointment_id,
            **appointment_data.dict()
        )
        self.db.add(db_appointment)
        await self.db.commit()
        await self.db.refresh(db_appointment)
        return db_appointment

    async def update(self, appointment_id: UUID, appointment_data: AppointmentUpdate) -> Optional[Appointment]:
        """Update appointment"""
        db_appointment = await self.get_by_id(appointment_id)
        if not db_appointment:
            return None

        for field, value in appointment_data.dict(exclude_unset=True).items():
            setattr(db_appointment, field, value)

        await self.db.commit()
        await self.db.refresh(db_appointment)
        return db_appointment

    async def delete(self, appointment_id: UUID) -> bool:
        """Delete appointment"""
        db_appointment = await self.get_by_id(appointment_id)
        if not db_appointment:
            return False

        await self.db.delete(db_appointment)
        await self.db.commit()
        return True

    async def search(self, params: AppointmentSearchParams) -> Tuple[List[Appointment], int]:
        """Search appointments with filtering and pagination"""
        query = select(Appointment).options(
            selectinload(Appointment.patient),
            selectinload(Appointment.doctor_user)
        )
        count_query = select(func.count(Appointment.id))

        # Apply filters
        conditions = []

        if params.patient_id:
            conditions.append(Appointment.patient_id == params.patient_id)

        if params.doctor_id:
            conditions.append(Appointment.doctor_id == params.doctor_id)

        if params.status:
            conditions.append(Appointment.status == params.status)

        if params.appointment_type:
            conditions.append(Appointment.appointment_type == params.appointment_type)

        if params.date_from:
            conditions.append(Appointment.appointment_time >= params.date_from)

        if params.date_to:
            conditions.append(Appointment.appointment_time <= params.date_to)

        if conditions:
            query = query.where(and_(*conditions))
            count_query = count_query.where(and_(*conditions))

        # Get total count
        total_result = await self.db.execute(count_query)
        total = total_result.scalar()

        # Apply pagination and ordering
        query = (
            query
            .order_by(Appointment.appointment_time.desc())
            .offset((params.page - 1) * params.size)
            .limit(params.size)
        )

        result = await self.db.execute(query)
        appointments = result.scalars().all()

        return appointments, total

    async def get_doctor_appointments(
        self,
        doctor_id: UUID,
        date_from: Optional[datetime] = None,
        date_to: Optional[datetime] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[Appointment]:
        """Get appointments for a specific doctor"""
        query = select(Appointment).options(
            selectinload(Appointment.patient)
        ).where(Appointment.doctor_id == doctor_id)

        if date_from:
            query = query.where(Appointment.appointment_time >= date_from)
        if date_to:
            query = query.where(Appointment.appointment_time <= date_to)

        query = (
            query
            .order_by(Appointment.appointment_time.asc())
            .offset(skip)
            .limit(limit)
        )

        result = await self.db.execute(query)
        return result.scalars().all()

    async def get_patient_appointments(
        self,
        patient_id: UUID,
        skip: int = 0,
        limit: int = 100
    ) -> List[Appointment]:
        """Get appointments for a specific patient"""
        query = (
            select(Appointment)
            .options(selectinload(Appointment.doctor_user))
            .where(Appointment.patient_id == patient_id)
            .order_by(Appointment.appointment_time.desc())
            .offset(skip)
            .limit(limit)
        )

        result = await self.db.execute(query)
        return result.scalars().all()

    async def check_appointment_conflict(
        self,
        doctor_id: UUID,
        appointment_time: datetime,
        exclude_appointment_id: Optional[UUID] = None
    ) -> bool:
        """Check if doctor has conflicting appointments"""
        query = select(Appointment).where(
            and_(
                Appointment.doctor_id == doctor_id,
                Appointment.appointment_time == appointment_time,
                Appointment.status.in_(["scheduled"])
            )
        )

        if exclude_appointment_id:
            query = query.where(Appointment.id != exclude_appointment_id)

        result = await self.db.execute(query)
        return result.scalar_one_or_none() is not None


def get_appointment_crud(db: AsyncSession) -> AppointmentCRUD:
    return AppointmentCRUD(db)
