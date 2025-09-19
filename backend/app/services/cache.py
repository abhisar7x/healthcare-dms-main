import json
from typing import Optional, Any, Dict
from datetime import datetime, timedelta
import redis.asyncio as redis
from ..core.config import settings


class CacheService:
    def __init__(self, redis_client: Optional[redis.Redis] = None):
        self.redis_client = redis_client

    async def connect(self):
        """Connect to Redis"""
        if not self.redis_client:
            self.redis_client = redis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True
            )

    async def disconnect(self):
        """Disconnect from Redis"""
        if self.redis_client:
            await self.redis_client.close()

    async def get(self, key: str) -> Optional[Any]:
        """Get value from cache"""
        if not self.redis_client:
            return None
        
        try:
            value = await self.redis_client.get(key)
            if value:
                return json.loads(value)
        except Exception:
            return None
        return None

    async def set(
        self, 
        key: str, 
        value: Any, 
        expire_minutes: int = 30
    ) -> bool:
        """Set value in cache with expiration"""
        if not self.redis_client:
            return False
        
        try:
            serialized_value = json.dumps(value, default=str)
            await self.redis_client.setex(
                key, 
                timedelta(minutes=expire_minutes), 
                serialized_value
            )
            return True
        except Exception:
            return False

    async def delete(self, key: str) -> bool:
        """Delete key from cache"""
        if not self.redis_client:
            return False
        
        try:
            await self.redis_client.delete(key)
            return True
        except Exception:
            return False

    async def delete_pattern(self, pattern: str) -> bool:
        """Delete keys matching pattern"""
        if not self.redis_client:
            return False
        
        try:
            keys = await self.redis_client.keys(pattern)
            if keys:
                await self.redis_client.delete(*keys)
            return True
        except Exception:
            return False

    def generate_patients_cache_key(
        self, 
        page: int, 
        size: int, 
        search: Optional[str] = None,
        role: Optional[str] = None
    ) -> str:
        """Generate cache key for patients list"""
        key_parts = [f"patients:page:{page}:size:{size}"]
        if search:
            key_parts.append(f"search:{search}")
        if role:
            key_parts.append(f"role:{role}")
        return ":".join(key_parts)

    def generate_appointments_cache_key(
        self,
        doctor_id: Optional[str] = None,
        page: int = 1,
        size: int = 20
    ) -> str:
        """Generate cache key for appointments list"""
        if doctor_id:
            return f"appointments:doctor:{doctor_id}:page:{page}:size:{size}"
        return f"appointments:all:page:{page}:size:{size}"

    def generate_user_cache_key(self, user_id: str) -> str:
        """Generate cache key for user data"""
        return f"user:{user_id}"

    def generate_patient_cache_key(self, patient_id: str) -> str:
        """Generate cache key for patient data"""
        return f"patient:{patient_id}"

    def generate_appointment_cache_key(self, appointment_id: str) -> str:
        """Generate cache key for appointment data"""
        return f"appointment:{appointment_id}"

    async def invalidate_patient_caches(self, patient_id: Optional[str] = None):
        """Invalidate patient-related caches"""
        patterns = ["patients:*"]
        if patient_id:
            patterns.append(f"patient:{patient_id}")
        
        for pattern in patterns:
            await self.delete_pattern(pattern)

    async def invalidate_appointment_caches(
        self, 
        appointment_id: Optional[str] = None,
        doctor_id: Optional[str] = None
    ):
        """Invalidate appointment-related caches"""
        patterns = ["appointments:*"]
        if appointment_id:
            patterns.append(f"appointment:{appointment_id}")
        if doctor_id:
            patterns.append(f"appointments:doctor:{doctor_id}:*")
        
        for pattern in patterns:
            await self.delete_pattern(pattern)

    async def invalidate_user_caches(self, user_id: Optional[str] = None):
        """Invalidate user-related caches"""
        patterns = ["users:*"]
        if user_id:
            patterns.append(f"user:{user_id}")
        
        for pattern in patterns:
            await self.delete_pattern(pattern)


# Global cache service instance
cache_service = CacheService()
