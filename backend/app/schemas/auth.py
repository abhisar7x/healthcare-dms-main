from pydantic import BaseModel, EmailStr


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserLoginWith2FA(BaseModel):
    email: EmailStr
    password: str
    totp_code: str


class LoginResponse(BaseModel):
    success: bool
    totp_required: bool = False
    access_token: str = None
    token_type: str = "bearer"
    expires_in: int = None
    message: str = None


class TwoFASetup(BaseModel):
    secret: str
    qr_code_uri: str


class TwoFAEnable(BaseModel):
    totp_token: str


class Token(BaseModel):
    access_token: str
    token_type: str
    expires_in: int


class PasswordChange(BaseModel):
    current_password: str
    new_password: str
