# HMIS API

**Hospital Management Information System** — a production-ready REST API for managing hospital operations: patients, doctors, appointments, OPD/IPD, billing, pharmacy, and laboratory.

---

## Features

- **Authentication** — JWT access + refresh tokens, OTP-based password reset, role-based access control
- **Patient Management** — registration, search, medical history
- **Doctor Management** — profiles, specializations, consultation fees
- **Appointments** — OPD, IPD, and Emergency scheduling with status tracking
- **OPD / IPD** — outpatient visits with prescriptions, inpatient admissions with bed/ward management
- **Billing** — itemized bills, partial payments, bill lifecycle (PENDING → PARTIAL → PAID)
- **Pharmacy** — medicine inventory, stock management, dispensation tracking
- **Laboratory** — test catalog, lab orders, results management
- **Reports** — cross-module summary reports
- **Security** — Helmet, CORS, HPP, rate limiting, input validation
- **Observability** — structured JSON logging with daily rotation, Swagger UI

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 22+ (ESM) |
| Framework | Express 5 |
| ORM | Prisma 7 + `@prisma/adapter-pg` |
| Database | PostgreSQL (multi-schema: `auth` + `public`) |
| Cache / Sessions | Redis (ioredis) |
| Auth | JWT (jsonwebtoken) |
| Password hashing | bcryptjs (12 rounds) |
| Validation | Joi |
| Logging | Winston + daily-rotate-file |
| API Docs | Swagger (swagger-jsdoc + swagger-ui-express) |
| Process model | Node.js cluster (one worker per CPU in production) |

---

## Quick Start

### Prerequisites

- Node.js 22+
- PostgreSQL 18
- Redis 6+

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your values — see docs/development.md for all variables
```

### 3. Run database migrations

```bash
npm run db:generate   # generate Prisma client
npm run db:migrate    # apply migrations
```

### 4. Start the server

```bash
# Development (hot reload)
npm run dev

# Production
npm start
```

The API will be available at `http://localhost:5000`.  
Swagger UI: `http://localhost:5000/api/docs`  
Health check: `GET http://localhost:5000/api/v1/health`

---

## Documentation

| Document | Description |
|---|---|
| [Architecture](docs/architecture.md) | System design, module layout, request lifecycle |
| [Authentication](docs/authentication.md) | JWT strategy, token refresh, OTP password reset |
| [API Reference](docs/api-reference.md) | All endpoints — methods, auth, request/response |
| [Database](docs/database.md) | Schema, models, relationships, multi-schema setup |
| [Security](docs/security.md) | All security layers and how they work |
| [Deployment](docs/deployment.md) | Docker, production config, clustering, scaling |
| [Development](docs/development.md) | Local setup, env vars, scripts, conventions |

---

## Project Structure

```
hmis-api/
├── src/
│   ├── app.js                  # Express app (middleware pipeline)
│   ├── server.js               # Entry point — cluster + HTTP server
│   ├── routes/
│   │   └── index.js            # Root API router
│   ├── config/
│   │   ├── database.js         # Prisma + pg pool setup
│   │   ├── redis.js            # ioredis connection
│   │   ├── logger.js           # Winston configuration
│   │   └── swagger.js          # Swagger spec setup
│   ├── middlewares/
│   │   ├── auth.middleware.js       # JWT verification
│   │   ├── role.middleware.js       # RBAC guard
│   │   ├── validation.middleware.js # Joi schema validation
│   │   └── error.middleware.js      # Global error handler
│   ├── modules/
│   │   ├── auth/           # Register, login, refresh, OTP
│   │   ├── users/          # User CRUD
│   │   ├── patients/       # Patient management
│   │   ├── doctors/        # Doctor profiles
│   │   ├── appointments/   # Appointment scheduling
│   │   ├── opd/            # Outpatient visits
│   │   ├── ipd/            # Inpatient admissions
│   │   ├── billing/        # Bills and payments
│   │   ├── pharmacy/       # Medicines and dispensation
│   │   ├── laboratory/     # Lab tests and orders
│   │   └── reports/        # Cross-module reporting
│   └── utils/
│       ├── ApiError.js     # Typed HTTP error classes
│       ├── constants.js    # Shared enums and config values
│       ├── helper.js       # Hashing, pagination, masking
│       ├── jwtToken.js     # Token sign / verify helpers
│       ├── response.js     # Standardized response helpers
│       └── email.js        # Nodemailer email helpers
├── prisma/
│   └── schema.prisma       # All database models
├── logs/                   # Auto-created; daily rotated log files
├── docs/                   # Detailed documentation
└── package.json
```

---

## API Base URL

```
/api/v1/{resource}
```

| Resource | Base path |
|---|---|
| Auth | `/api/v1/auth` |
| Users | `/api/v1/users` |
| Patients | `/api/v1/patients` |
| Doctors | `/api/v1/doctors` |
| Appointments | `/api/v1/appointments` |
| OPD | `/api/v1/opd` |
| IPD | `/api/v1/ipd` |
| Billing | `/api/v1/billing` |
| Pharmacy | `/api/v1/pharmacy` |
| Laboratory | `/api/v1/laboratory` |
| Reports | `/api/v1/reports` |

---

## User Roles

| Role | Description |
|---|---|
| `super_admin` | Full system access |
| `admin` | Hospital administration |
| `doctor` | Clinical workflows |
| `nurse` | Patient care support |
| `pharmacist` | Pharmacy management |
| `lab_technician` | Laboratory operations |
| `receptionist` | Appointment and patient registration |
| `patient` | Self-service access |

---

## License

Private — all rights reserved.
