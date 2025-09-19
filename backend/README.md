# Healthcare Data Management System - Backend

A secure, scalable FastAPI backend system for healthcare data management supporting millions of patient records and thousands of concurrent users.

## 🏗️ Architecture Overview

This backend system is built with a modern, async-first architecture designed for production-scale healthcare applications:

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Client Apps   │    │     FastAPI      │    │   PostgreSQL    │
│   (Frontend)    │───▶│   Application    │───▶│   Primary DB    │
└─────────────────┘    │                  │    └─────────────────┘
                       │  - JWT Auth      │             │
┌─────────────────┐    │  - 2FA (TOTP)    │    ┌─────────────────┐
│     Redis       │◀───│  - RBAC          │    │    Alembic      │
│   (Caching)     │    │  - Audit Logs    │    │   Migrations    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### Key Features

- **🔐 Security First**: JWT authentication with TOTP-based 2FA, role-based access control (admin, doctor, nurse)
- **⚡ High Performance**: Full async/await implementation, Redis caching, optimized database queries
- **📊 Scalability**: Connection pooling, background tasks, designed for horizontal scaling
- **🔍 Audit Compliance**: Comprehensive audit logging for healthcare compliance (HIPAA)
- **🏥 Healthcare Focus**: Patient management, appointment scheduling, role-based data masking

## 🚀 Quick Start

### Prerequisites

- Python 3.11+
- PostgreSQL 14+
- Redis 6+
- (Optional) Docker & Docker Compose

### Environment Setup

1. **Clone and navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create virtual environment:**
   ```bash
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # Linux/Mac
   source venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Environment configuration:**
   
   Create `.env` file in the backend directory:
   ```env
   # Database Configuration
   DATABASE_URL=postgresql+asyncpg://username:password@localhost:5432/healthcare_dms
   DATABASE_URL_SYNC=postgresql://username:password@localhost:5432/healthcare_dms

   # Security
   SECRET_KEY=your-super-secret-key-here-change-in-production
   ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=30

   # Redis Configuration
   REDIS_URL=redis://localhost:6379/0

   # Application Settings
   ENVIRONMENT=development
   API_V1_STR=/api/v1
   PROJECT_NAME=Healthcare DMS API

   # CORS Origins (comma-separated)
   BACKEND_CORS_ORIGINS=http://localhost:5173,http://localhost:3000

   # Pagination
   DEFAULT_PAGE_SIZE=20
   MAX_PAGE_SIZE=100

   # Rate Limiting
   RATE_LIMIT_PER_MINUTE=60

   # Logging
   LOG_LEVEL=INFO
   ```

### Database Setup

1. **Create PostgreSQL database:**
   ```sql
   CREATE DATABASE healthcare_dms;
   CREATE USER healthcare_user WITH PASSWORD 'healthcare_pass';
   GRANT ALL PRIVILEGES ON DATABASE healthcare_dms TO healthcare_user;
   ```

2. **Run database migrations:**
   ```bash
   # Apply existing migrations
   alembic upgrade head
   ```

3. **Initialize database with sample data (optional):**
   ```bash
   python -c "
   import asyncio
   from app.db.init_db import init_db
   asyncio.run(init_db())
   "
   ```

### Run the Application

```bash
# Development server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Production server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

The API will be available at `http://localhost:8000` with automatic documentation at `http://localhost:8000/docs`.

## 🏗️ Project Structure

```
backend/
├── app/
│   ├── main.py                    # FastAPI application entry point
│   ├── api/
│   │   ├── deps.py               # Dependency injection utilities
│   │   └── v1/                   # API version 1
│   │       ├── auth.py           # Authentication endpoints
│   │       ├── users.py          # User management endpoints
│   │       ├── patients.py       # Patient operations endpoints
│   │       ├── appointments.py   # Appointment scheduling endpoints
│   │       └── audit_logs.py     # Audit log access endpoints
│   ├── core/
│   │   ├── config.py             # Application configuration
│   │   ├── security.py           # Security utilities (JWT, 2FA, passwords)
│   │   ├── logging.py            # Structured logging configuration
│   │   └── twofa_sessions.py     # 2FA session management
│   ├── crud/                     # Database operations
│   │   ├── user.py               # User CRUD operations
│   │   ├── patient.py            # Patient CRUD operations
│   │   ├── appointment.py        # Appointment CRUD operations
│   │   └── audit_log.py          # Audit log CRUD operations
│   ├── db/
│   │   ├── base.py               # SQLAlchemy base imports
│   │   ├── session.py            # Database session configuration
│   │   └── init_db.py            # Database initialization
│   ├── models/                   # SQLAlchemy models
│   │   ├── user.py               # User model with roles and 2FA
│   │   ├── patient.py            # Patient model with PHI fields
│   │   ├── appointment.py        # Appointment model with scheduling
│   │   └── audit_log.py          # Audit log model for compliance
│   ├── schemas/                  # Pydantic schemas
│   │   ├── common.py             # Common schemas (pagination, responses)
│   │   ├── auth.py               # Authentication schemas
│   │   ├── user.py               # User schemas with role validation
│   │   ├── patient.py            # Patient schemas with data masking
│   │   ├── appointment.py        # Appointment schemas
│   │   └── audit_log.py          # Audit log schemas
│   └── services/                 # Business logic services
│       ├── audit.py              # Background audit logging service
│       └── cache.py              # Redis caching service
├── alembic/                      # Database migrations
│   ├── versions/                 # Migration files
│   │   ├── 2025_08_06_*_initial_migration_with_all_tables.py
│   │   └── 2025_08_07_*_updated_datetime_logic.py
│   ├── env.py                    # Alembic environment configuration
│   └── script.py.mako            # Migration template
├── requirements.txt              # Python dependencies
├── alembic.ini                  # Alembic configuration
└── README.md                    # This file
```

## 🔐 Authentication & Authorization

### JWT Authentication with 2FA

1. **Login Process:**
   ```bash
   POST /api/v1/auth/login
   {
     "username": "doctor1",
     "password": "your_password"
   }
   ```

2. **2FA Verification:**
   ```bash
   POST /api/v1/auth/verify-2fa
   {
     "totp_code": "123456"
   }
   ```

3. **Access Protected Endpoints:**
   ```bash
   Authorization: Bearer your_jwt_token_here
   ```

### Role-Based Access Control

- **Admin**: Full system access, user management, audit logs
- **Doctor**: Patient management, appointment scheduling, medical records
- **Nurse**: Limited patient access (insurance info masked), appointment viewing

### Default Users (Development)

After running database initialization, the following default users are available:

| Username | Email | Password | Role | 2FA Status |
|----------|-------|----------|------|------------|
| admin | admin@healthcare.com | admin123 | admin | Optional |
| doctor1 | doctor1@healthcare.com | doctor123 | doctor | Optional |
| nurse1 | nurse1@healthcare.com | nurse123 | nurse | Optional |

**Note**: These are development-only accounts. In production, all default accounts should be disabled and proper user accounts created.

## 📊 API Endpoints

### Authentication Endpoints
- `POST /api/v1/auth/login` - Standard login (username/email + password)
- `POST /api/v1/auth/login-2fa` - Login with 2FA verification
- `POST /api/v1/auth/setup-2fa` - Generate QR code for 2FA setup
- `POST /api/v1/auth/enable-2fa` - Enable 2FA after verification
- `POST /api/v1/auth/disable-2fa` - Disable 2FA (requires verification)
- `POST /api/v1/auth/logout` - User logout (token blacklisting)
- `GET /api/v1/auth/me` - Get current user profile

### Users Management (Admin Only)
- `GET /api/v1/users/` - List users (paginated, filterable by role)
- `POST /api/v1/users/` - Create new user
- `GET /api/v1/users/doctors` - List all doctors
- `GET /api/v1/users/{user_id}` - Get specific user details
- `PUT /api/v1/users/{user_id}` - Update user information
- `DELETE /api/v1/users/{user_id}` - Deactivate user account
- `POST /api/v1/users/{user_id}/activate` - Reactivate user account

### Patients Management (Doctor/Nurse Access)
- `GET /api/v1/patients/` - List patients (paginated, searchable, role-based data masking)
- `POST /api/v1/patients/` - Create new patient (doctor only)
- `GET /api/v1/patients/{patient_id}` - Get patient details (role-based masking)
- `PUT /api/v1/patients/{patient_id}` - Update patient information (doctor only)
- `DELETE /api/v1/patients/{patient_id}` - Delete patient record (doctor only)
- `GET /api/v1/patients/{patient_id}/appointments` - Get patient's appointments
- `POST /api/v1/patients/search` - Advanced search with multiple criteria

### Appointments Management (Doctor Access)
- `GET /api/v1/appointments/` - List appointments (filterable by date, doctor, status)
- `POST /api/v1/appointments/` - Create new appointment
- `GET /api/v1/appointments/{appointment_id}` - Get appointment details
- `PUT /api/v1/appointments/{appointment_id}` - Update appointment
- `DELETE /api/v1/appointments/{appointment_id}` - Cancel appointment
- `GET /api/v1/appointments/doctor/{doctor_id}/schedule` - Get doctor's schedule

### Audit Logs (Admin Only)
- `GET /api/v1/audit-logs/` - List audit logs (paginated, filterable)
- `GET /api/v1/audit-logs/{log_id}` - Get specific audit log entry
- `GET /api/v1/audit-logs/user/{user_id}/logs` - Get logs for specific user
- `GET /api/v1/audit-logs/entity/{entity}/logs` - Get logs for specific entity type
- `GET /api/v1/audit-logs/stats/summary` - Get audit statistics summary

### Health & Monitoring
- `GET /health` - Basic health check (database, Redis connectivity)

## 🔧 Database Schema

### Core Tables

```sql
-- Users table with role-based access and 2FA support
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'doctor', 'nurse')),
    totp_secret VARCHAR(32), -- TOTP secret for 2FA
    is_active BOOLEAN DEFAULT true,
    is_2fa_enabled BOOLEAN DEFAULT false,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Patients table with comprehensive medical information
CREATE TABLE patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id VARCHAR(20) UNIQUE NOT NULL, -- Human-readable patient ID
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    date_of_birth DATE NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    diagnosis TEXT NOT NULL, -- Medical diagnosis
    medication TEXT NOT NULL, -- Current medications
    insurance_info TEXT NOT NULL, -- Protected Health Information (PHI)
    emergency_contact_name VARCHAR(100),
    emergency_contact_phone VARCHAR(20),
    emergency_contact_relationship VARCHAR(50),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Appointments table with scheduling and conflict prevention
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id VARCHAR(20) UNIQUE NOT NULL, -- Human-readable appointment ID
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES users(id),
    appointment_time TIMESTAMP WITH TIME ZONE NOT NULL,
    appointment_type VARCHAR(50) NOT NULL, -- consultation, follow-up, procedure, emergency
    status VARCHAR(20) DEFAULT 'scheduled', -- scheduled, completed, cancelled, no-show
    reason TEXT NOT NULL, -- Reason for appointment
    notes TEXT, -- Doctor's notes
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Comprehensive audit logging for HIPAA compliance
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    log_id VARCHAR(50) UNIQUE NOT NULL, -- Human-readable log ID
    user_id UUID REFERENCES users(id),
    action VARCHAR(20) NOT NULL, -- CREATE, UPDATE, DELETE, VIEW, LOGIN, LOGOUT
    entity VARCHAR(50) NOT NULL, -- patient, appointment, user, system
    entity_id VARCHAR(50), -- ID of the affected entity
    details TEXT NOT NULL, -- JSON string with detailed information
    ip_address VARCHAR(45), -- Support IPv6 addresses
    user_agent VARCHAR(500), -- Browser/client information
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Performance Indexes

```sql
-- User indexes for authentication and role-based queries
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_active ON users(is_active);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Patient indexes for search performance and data access
CREATE INDEX idx_patients_patient_id ON patients(patient_id);
CREATE INDEX idx_patients_name ON patients(last_name, first_name);
CREATE INDEX idx_patients_dob ON patients(date_of_birth);
CREATE INDEX idx_patients_email ON patients(email);
CREATE INDEX idx_patients_created_at ON patients(created_at);

-- Composite index for multi-field patient search
CREATE INDEX idx_patient_search ON patients(first_name, last_name, diagnosis, medication);

-- Appointment indexes for scheduling and conflict detection
CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_appointments_doctor ON appointments(doctor_id);
CREATE INDEX idx_appointments_time ON appointments(appointment_time);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_appointments_doctor_time ON appointments(doctor_id, appointment_time);

-- Audit log indexes for compliance queries and reporting
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity, entity_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX idx_audit_logs_user_action ON audit_logs(user_id, action);
CREATE INDEX idx_audit_logs_action_timestamp ON audit_logs(action, timestamp);
```

## ⚡ Performance & Scalability

### Database Optimization

1. **Async Connection Pooling**: SQLAlchemy async engine with optimized pool settings
   - Pool size: 20 connections
   - Max overflow: 30 connections
   - Connection pre-ping enabled for reliability

2. **Strategic Indexing**: Comprehensive indexing strategy including:
   - Composite indexes for multi-field searches
   - Individual indexes for common query patterns
   - Timestamp indexes for audit log queries

3. **Query Optimization**: 
   - Lazy loading relationships to avoid N+1 queries
   - Efficient pagination with limit/offset
   - Role-based data filtering at database level

### Caching Strategy

1. **Redis Integration**: Multi-level caching with configurable TTL
   - User session caching
   - Patient data caching with role-based keys
   - Doctor schedule caching
   - Appointment conflict checking cache

2. **Cache Invalidation**: Smart invalidation patterns
   - Event-driven invalidation on data changes
   - Pattern-based key expiration
   - Background cache warming for frequently accessed data

### Horizontal Scaling Design

1. **Stateless Architecture**: Full JWT-based stateless authentication
   - No server-side session storage
   - Redis used only for caching, not session state
   - Each request carries all necessary context

2. **Background Task Processing**: Async audit logging
   - Non-blocking audit log creation
   - Background task queue for heavy operations
   - Separate service instances for task processing

3. **Database Scaling Patterns**:
   - Read replica support ready
   - Connection pooling for efficient resource usage
   - Migration system for schema changes

### Performance Targets

- **Response Time**: <200ms for 95% of API requests
- **Concurrent Users**: 1,000+ concurrent authenticated users
- **Database Capacity**: Designed for 1M+ patient records
- **Throughput**: 500+ requests/second per instance

## 🔒 Security Features

### Data Protection

1. **Encryption**: Password hashing with bcrypt, sensitive data encryption
2. **HIPAA Compliance**: Audit logging, access controls, data anonymization
3. **Input Validation**: Pydantic schemas for all inputs
4. **SQL Injection Prevention**: SQLAlchemy ORM with parameterized queries

### Access Control

1. **Role-Based Access**: Admin, Doctor, Nurse roles with specific permissions
2. **Data Masking**: Insurance info masked for nurses
3. **Audit Trail**: Comprehensive logging of all actions
4. **Session Management**: JWT with configurable expiration

### API Security

1. **CORS Configuration**: Configurable CORS origins
2. **Rate Limiting**: Built-in request throttling
3. **HTTPS Only**: TLS encryption for all communications
4. **Security Headers**: HSTS, CSP, and other security headers

## 🔧 Configuration

### Configuration Management

Key environment variables for production deployment:

```env
# Database (use strong credentials)
DATABASE_URL=postgresql+asyncpg://user:password@host:5432/healthcare_dms
DATABASE_URL_SYNC=postgresql://user:password@host:5432/healthcare_dms

# Security (use cryptographically secure values)
SECRET_KEY=your-256-bit-secret-key-change-in-production
ACCESS_TOKEN_EXPIRE_MINUTES=30
ALGORITHM=HS256

# Redis (configure for production)
REDIS_URL=redis://user:password@redis-host:6379/0

# Application
ENVIRONMENT=production
API_V1_STR=/api/v1
PROJECT_NAME=Healthcare DMS API

# CORS (restrict to your frontend domains)
BACKEND_CORS_ORIGINS=https://your-frontend-domain.com,https://admin.your-domain.com

# Performance tuning
DEFAULT_PAGE_SIZE=20
MAX_PAGE_SIZE=100
RATE_LIMIT_PER_MINUTE=60

# Monitoring
LOG_LEVEL=INFO
```

### Production Deployment

1. **Use environment variables** for all sensitive configuration
2. **Enable HTTPS** with proper SSL certificates
3. **Configure proper CORS** origins for your frontend
4. **Set up monitoring** and logging aggregation
5. **Use a reverse proxy** (Nginx/HAProxy) for load balancing

## 🧪 Testing

### Run Tests

```bash
# Install test dependencies (included in requirements.txt)
pip install pytest pytest-asyncio httpx

# Run all tests
pytest

# Run with coverage report
pytest --cov=app --cov-report=html tests/

# Run specific test files
pytest tests/test_auth.py
pytest tests/test_patients.py
```

### Test Structure

```
tests/
├── conftest.py              # Test fixtures and configuration
├── test_auth.py            # Authentication and 2FA tests
├── test_users.py           # User management tests
├── test_patients.py        # Patient operations tests
├── test_appointments.py    # Appointment scheduling tests
├── test_audit.py           # Audit logging tests
└── test_security.py        # Security and authorization tests
```

### API Testing

The application includes comprehensive API testing using:
- **Async Test Client**: FastAPI TestClient with async support
- **Database Fixtures**: Isolated test database for each test
- **Mock Services**: Redis and external service mocking
- **Role-Based Testing**: Tests for each user role (admin, doctor, nurse)

## 📝 Development

### Database Migrations

```bash
# Create new migration
alembic revision --autogenerate -m "Add new table"

# Apply migrations
alembic upgrade head

# Rollback migration
alembic downgrade -1
```

### Code Quality

```bash
# Format code
black app/ tests/

# Sort imports
isort app/ tests/

# Lint code
flake8 app/ tests/
```

### Development Workflow

1. Create feature branch
2. Make changes with tests
3. Run quality checks
4. Create migration if needed
5. Test thoroughly
6. Submit pull request

## 🚀 Deployment Options

### Local Development

```bash
# Start Redis
redis-server

# Activate virtual environment
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac

# Run database migrations
alembic upgrade head

# Start development server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Production Deployment

#### Option 1: Direct Deployment
```bash
# Install production server
pip install gunicorn

# Start with Gunicorn
gunicorn app.main:app \
  --worker-class uvicorn.workers.UvicornWorker \
  --workers 4 \
  --bind 0.0.0.0:8000 \
  --access-logfile - \
  --error-logfile -
```

#### Option 2: Systemd Service
Create `/etc/systemd/system/healthcare-api.service`:
```ini
[Unit]
Description=Healthcare DMS API
After=network.target

[Service]
User=healthcare
Group=healthcare
WorkingDirectory=/opt/healthcare-api
Environment=PATH=/opt/healthcare-api/venv/bin
ExecStart=/opt/healthcare-api/venv/bin/gunicorn app.main:app --worker-class uvicorn.workers.UvicornWorker --workers 4 --bind 0.0.0.0:8000
Restart=always

[Install]
WantedBy=multi-user.target
```

#### Option 3: Container Deployment
Create `Dockerfile`:
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["gunicorn", "app.main:app", "--worker-class", "uvicorn.workers.UvicornWorker", "--workers", "4", "--bind", "0.0.0.0:8000"]
```

### Reverse Proxy Configuration (Nginx)

```nginx
server {
    listen 80;
    server_name your-api-domain.com;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # WebSocket support
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

## 📊 Monitoring & Observability

### Built-in Health Checks

- `GET /health` - Basic system health check
  - Database connectivity test
  - Redis connectivity test
  - Application status

### Logging

The application uses structured logging with the following features:
- **Structured JSON logs** for production environments
- **Request correlation IDs** for tracking requests across services
- **Security event logging** for authentication attempts and failures
- **Performance logging** for slow queries and operations

### Metrics & Monitoring

Ready for integration with monitoring solutions:

```python
# Example metrics to track:
# - Request count and response times per endpoint
# - Authentication success/failure rates
# - Database connection pool usage
# - Redis cache hit/miss ratios
# - Patient record access patterns
# - Appointment scheduling patterns
```

Integration points for:
- **Prometheus** for metrics collection
- **Grafana** for visualization and dashboards
- **ELK Stack** (Elasticsearch, Logstash, Kibana) for log aggregation
- **Jaeger** for distributed tracing

## 🆘 Troubleshooting

### Common Issues

1. **Database Connection Errors**:
   - Check PostgreSQL service status
   - Verify connection credentials
   - Ensure database exists

2. **Redis Connection Issues**:
   - Verify Redis service is running
   - Check Redis configuration
   - Test Redis connectivity

3. **Authentication Problems**:
   - Verify JWT secret key
   - Check token expiration
   - Validate 2FA setup

4. **Performance Issues**:
   - Monitor database query performance
   - Check cache hit rates
   - Review slow query logs

### Debug Mode

Enable debug mode for development:

```env
DEBUG=true
ENVIRONMENT=development
```

This enables:
- Detailed error messages
- Request/response logging
- Database query logging

## 📚 API Documentation

- **Interactive Docs**: `http://localhost:8000/docs` (Swagger UI)
- **Alternative Docs**: `http://localhost:8000/redoc` (ReDoc)
- **OpenAPI Schema**: `http://localhost:8000/openapi.json`

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🔗 Additional Resources

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [SQLAlchemy Async Tutorial](https://docs.sqlalchemy.org/en/14/orm/extensions/asyncio.html)
- [HIPAA Compliance Guide](https://www.hhs.gov/hipaa/for-professionals/security/guidance/index.html)
- [Redis Best Practices](https://redis.io/docs/manual/clients-guide/)
- [PostgreSQL Performance Tuning](https://wiki.postgresql.org/wiki/Performance_Optimization)

---

**Note**: This is a production-ready healthcare backend system. Ensure all security measures, compliance requirements, and data protection protocols are properly configured before deploying to production environments.
