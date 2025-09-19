from typing import List, Optional, Any, Dict, Tuple, Union
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import selectinload
from ..models.user import User
from ..schemas.user import UserCreate, UserUpdate
from ..core.security import get_password_hash, verify_password


class UserCRUD:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get(self, id: UUID) -> Optional[User]:
        """Get user by ID"""
        result = await self.db.execute(
            select(User).where(User.id == id)
        )
        return result.scalar_one_or_none()

    async def get_by_username(self, username: str) -> Optional[User]:
        """Get user by username"""
        result = await self.db.execute(
            select(User).where(User.username == username)
        )
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> Optional[User]:
        """Get user by email"""
        result = await self.db.execute(
            select(User).where(User.email == email)
        )
        return result.scalar_one_or_none()

    async def get_by_role(self, role: str) -> List[User]:
        """Get users by role"""
        result = await self.db.execute(
            select(User).where(and_(User.role == role, User.is_active == True))
            .order_by(User.first_name, User.last_name)
        )
        return result.scalars().all()

    async def create(self, obj_in: UserCreate) -> User:
        """Create new user"""
        hashed_password = get_password_hash(obj_in.password)
        db_user = User(
            username=obj_in.username,
            email=obj_in.email,
            hashed_password=hashed_password,
            role=obj_in.role,
            first_name=obj_in.first_name,
            last_name=obj_in.last_name,
            is_active=getattr(obj_in, 'is_active', True),
        )
        self.db.add(db_user)
        await self.db.commit()
        await self.db.refresh(db_user)
        return db_user

    async def update(self, db_obj: User, obj_in: Union[UserUpdate, dict]) -> User:
        """Update user"""
        if isinstance(obj_in, dict):
            update_data = obj_in
        else:
            update_data = obj_in.dict(exclude_unset=True)
            
        if "password" in update_data:
            update_data["hashed_password"] = get_password_hash(update_data.pop("password"))
        
        for field, value in update_data.items():
            setattr(db_obj, field, value)

        await self.db.commit()
        await self.db.refresh(db_obj)
        return db_obj

    async def authenticate(self, username_or_email: str, password: str) -> Optional[User]:
        """Authenticate user by username or email"""
        # Try to find user by email first, then by username
        user = await self.get_by_email(username_or_email)
        if not user:
            user = await self.get_by_username(username_or_email)
        
        if not user or not verify_password(password, user.hashed_password):
            return None
        return user

    async def get_multi_with_search(
        self,
        page: int = 1,
        size: int = 20,
        role: Optional[str] = None,
        is_active: Optional[bool] = None,
        search: Optional[str] = None
    ) -> Tuple[List[User], int]:
        """Get multiple users with search and filtering"""
        query = select(User)
        count_query = select(func.count(User.id))

        # Apply filters
        filters = []
        if role:
            filters.append(User.role == role)
        if is_active is not None:
            filters.append(User.is_active == is_active)
        if search:
            search_term = f"%{search}%"
            filters.append(
                or_(
                    User.username.ilike(search_term),
                    User.email.ilike(search_term),
                    User.first_name.ilike(search_term),
                    User.last_name.ilike(search_term)
                )
            )

        if filters:
            query = query.where(and_(*filters))
            count_query = count_query.where(and_(*filters))

        # Get total count
        count_result = await self.db.execute(count_query)
        total = count_result.scalar()

        # Apply pagination and ordering
        query = query.offset((page - 1) * size).limit(size).order_by(User.created_at.desc())

        result = await self.db.execute(query)
        users = result.scalars().all()

        return users, total

    async def set_totp_secret(self, user_id: UUID, secret: str) -> None:
        """Set TOTP secret for user"""
        result = await self.db.execute(
            select(User).where(User.id == user_id)
        )
        user = result.scalar_one_or_none()
        if user:
            user.totp_secret = secret
            await self.db.commit()

    async def enable_2fa(self, user_id: UUID) -> None:
        """Enable 2FA for user"""
        result = await self.db.execute(
            select(User).where(User.id == user_id)
        )
        user = result.scalar_one_or_none()
        if user:
            user.is_2fa_enabled = True
            await self.db.commit()

    async def disable_2fa(self, user_id: UUID) -> None:
        """Disable 2FA for user"""
        result = await self.db.execute(
            select(User).where(User.id == user_id)
        )
        user = result.scalar_one_or_none()
        if user:
            user.is_2fa_enabled = False
            user.totp_secret = None
            await self.db.commit()


def get_user_crud() -> type[UserCRUD]:
    """Factory function for UserCRUD - returns the class"""
    # This returns the class, not an instance
    # The actual db session will be injected when instantiated
    return UserCRUD
