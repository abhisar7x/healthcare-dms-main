from typing import List, Optional, Tuple, Union
from uuid import UUID
from datetime import datetime, date
import secrets
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import selectinload
from ..models.appointment import Appointment
from ..models.patient import Patient
from ..models.user import User
from ..schemas.appointment import AppointmentCreate, AppointmentUpdate


class AppointmentCRUD:
    def __init__(self, db: AsyncSession):
        self.db = db

    def _generate_appointment_id(self) -> str:
        """Generate unique appointment ID"""
        return f"A{secrets.randbelow(999999):06d}"

    async def get(self, id: UUID) -> Optional[Appointment]:
        """Get appointment by ID with related data"""
        result = await self.db.execute(
            select(Appointment)
            .options(
                selectinload(Appointment.patient),
                selectinload(Appointment.doctor_user)
            )
            .where(Appointment.id == id)
        )
        return result.scalar_one_or_none()

    async def get_by_appointment_id(self, appointment_id: str) -> Optional[Appointment]:
        """Get appointment by appointment_id"""
        result = await self.db.execute(
            select(Appointment).where(Appointment.appointment_id == appointment_id)
        )
        return result.scalar_one_or_none()

    async def generate_appointment_id(self) -> str:
        """Generate unique appointment ID"""
        appointment_id = self._generate_appointment_id()
        while await self.get_by_appointment_id(appointment_id):
            appointment_id = self._generate_appointment_id()
        return appointment_id

    async def create(self, obj_in: dict) -> Appointment:
        """Create new appointment"""
        db_appointment = Appointment(**obj_in)
        self.db.add(db_appointment)
        await self.db.commit()
        await self.db.refresh(db_appointment)
        return db_appointment

    async def update(self, db_obj: Appointment, obj_in: Union[AppointmentUpdate, dict]) -> Appointment:
        """Update appointment"""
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
        """Delete appointment"""
        result = await self.db.execute(
            select(Appointment).where(Appointment.id == id)
        )
        appointment = result.scalar_one_or_none()
        
        if appointment:
            await self.db.delete(appointment)
            await self.db.commit()

    async def check_time_conflicts(
        self,
        doctor_id: UUID,
        appointment_time: datetime,
        exclude_id: Optional[UUID] = None
    ) -> List[Appointment]:
        """Check for scheduling conflicts"""
        query = select(Appointment).where(
            and_(
                Appointment.doctor_id == doctor_id,
                Appointment.appointment_time == appointment_time,
                Appointment.status.in_(["scheduled", "in-progress"])
            )
        )
        
        if exclude_id:
            query = query.where(Appointment.id != exclude_id)
        
        result = await self.db.execute(query)
        return result.scalars().all()

    async def get_multi_with_filters(
        self,
        page: int = 1,
        size: int = 20,
        doctor_id: Optional[UUID] = None,
        patient_id: Optional[UUID] = None,
        status: Optional[str] = None,
        appointment_type: Optional[str] = None,
        date_from: Optional[date] = None,
        date_to: Optional[date] = None
    ) -> Tuple[List[Appointment], int]:
        """Get multiple appointments with filters"""
        query = select(Appointment).options(
            selectinload(Appointment.patient),
            selectinload(Appointment.doctor_user)
        )
        count_query = select(func.count(Appointment.id))

        # Apply filters
        filters = []
        if doctor_id:
            filters.append(Appointment.doctor_id == doctor_id)
        if patient_id:
            filters.append(Appointment.patient_id == patient_id)
        if status:
            filters.append(Appointment.status == status)
        if appointment_type:
            filters.append(Appointment.appointment_type == appointment_type)
        if date_from:
            filters.append(func.date(Appointment.appointment_time) >= date_from)
        if date_to:
            filters.append(func.date(Appointment.appointment_time) <= date_to)

        if filters:
            query = query.where(and_(*filters))
            count_query = count_query.where(and_(*filters))

        # Get total count
        count_result = await self.db.execute(count_query)
        total = count_result.scalar()

        # Apply pagination and ordering
        query = query.offset((page - 1) * size).limit(size).order_by(Appointment.appointment_time.desc())

        result = await self.db.execute(query)
        appointments = result.scalars().all()

        return appointments, total

    async def get_doctor_schedule(
        self,
        doctor_id: UUID,
        date_from: date,
        date_to: date
    ) -> List[Appointment]:
        """Get doctor's schedule for date range"""
        query = select(Appointment).options(
            selectinload(Appointment.patient)
        ).where(
            and_(
                Appointment.doctor_id == doctor_id,
                func.date(Appointment.appointment_time) >= date_from,
                func.date(Appointment.appointment_time) <= date_to,
                Appointment.status.in_(["scheduled", "in-progress"])
            )
        ).order_by(Appointment.appointment_time)

        result = await self.db.execute(query)
        return result.scalars().all()

    async def get_upcoming_appointments(
        self,
        doctor_id: Optional[UUID] = None,
        patient_id: Optional[UUID] = None,
        days_ahead: int = 7
    ) -> List[Appointment]:
        """Get upcoming appointments"""
        from_date = datetime.now()
        to_date = datetime.now().replace(hour=23, minute=59, second=59)
        
        query = select(Appointment).options(
            selectinload(Appointment.patient),
            selectinload(Appointment.doctor_user)
        ).where(
            and_(
                Appointment.appointment_time >= from_date,
                Appointment.appointment_time <= to_date,
                Appointment.status == "scheduled"
            )
        )

        if doctor_id:
            query = query.where(Appointment.doctor_id == doctor_id)
        if patient_id:
            query = query.where(Appointment.patient_id == patient_id)

        query = query.order_by(Appointment.appointment_time)

        result = await self.db.execute(query)
        return result.scalars().all()


def get_appointment_crud() -> type[AppointmentCRUD]:
    """Factory function for AppointmentCRUD"""
    return AppointmentCRUD
