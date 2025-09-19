from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, EmailStr, validator
from enum import Enum


class UserRole(str, Enum):
    ADMIN = "admin"
    DOCTOR = "doctor"
    NURSE = "nurse"


class UserBase(BaseModel):
    username: str
    email: EmailStr
    role: UserRole
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    is_active: bool = True


class UserCreate(UserBase):
    password: str
    
    @validator('password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        return v


class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[EmailStr] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    is_active: Optional[bool] = None
    is_2fa_enabled: Optional[bool] = None


class UserInDB(UserBase):
    id: UUID
    hashed_password: str
    totp_secret: Optional[str] = None
    is_2fa_enabled: bool = False
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class User(UserBase):
    id: UUID
    is_2fa_enabled: bool = False
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserTwoFA(BaseModel):
    email: EmailStr
    totp_token: str


class UserTwoFAWithSession(BaseModel):
    email: EmailStr
    totp_token: str
    session_id: Optional[str] = None


class TwoFASetup(BaseModel):
    secret: str
    qr_code_uri: str


class TwoFAEnable(BaseModel):
    totp_token: str
    
    @validator('totp_token')
    def validate_totp_token(cls, v):
        if not v or len(v) != 6:
            raise ValueError('TOTP token must be 6 digits')
        if not v.isdigit():
            raise ValueError('TOTP token must contain only digits')
        return v


class PasswordChange(BaseModel):
    current_password: str
    new_password: str
    
    @validator('new_password')
    def validate_new_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        return v


class AccountUpdate(BaseModel):
    """Schema for updating account information (excluding username)"""
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    
    @validator('first_name')
    def validate_first_name(cls, v):
        if v is not None:
            if len(v.strip()) < 2:
                raise ValueError('First name must be at least 2 characters long')
            if len(v.strip()) > 30:
                raise ValueError('First name must not be longer than 30 characters')
        return v.strip() if v else v
    
    @validator('last_name')
    def validate_last_name(cls, v):
        if v is not None:
            if len(v.strip()) < 2:
                raise ValueError('Last name must be at least 2 characters long')
            if len(v.strip()) > 30:
                raise ValueError('Last name must not be longer than 30 characters')
        return v.strip() if v else v
