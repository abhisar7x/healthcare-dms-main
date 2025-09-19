from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from ...api.deps import get_db, get_current_user, get_client_ip, get_user_agent
from ...core.config import settings
from ...core.security import (
    create_access_token,
    verify_totp_token,
    generate_totp_secret,
    generate_totp_uri,
    verify_password
)
from ...crud.user import get_user_crud
from ...models.user import User as UserModel
from ...schemas.auth import UserLogin, UserLoginWith2FA, LoginResponse, TwoFASetup, TwoFAEnable, PasswordChange
from ...schemas.user import User, AccountUpdate
from ...schemas.common import Message
from ...services.audit import AuditService

router = APIRouter()


@router.post("/login", response_model=LoginResponse)
async def login(
    request: Request,
    background_tasks: BackgroundTasks,
    credentials: UserLogin,
    db: AsyncSession = Depends(get_db)
):
    """
    Simple login endpoint - validates credentials and returns either:
    1. Success with access token (if 2FA not enabled)
    2. totp_required=true (if 2FA enabled)
    """
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    user = await user_crud.authenticate(credentials.email, credentials.password)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Inactive user"
        )
    
    # Check if user has 2FA enabled
    if user.is_2fa_enabled and user.totp_secret:
        # User has 2FA enabled - require TOTP
        return LoginResponse(
            success=True,
            totp_required=True,
            message="Two-factor authentication required"
        )
    else:
        # User doesn't have 2FA - generate token and return success
        access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            subject=user.username,
            expires_delta=access_token_expires
        )
        
        # Log successful login
        audit_service = AuditService()
        background_tasks.add_task(
            audit_service.log_user_login,
            user_id=str(user.id),
            username=user.username,
            ip_address=get_client_ip(request),
            user_agent=get_user_agent(request)
        )
        
        return LoginResponse(
            success=True,
            totp_required=False,
            access_token=access_token,
            token_type="bearer",
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            message="Login successful"
        )


@router.post("/login-2fa", response_model=LoginResponse)
async def login_with_2fa(
    request: Request,
    background_tasks: BackgroundTasks,
    credentials: UserLoginWith2FA,
    db: AsyncSession = Depends(get_db)
):
    """
    Login with 2FA - validates credentials AND TOTP code
    """
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    
    # First authenticate user
    user = await user_crud.authenticate(credentials.email, credentials.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Inactive user"
        )
    
    # Check if user has 2FA enabled
    if not (user.is_2fa_enabled and user.totp_secret):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Two-factor authentication is not enabled for this user",
        )
    
    # Verify TOTP token
    if not verify_totp_token(user.totp_secret, credentials.totp_code):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication code",
        )
    
    # Generate access token
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        subject=user.username,
        expires_delta=access_token_expires
    )
    
    # Log successful login
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_user_login,
        user_id=str(user.id),
        username=user.username,
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return LoginResponse(
        success=True,
        totp_required=False,
        access_token=access_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        message="Login successful"
    )


@router.post("/setup-2fa", response_model=TwoFASetup)
async def setup_2fa(
    current_user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Setup 2FA for user"""
    if current_user.is_2fa_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="2FA is already enabled"
        )
    
    # Generate TOTP secret
    secret = generate_totp_secret()
    qr_uri = generate_totp_uri(secret, current_user.email)
    
    # Save secret to user (but don't enable 2FA yet)
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    await user_crud.set_totp_secret(current_user.id, secret)
    
    return TwoFASetup(secret=secret, qr_code_uri=qr_uri)


@router.post("/enable-2fa", response_model=Message)
async def enable_2fa(
    request_data: TwoFAEnable,
    current_user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Enable 2FA after verifying setup"""
    if current_user.is_2fa_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="2FA is already enabled"
        )
    
    if not current_user.totp_secret:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="2FA setup not completed"
        )
    
    # Verify TOTP token
    if not verify_totp_token(current_user.totp_secret, request_data.totp_token):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid 2FA token"
        )
    
    # Enable 2FA
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    await user_crud.enable_2fa(current_user.id)
    
    return Message(message="2FA enabled successfully")


@router.post("/disable-2fa", response_model=Message)
async def disable_2fa(
    current_user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Disable 2FA for user"""
    if not current_user.is_2fa_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="2FA is not enabled"
        )
    
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    await user_crud.disable_2fa(current_user.id)
    
    return Message(message="2FA disabled successfully")


@router.post("/logout", response_model=Message)
async def logout(
    request: Request,
    background_tasks: BackgroundTasks,
    current_user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Logout endpoint"""
    # Log logout
    audit_service = AuditService()
    background_tasks.add_task(
        audit_service.log_user_logout,
        user_id=str(current_user.id),
        username=current_user.username,
        ip_address=get_client_ip(request),
        user_agent=get_user_agent(request)
    )
    
    return Message(message="Successfully logged out")


@router.get("/me", response_model=User)
async def read_users_me(current_user: UserModel = Depends(get_current_user)):
    """Get current user info"""
    return current_user


@router.post("/change-password", response_model=Message)
async def change_password(
    password_change: PasswordChange,
    current_user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Change user password"""
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    
    # Get the current user from database to verify current password
    user = await user_crud.get(current_user.id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Verify current password
    if not verify_password(password_change.current_password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    
    # Update password
    await user_crud.update(user, {"password": password_change.new_password})
    
    return Message(message="Password changed successfully")


@router.put("/update-account", response_model=User)
async def update_account(
    account_update: AccountUpdate,
    current_user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update user account information (first name, last name)"""
    user_crud_class = get_user_crud()
    user_crud = user_crud_class(db)
    
    # Get the current user from database
    user = await user_crud.get(current_user.id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Prepare update data - only include non-None values
    update_data = {}
    if account_update.first_name is not None:
        update_data["first_name"] = account_update.first_name
    if account_update.last_name is not None:
        update_data["last_name"] = account_update.last_name
    
    # Update user information (username is intentionally excluded)
    updated_user = await user_crud.update(user, update_data)
    
    return updated_user
