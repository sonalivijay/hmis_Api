# Architecture

## Overview

HMIS API is a layered, modular REST API. Each business domain is a self-contained module. The process model uses Node.js cluster to saturate all CPU cores in production, with Redis shared state enabling safe multi-worker operation.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                        Clients                          │
│              (Web App / Mobile / Third-party)           │
└────────────────────────┬────────────────────────────────┘
                         │ HTTPS
┌────────────────────────▼────────────────────────────────┐
│                    Reverse Proxy                        │
│                 (Nginx / Load Balancer)                 │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────┐
│                   Node.js Cluster                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐             │
│  │ Worker 1 │  │ Worker 2 │  │ Worker N │  (1 / CPU)  │
│  │          │  │          │  │          │             │
│  │ Express 5│  │ Express 5│  │ Express 5│             │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘             │
└───────┼─────────────┼─────────────┼────────────────────┘
        │             │             │
   ┌────▼─────────────▼─────────────▼────┐
   │              Shared State           │
   │  ┌──────────────┐  ┌─────────────┐ │
   │  │  PostgreSQL   │  │    Redis    │ │
   │  │  (auth +     │  │  (tokens,   │ │
   │  │   public)    │  │   OTP,      │ │
   │  └──────────────┘  │   sessions) │ │
   │                    └─────────────┘ │
   └─────────────────────────────────────┘
```

---

## Request Lifecycle

Every HTTP request passes through this ordered pipeline:

```
Incoming Request
      │
      ▼
┌─────────────┐
│   Helmet    │  Sets security HTTP headers
└──────┬──────┘
       │
┌──────▼──────┐
│     HPP     │  Prevents HTTP Parameter Pollution
└──────┬──────┘
       │
┌──────▼──────┐
│    CORS     │  Validates Origin header
└──────┬──────┘
       │
┌──────▼──────┐
│ Rate Limiter│  Global: 100 req/15min
│             │  Auth:   10 req/15min
└──────┬──────┘
       │
┌──────▼──────┐
│ Body Parser │  JSON + urlencoded (10mb limit)
└──────┬──────┘
       │
┌──────▼──────┐
│   Request   │  Logs method, URL, IP via Winston
│   Logger    │
└──────┬──────┘
       │
┌──────▼──────┐
│   Router    │  /api/v1/{resource}
└──────┬──────┘
       │
┌──────▼──────┐
│ authenticate│  Verifies JWT access token (protected routes)
└──────┬──────┘
       │
┌──────▼──────┐
│  authorize  │  RBAC — checks req.user.role (where required)
└──────┬──────┘
       │
┌──────▼──────┐
│  validate   │  Joi schema validation on body/params/query
└──────┬──────┘
       │
┌──────▼──────┐
│ Controller  │  Extracts input, calls service, sends response
└──────┬──────┘
       │
┌──────▼──────┐
│   Service   │  Business logic, orchestrates repository calls
└──────┬──────┘
       │
┌──────▼──────┐
│ Repository  │  Prisma queries — only layer touching the DB
└──────┬──────┘
       │
  PostgreSQL
       │
       ▼
  Response (JSON)
       │
┌──────▼──────┐
│   Error     │  Catches ApiError and unhandled errors
│   Handler   │  Returns structured JSON error body
└─────────────┘
```

---

## Module Structure

Every domain module follows the same file layout:

```
src/modules/{name}/
├── {name}.route.js       # Express router — declares HTTP verbs + middleware chain
├── {name}.controller.js  # Thin: extracts req data, calls service, sends response
├── {name}.service.js     # Business logic — enforces rules, orchestrates repos
├── {name}.repository.js  # Database access — all Prisma calls live here
└── {name}.validator.js   # Joi schemas for all request shapes
```

### Why this separation

| Layer | Responsibility | No business logic? |
|---|---|---|
| Route | Wire URL + middleware | Yes |
| Controller | Parse request → call service → send response | Yes |
| Service | Enforce business rules | Business logic only |
| Repository | Database queries | Yes |
| Validator | Input contract enforcement | Yes |

This means:
- Controllers never query the database directly.
- Repositories never throw HTTP errors — they return data or `null`.
- Services throw `ApiError` subclasses when business rules are violated.

---

## Modules

| Module | Path | Domain |
|---|---|---|
| Auth | `src/modules/auth/` | Login, registration, tokens, OTP |
| Users | `src/modules/users/` | User CRUD and role management |
| Patients | `src/modules/patients/` | Patient registration and profiles |
| Doctors | `src/modules/doctors/` | Doctor profiles linked to users |
| Appointments | `src/modules/appointments/` | Scheduling (OPD, IPD, Emergency) |
| OPD | `src/modules/opd/` | Outpatient visit records |
| IPD | `src/modules/ipd/` | Inpatient admissions, bed/ward |
| Billing | `src/modules/billing/` | Bills, items, payment tracking |
| Pharmacy | `src/modules/pharmacy/` | Medicine stock, dispensation |
| Laboratory | `src/modules/laboratory/` | Lab tests, orders, results |
| Reports | `src/modules/reports/` | Cross-module aggregated reports |

---

## Process Model

`src/server.js` uses the Node.js built-in `cluster` module.

```
NODE_ENV=production → cluster mode (1 worker per CPU core)
NODE_ENV=development → single process
```

**Worker recovery:** If a worker crashes, the primary process detects the `exit` event and forks a replacement automatically.

**Graceful shutdown:** Each worker listens for `SIGTERM` / `SIGINT`, closes the HTTP server to stop new connections, then calls `prisma.$disconnect()` before exiting. A 10-second hard-kill timeout ensures the process always terminates.

```
SIGTERM / SIGINT
     │
  server.close()      ← stops accepting new connections
     │
  disconnectDB()      ← closes Prisma / pg pool
     │
  process.exit(0)
  (or exit(1) after 10s timeout)
```

---

## Shared Infrastructure

### PostgreSQL — connection pooling

`src/config/database.js` creates a `pg.Pool` and passes it to the Prisma 7 adapter (`PrismaPg`). Pool sizes:

| Environment | Max connections |
|---|---|
| Development | 5 |
| Production | 15 |

Connection parameters: `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 5000`.

### Redis — token store

`src/config/redis.js` creates an ioredis client with `lazyConnect: true` — the actual connection is established on server start via `connectRedis()`. Retry strategy backs off up to 2 seconds, stops after 5 consecutive failures.

Redis key namespacing:

| Purpose | Key pattern |
|---|---|
| Refresh token | `refresh_token:{userId}` |
| OTP | `otp:{email}` |
| Token blacklist | `blacklist:{jti}` |

---

## Error Handling

All errors are funneled through `src/middlewares/error.middleware.js`.

**Operational errors** (`ApiError` subclasses, `isOperational = true`) — message is safe to expose to the client.  
**Programming errors** (`isOperational = false` or unhandled) — generic "Internal Server Error" is sent in production; full message + stack exposed in development only.

```javascript
// error body shape
{
  "success": false,
  "status": 500,
  "message": "...",
  "timestamp": "2026-06-18T10:00:00.000Z",
  "stack": [...]    // development only
}
```

---

## Logging

Winston with `winston-daily-rotate-file`. Four log files, each rotated daily:

| File | Content | Retention |
|---|---|---|
| `logs/app-YYYY-MM-DD.log` | All levels (JSON) | 14 days / 20 MB |
| `logs/error-YYYY-MM-DD.log` | Errors only (JSON) | 30 days / 20 MB |
| `logs/exceptions-YYYY-MM-DD.log` | Uncaught exceptions | — |
| `logs/rejections-YYYY-MM-DD.log` | Unhandled promise rejections | — |

Console transport (colorized, human-readable) is active in non-production environments only. Log level is controlled by the `LOG_LEVEL` env variable (default: `info`).

In development, Prisma query events are logged at `debug` level with the SQL and duration.
