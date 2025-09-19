import asyncio
from contextlib import asynccontextmanager
from typing import Any, Dict

import redis.asyncio as redis
import structlog
import uvicorn
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

from app.api.v1 import auth, users, patients, appointments, audit_logs
from app.core.config import settings
from app.core.logging import logger
from app.db.session import AsyncSessionLocal, async_engine
from app.services.cache import CacheService
from app.services.audit import AuditService


# Global cache service instance
cache_service: CacheService = None
audit_service: AuditService = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler for startup and shutdown events."""
    # Startup
    logger.info("Starting Healthcare DMS API", version="1.0.0")
    
    try:
        # Initialize Redis connection
        redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
        await redis_client.ping()
        logger.info("Redis connection established")
        
        # Initialize global services
        global cache_service, audit_service
        cache_service = CacheService(redis_client)
        audit_service = AuditService()
        
        # Store services in app state
        app.state.cache = cache_service
        app.state.audit = audit_service
        app.state.redis = redis_client
        
        # Test database connection
        async with AsyncSessionLocal() as session:
            await session.execute(text("SELECT 1"))
        logger.info("Database connection established")
        
        logger.info("Healthcare DMS API startup complete")
        
    except Exception as e:
        logger.error("Failed to start application", error=str(e))
        raise
    
    yield  # Application runs here
    
    # Shutdown
    logger.info("Shutting down Healthcare DMS API")
    try:
        if hasattr(app.state, 'redis'):
            await app.state.redis.close()
        await async_engine.dispose()
        logger.info("Healthcare DMS API shutdown complete")
    except Exception as e:
        logger.error("Error during shutdown", error=str(e))


# Create FastAPI application
app = FastAPI(
    title=settings.PROJECT_NAME,
    description=__doc__,
    version="1.0.0",
    docs_url="/docs" if settings.ENVIRONMENT == "development" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT == "development" else None,
    lifespan=lifespan,
)

# Add middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-2FA-Required", "X-2FA-Token"],  # Expose custom headers to frontend
)

# Add trusted host middleware for production
if settings.ENVIRONMENT == "production":
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["healthcareapi.com", "*.healthcareapi.com"]
    )


# Global exception handlers
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Handle HTTP exceptions with structured logging."""
    logger.warning(
        "HTTP exception occurred",
        path=request.url.path,
        method=request.method,
        status_code=exc.status_code,
        detail=exc.detail
    )
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """Handle unexpected exceptions."""
    logger.error(
        "Unexpected error occurred",
        path=request.url.path,
        method=request.method,
        error=str(exc),
        exc_info=True
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Internal server error"}
    )


# Health check endpoint
@app.get("/health")
async def health_check() -> Dict[str, Any]:
    """Health check endpoint for monitoring."""
    try:
        # Check database
        async with AsyncSessionLocal() as session:
            await session.execute(text("SELECT 1"))

        # Check Redis
        if hasattr(app.state, 'redis'):
            await app.state.redis.ping()
        
        return {
            "status": "healthy",
            "timestamp": "2025-01-06T00:00:00Z",
            "version": "1.0.0",
            "environment": settings.ENVIRONMENT,
            "services": {
                "database": "healthy",
                "redis": "healthy" if hasattr(app.state, 'redis') else "unavailable"
            }
        }
    except Exception as e:
        logger.error("Health check failed", error=str(e))
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "unhealthy",
                "timestamp": "2025-01-06T00:00:00Z",
                "version": "1.0.0",
                "error": str(e)
            }
        )


# Include API routers
app.include_router(
    auth.router,
    prefix=f"{settings.API_V1_STR}/auth",
    tags=["authentication"]
)

app.include_router(
    users.router,
    prefix=f"{settings.API_V1_STR}/users",
    tags=["users"]
)

app.include_router(
    patients.router,
    prefix=f"{settings.API_V1_STR}/patients",
    tags=["patients"]
)

app.include_router(
    appointments.router,
    prefix=f"{settings.API_V1_STR}/appointments",
    tags=["appointments"]
)

app.include_router(
    audit_logs.router,
    prefix=f"{settings.API_V1_STR}/audit-logs",
    tags=["audit-logs"]
)


# Root endpoint
@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "message": "Healthcare Data Management System API",
        "version": "1.0.0",
        "docs": "/docs" if settings.ENVIRONMENT == "development" else None,
        "health": "/health"
    }


if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.ENVIRONMENT == "development",
        log_level=settings.LOG_LEVEL.lower(),
        access_log=True,
    )
