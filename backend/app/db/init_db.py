"""
Database initialization and setup utilities
"""

import asyncio
from datetime import date, datetime
from typing import Optional
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
import os
import sys

# Support running both as a module and as a script
try:
    # When executed as a module: `python -m app.db.init_db`
    from .session import AsyncSessionLocal, async_engine
    from .base import Base
    from ..core.config import settings
    from ..core.security import get_password_hash
    from ..models.user import User
    from ..models.patient import Patient
    from ..models.appointment import Appointment
    from ..models.audit_log import AuditLog
except ImportError:  # pragma: no cover
    # When executed directly: `python app/db/init_db.py`
    current_dir = os.path.dirname(__file__)
    app_root = os.path.abspath(os.path.join(current_dir, "..", ".."))
    if app_root not in sys.path:
        sys.path.insert(0, app_root)
    from app.db.session import AsyncSessionLocal, async_engine
    from app.db.base import Base
    from app.core.config import settings
    from app.core.security import get_password_hash
    from app.models.user import User
    from app.models.patient import Patient
    from app.models.appointment import Appointment
    from app.models.audit_log import AuditLog


async def create_tables():
    """Create all database tables"""
    async with async_engine.begin() as conn:
        # Create database schema
        await conn.run_sync(Base.metadata.create_all)
        
        # Create PostgreSQL extensions for full-text search
        try:
            # Enable pg_trgm extension for similarity searches
            await conn.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm;"))
            
            # Create GIN indexes for full-text search on patients
            await conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_patients_fulltext 
                ON patients USING GIN (
                    to_tsvector('english', 
                        COALESCE(first_name, '') || ' ' || 
                        COALESCE(last_name, '') || ' ' || 
                        COALESCE(diagnosis, '') || ' ' || 
                        COALESCE(medication, '')
                    )
                );
            """))
            
            # Create composite indexes for better performance
            await conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_patients_name_dob 
                ON patients (first_name, last_name, date_of_birth);
            """))
            
            await conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_appointments_doctor_time 
                ON appointments (doctor_id, appointment_time);
            """))
            
            await conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_appointments_patient_time 
                ON appointments (patient_id, appointment_time);
            """))
            
            await conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_audit_logs_user_timestamp 
                ON audit_logs (user_id, timestamp DESC);
            """))
            
            await conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_timestamp 
                ON audit_logs (entity, entity_id, timestamp DESC);
            """))
            
        except Exception as e:
            print(f"Warning: Could not create indexes: {e}")


async def create_default_users():
    """Create default admin, doctor, and nurse users for development"""
    async with AsyncSessionLocal() as db:
        # Check if admin user already exists
        result = await db.execute(text("SELECT COUNT(*) FROM users WHERE role = 'admin'"))
        admin_count = result.scalar()
        
        if admin_count == 0:
            # Create default users
            default_users = [
                {
                    "username": "admin",
                    "email": "admin@healthcare.com",
                    "hashed_password": get_password_hash("admin123"),
                    "role": "admin",
                    "first_name": "System",
                    "last_name": "Administrator",
                    "is_active": True,
                    "is_2fa_enabled": False
                }
            ]
            
            for user_data in default_users:
                user = User(**user_data)
                db.add(user)
            
            await db.commit()
            print("Default users created successfully")
        else:
            print("Default users already exist")


async def init_db():
    """Initialize database with tables, indexes, and sample data"""
    print("Initializing database...")
    
    try:
        # Create tables and indexes
        await create_tables()
        print("Database tables and indexes created")
        
        # Create default users
        await create_default_users()
        
        print("Database initialization completed successfully")
        
    except Exception as e:
        print(f"Database initialization failed: {e}")
        raise


if __name__ == "__main__":
    # Run database initialization
    asyncio.run(init_db())
