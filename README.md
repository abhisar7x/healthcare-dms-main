# Healthcare Data Management System (HDMS)
## Secure, Scalable Patient Data Management Platform

A comprehensive healthcare data management system prototype designed for secure patient data handling, appointment scheduling, and clinical workflow management. Built with modern web technologies and enterprise-grade security features to demonstrate scalability patterns for handling millions of patient records.

## 🚀 Project Overview

This Healthcare Data Management System (HDMS) is a full-stack web application prototype that demonstrates secure healthcare data management capabilities. The system is architected to showcase scalability patterns that can eventually serve millions of patient records and thousands of concurrent users.

### Key Highlights
- **HIPAA-Compliant Design**: Implements data masking, audit trails, and role-based access controls
- **Enterprise Authentication**: Multi-factor authentication with JWT-based stateless sessions
- **Scalable Architecture**: Designed with microservices patterns and horizontal scaling in mind
- **Performance-Optimized**: Advanced caching strategies and database optimization for high-volume operations
- **Modern Tech Stack**: React 19, FastAPI, PostgreSQL, Redis, and modern DevOps practices

---

## 🎯 Core Features

### 🔐 User Authentication & Authorization
- **Standard Authentication**: Username/password with secure password policies
- **Two-Factor Authentication (2FA)**: TOTP-based implementation with QR code setup
- **Role-Based Access Control (RBAC)**: Three-tier permission system:
  - **Admin**: Full system access, user management, system configuration
  - **Doctor**: Patient management, appointment scheduling, full medical records access
  - **Nurse**: Limited patient data access with PHI masking, basic appointment viewing

### 👥 Patient Data Management
- **Comprehensive Patient Records**:
  - `patientId`: Unique identifier with UUID generation
  - `name`: Full patient name with validation
  - `dateOfBirth`: Date handling with age calculation
  - `diagnosis`: Medical diagnosis with ICD-10 coding support
  - `medication`: Prescribed medications with dosage tracking
  - `insuranceInfo`: Protected Health Information (PHI) with role-based masking

- **Advanced Data Security**:
  - Field-level encryption for sensitive data
  - Automatic PHI masking for nurse role users
  - Audit logging for all data access and modifications

### 🔍 Complex Query & Filtering System
- **Unified Search Interface**: Single search bar with multi-field filtering
- **Real-time Search**: Debounced search with instant results
- **Advanced Filtering**: Filter by name, diagnosis, and medication simultaneously
- **Performance Optimized**: Database indexes and query optimization for sub-second response times
- **Export Capabilities**: Filtered data export with permission controls

### 📅 Appointment Scheduling System
- **Comprehensive Appointment Management**:
  - Doctor-patient appointment creation and management
  - Time slot availability checking with conflict prevention
  - Recurring appointment support
  - Appointment status tracking (scheduled, completed, cancelled, no-show)
  - Automated reminder system (email/SMS integration ready)

- **Role-Based Appointment Access**:
  - Doctors: Full appointment management for their patients
  - Nurses: View-only access to appointment schedules
  - Admins: System-wide appointment oversight and management

### 📊 Comprehensive Audit Trail System
- **Non-Blocking Audit Logging**: Background task implementation using Celery
- **Detailed Activity Tracking**:
  - User authentication events
  - Patient data access and modifications
  - Appointment creation, updates, and cancellations
  - System configuration changes
  - Failed access attempts and security events

- **Audit Data Structure**:
  - Timestamp with timezone support
  - User identification and role
  - Action type and description
  - Affected resource identification
  - IP address and user agent logging
  - Data change tracking (before/after states)

---

## 🛠️ Technology Stack

### Frontend Technologies
- **Framework**: React 19.1.0 with TypeScript
- **Build Tool**: Vite 7.0.5 for fast development and optimized builds
- **Styling**: Tailwind CSS 4.1.11 with custom design system
- **UI Components**: Shadcn/UI with Radix UI primitives
- **State Management**: Zustand for lightweight state management
- **Data Fetching**: TanStack Query for server state management
- **Routing**: React Router DOM 7.7.1 with type-safe routing
- **Form Handling**: React Hook Form with Zod validation
- **Authentication UI**: Custom components with 2FA support
- **Charts & Visualization**: Recharts for data visualization
- **Icons**: Tabler Icons and Lucide React

### Backend Technologies
- **Framework**: FastAPI (Python) for high-performance API development
- **Database**: PostgreSQL with AsyncPG driver for async operations
- **ORM**: SQLAlchemy 2.0 with async support
- **Migration**: Alembic for database schema management
- **Authentication**: JWT with PyJWT and passlib for secure token handling
- **2FA Implementation**: PyOTP for TOTP-based two-factor authentication
- **Caching**: Redis with aioredis for high-performance caching
- **Background Tasks**: Celery with Redis broker for async task processing
- **API Documentation**: Auto-generated OpenAPI/Swagger documentation
- **Logging**: Structured logging with correlation IDs

### DevOps & Infrastructure
- **Containerization**: Docker and Docker Compose for development environment
- **Database**: PostgreSQL 15+ with performance tuning
- **Caching Layer**: Redis 7+ for session storage and application caching
- **Process Management**: Uvicorn with Gunicorn for production deployment
- **Code Quality**: ESLint, Prettier, Black, isort for code formatting
- **Testing**: Jest (frontend), Pytest (backend) with comprehensive test coverage

---

## 🏗️ Scalability & Architectural Considerations

### Database Architecture & Justification

**PostgreSQL Selection Rationale:**
PostgreSQL was chosen as the primary database for several critical reasons that align with healthcare data requirements and scalability needs:

1. **ACID Compliance**: Essential for healthcare data integrity and consistency
2. **Advanced Indexing**: Superior support for complex queries with multiple indexes (B-tree, GIN, GIST)
3. **JSON Support**: Native JSONB support for flexible medical data structures
4. **Row-Level Security**: Built-in RLS for PHI protection and multi-tenancy
5. **Mature Ecosystem**: Extensive tooling and monitoring solutions
6. **Horizontal Scaling**: Support for read replicas and partitioning strategies

**Schema Design for Millions of Records:**

```sql
-- Optimized table structure with strategic indexing
CREATE TABLE patients (
    patient_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    date_of_birth DATE NOT NULL,
    diagnosis TEXT,
    medication JSONB,
    insurance_info JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    tenant_id UUID NOT NULL -- Multi-tenancy support
);

-- Strategic indexes for performance
CREATE INDEX CONCURRENTLY idx_patients_name_gin ON patients USING GIN (to_tsvector('english', name));
CREATE INDEX CONCURRENTLY idx_patients_diagnosis_gin ON patients USING GIN (to_tsvector('english', diagnosis));
CREATE INDEX CONCURRENTLY idx_patients_medication_gin ON patients USING GIN (medication);
CREATE INDEX CONCURRENTLY idx_patients_dob ON patients (date_of_birth);
CREATE INDEX CONCURRENTLY idx_patients_tenant ON patients (tenant_id);
CREATE INDEX CONCURRENTLY idx_patients_created_at ON patients (created_at);
```

**Partitioning Strategy:**
- **Horizontal Partitioning**: By tenant_id for multi-tenancy
- **Time-based Partitioning**: Audit logs partitioned by month/quarter
- **Hash Partitioning**: Large tables partitioned by UUID ranges

### Backend Statelessness Design

**JWT-Based Authentication:**
- No server-side session storage required
- Tokens contain all necessary user context
- Refresh token rotation for enhanced security
- Redis used only for token blacklisting and rate limiting

**Stateless API Design Principles:**
1. **Request Independence**: Each API call contains all necessary context
2. **No Server Memory Dependencies**: All state stored in database or client
3. **Horizontal Scaling Ready**: Any server instance can handle any request
4. **Load Balancer Friendly**: No session affinity requirements

**Traffic Scaling Strategies:**
- **Auto-scaling Groups**: Dynamic server instance management
- **Load Balancing**: Application-level load distribution
- **Database Connection Pooling**: PgBouncer for connection management
- **CDN Integration**: Static asset delivery optimization
- **API Gateway**: Rate limiting, authentication, and request routing

### Caching Strategy for Performance

**Multi-Layer Caching Implementation:**

1. **Application-Level Caching (Redis)**:
   ```python
   # Patient list caching with smart invalidation
   @cache(expire=300)  # 5 minutes
   async def get_patients_page(page: int, filters: dict, user_role: str):
       # Cached based on user role for security
       pass
   ```

2. **Database Query Caching**:
   - Frequently accessed patient data
   - Doctor appointment schedules
   - User role and permission cache

3. **Frontend Caching**:
   - TanStack Query for server state caching
   - Service Worker for API response caching
   - Browser cache optimization for static assets

**Cache Invalidation Strategy:**
- **Write-Through**: Critical data updates invalidate related cache
- **Event-Driven**: Database triggers for cache invalidation
- **Time-Based**: TTL for non-critical cached data
- **Manual Purging**: Admin interface for cache management

### Performance Optimizations

**Database Optimizations:**
- **Connection Pooling**: Async connection pools with optimal sizing
- **Query Optimization**: Explain plan analysis and index tuning
- **Read Replicas**: Separate read/write operations for scalability
- **Materialized Views**: Pre-computed complex queries for reporting

**API Performance:**
- **Async Operations**: Non-blocking I/O for all database operations
- **Background Tasks**: CPU-intensive operations moved to task queue
- **Response Compression**: Gzip compression for API responses
- **Pagination**: Cursor-based pagination for large datasets

**Frontend Performance:**
- **Code Splitting**: Route-based lazy loading
- **Virtual Scrolling**: Large patient list handling
- **Debounced Search**: Optimized search input handling
- **Optimistic Updates**: Immediate UI feedback with rollback capability

---

## 🚀 Quick Start Guide

### Prerequisites

Before running the Healthcare DMS, ensure you have the following installed:

- **Node.js** (v18.0.0 or higher)
- **Python** (3.11 or higher)
- **PostgreSQL** (v13 or higher)
- **Redis** (v6 or higher)
- **Git** for version control

### Environment Setup

1. **Clone the Repository**
   ```bash
   git clone https://github.com/your-username/healthcare-dms.git
   cd healthcare-dms
   ```

2. **Backend Setup**
   ```bash
   # Navigate to backend directory
   cd backend
   
   # Create and activate virtual environment
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # Linux/Mac
   source venv/bin/activate
   
   # Install dependencies
   pip install -r requirements.txt
   ```

3. **Database Setup**
   ```bash
   # Create PostgreSQL database
   createdb healthcare_dms
   
   # Run migrations
   alembic upgrade head
   ```

4. **Environment Configuration**
   
   Create `.env` file in the backend directory:
   ```env
   # Database Configuration
   DATABASE_URL=postgresql+asyncpg://username:password@localhost/healthcare_dms
   DATABASE_URL_SYNC=postgresql://username:password@localhost/healthcare_dms
   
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
   
   # Rate Limiting
   RATE_LIMIT_PER_MINUTE=60
   
   # Logging
   LOG_LEVEL=INFO
   ```

5. **Frontend Setup**
   ```bash
   # Navigate to root directory (frontend)
   cd ..
   
   # Install dependencies
   npm install
   # or with pnpm
   pnpm install
   ```

### Running the Application

1. **Start Redis Server**
   ```bash
   # Windows (if installed via chocolatey)
   redis-server
   
   # Linux/Mac
   redis-server
   ```

2. **Start Backend API**
   ```bash
   cd backend
   # Activate virtual environment if not already active
   venv\Scripts\activate  # Windows
   # source venv/bin/activate  # Linux/Mac
   
   # Start FastAPI server
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

3. **Start Celery Worker (for audit logs)**
   ```bash
   # In a new terminal, navigate to backend
   cd backend
   venv\Scripts\activate  # Windows
   # source venv/bin/activate  # Linux/Mac
   
   # Start Celery worker
   celery -A app.main.celery worker --loglevel=info
   ```

4. **Start Frontend Development Server**
   ```bash
   # In a new terminal, from root directory
   npm run dev
   # or
   pnpm dev
   ```

5. **Access the Application**
   - **Frontend**: http://localhost:5173
   - **Backend API**: http://localhost:8000
   - **API Documentation**: http://localhost:8000/docs (Swagger UI)
   - **Alternative API Docs**: http://localhost:8000/redoc (ReDoc)

### Initial System Setup

1. **Create Admin User**
   
   Use the FastAPI documentation interface at http://localhost:8000/docs:
   - Navigate to `POST /api/v1/auth/register`
   - Create the first user with admin privileges
   
   Or use curl:
   ```bash
   curl -X POST "http://localhost:8000/api/v1/auth/register" \
        -H "Content-Type: application/json" \
        -d '{
          "username": "admin",
          "password": "SecurePassword123!",
          "email": "admin@healthcare.com",
          "role": "admin"
        }'
   ```

2. **Set Up 2FA**
   - Login to the application
   - Navigate to Profile Settings
   - Enable Two-Factor Authentication
   - Scan the QR code with your authenticator app

### Development Scripts

```bash
# Frontend commands
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm run format       # Format code with Prettier

# Backend commands (from backend directory)
uvicorn app.main:app --reload  # Start dev server
pytest                         # Run tests
black .                       # Format Python code
isort .                       # Sort imports
alembic revision --autogenerate -m "description"  # Create migration
alembic upgrade head          # Apply migrations
```

---

## 🧪 Testing

### Frontend Testing
```bash
# Run unit tests
npm test

# Run tests with coverage
npm run test:coverage

# Run E2E tests
npm run test:e2e
```

### Backend Testing
```bash
cd backend
pytest --cov=app --cov-report=html
```

### Integration Testing
```bash
# Full stack integration tests
npm run test:integration
```

---

## 📦 Production Deployment

### Docker Deployment

1. **Build and Run with Docker Compose**
   ```bash
   docker-compose up -d --build
   ```

2. **Environment Variables for Production**
   ```env
   ENVIRONMENT=production
   SECRET_KEY=your-production-secret-key
   DATABASE_URL=postgresql+asyncpg://prod_user:prod_pass@db:5432/healthcare_dms
   REDIS_URL=redis://redis:6379/0
   ```

### Manual Deployment

1. **Backend Production Setup**
   ```bash
   # Install production dependencies
   pip install gunicorn
   
   # Start with Gunicorn
   gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker
   ```

2. **Frontend Production Build**
   ```bash
   npm run build
   # Serve static files with nginx or CDN
   ```

---

## 🔒 Security Features

### Data Protection
- **Encryption at Rest**: Database-level encryption for sensitive fields
- **Encryption in Transit**: HTTPS/TLS 1.3 for all communications
- **Field-Level Masking**: Automatic PHI masking based on user roles
- **Data Retention Policies**: Configurable data lifecycle management

### Authentication Security
- **Password Policies**: Minimum complexity requirements
- **Account Lockout**: Brute force protection
- **Session Management**: Secure JWT with rotation
- **Multi-Factor Authentication**: TOTP-based 2FA

### Application Security
- **CORS Configuration**: Strict cross-origin resource sharing
- **Rate Limiting**: API endpoint protection
- **Input Validation**: Comprehensive request validation
- **SQL Injection Prevention**: ORM-based queries with parameterization
- **XSS Protection**: Content Security Policy implementation

---

## 🔧 Configuration

### Application Configuration
All configuration is managed through environment variables and the `backend/app/core/config.py` file. Key configuration areas include:

- **Database Settings**: Connection strings, pool sizes, timeout configurations
- **Security Settings**: JWT configuration, password policies, rate limiting
- **Cache Settings**: Redis configuration, TTL values, invalidation strategies
- **API Settings**: CORS origins, request limits, pagination defaults
- **Logging Settings**: Log levels, output formats, retention policies

### Performance Tuning
- **Database Connection Pooling**: Optimize for concurrent user load
- **Cache Configuration**: Fine-tune TTL values and invalidation strategies
- **API Rate Limiting**: Adjust limits based on expected traffic patterns
- **Background Task Configuration**: Optimize Celery worker settings

---

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User authentication
- `POST /api/v1/auth/refresh` - Token refresh
- `POST /api/v1/auth/2fa/setup` - 2FA setup
- `POST /api/v1/auth/2fa/verify` - 2FA verification

### Patient Management
- `GET /api/v1/patients` - List patients with filtering
- `POST /api/v1/patients` - Create new patient
- `GET /api/v1/patients/{id}` - Get patient details
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Delete patient

### Appointment Management
- `GET /api/v1/appointments` - List appointments
- `POST /api/v1/appointments` - Schedule appointment
- `PUT /api/v1/appointments/{id}` - Update appointment
- `DELETE /api/v1/appointments/{id}` - Cancel appointment

### Audit & Monitoring
- `GET /api/v1/audit-logs` - Retrieve audit logs
- `GET /api/v1/health` - System health check
- `GET /api/v1/metrics` - Performance metrics

---

## 🤝 Contributing

We welcome contributions to the Healthcare DMS project! Please read our contributing guidelines:

### Development Workflow
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Code Standards
- **Frontend**: ESLint + Prettier with TypeScript strict mode
- **Backend**: Black + isort + flake8 with type hints
- **Testing**: Comprehensive test coverage required for new features
- **Documentation**: Update relevant documentation for API changes

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👥 Support & Contact

For questions, issues, or contributions:

- **Issues**: [GitHub Issues](https://github.com/your-username/healthcare-dms/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-username/healthcare-dms/discussions)
- **Email**: healthcare-dms@example.com

---

## 🙏 Acknowledgments

- **FastAPI**: For the excellent Python web framework
- **Shadcn/UI**: For the beautiful and accessible UI components
- **PostgreSQL**: For reliable and scalable database solutions
- **Redis**: For high-performance caching capabilities
- **The Open Source Community**: For the amazing tools and libraries that make this project possible

---

**Healthcare Data Management System** - Built with ❤️ for secure and scalable healthcare data management.
