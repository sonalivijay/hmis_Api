# HMIS — Low Level Design (LLD)

## 1. Purpose

This document describes the internal design of every component in the HMIS system. It covers module structure, class/interface contracts, request lifecycle, JWT implementation details, Redis key schema, database schema, Nginx configuration, error-handling patterns, and sequence diagrams for all major flows. Engineers building or modifying any part of the system should read this alongside the code.

---

## 2. Repository / Module Structure

```
d:\hmis-api\
├── src/
│   ├── server.js                    # Entry point — cluster manager
│   ├── app.js                       # Express app factory — middleware chain
│   ├── routes/
│   │   └── index.js                 # Mounts all module routers under /api/v1
│   ├── config/
│   │   ├── database.js              # pg.Pool + Prisma 7 PrismaPg adapter
│   │   ├── redis.js                 # ioredis client, lazyConnect
│   │   ├── logger.js                # Winston + daily-rotate-file
│   │   └── swagger.js               # swagger-jsdoc + swagger-ui-express
│   ├── middlewares/
│   │   ├── auth.middleware.js        # authenticate() + authorize() + authorizeOwnerOrRoles()
│   │   ├── role.middleware.js        # Role helper utilities
│   │   ├── validation.middleware.js  # validate(schema) factory
│   │   └── error.middleware.js       # Global error handler
│   ├── utils/
│   │   ├── ApiError.js              # ApiError base class + subclasses
│   │   ├── constants.js             # ROLES, STATUS, REDIS_KEYS, TOKEN_EXPIRY
│   │   ├── response.js              # sendSuccess() / sendError() helpers
│   │   ├── jwtToken.js              # buildTokenPair(), verifyToken()
│   │   ├── helper.js                # Misc helpers (OTP generation, masking)
│   │   └── email.js                 # Nodemailer transport + sendMail()
│   └── modules/
│       ├── auth/                    # Login, register, refresh, logout, OTP
│       ├── users/                   # User CRUD, role management
│       ├── patients/                # Patient profiles
│       ├── doctors/                 # Doctor profiles linked to users
│       ├── appointments/            # Appointment scheduling
│       ├── opd/                     # Outpatient visit records
│       ├── ipd/                     # Inpatient admissions, beds, wards
│       ├── billing/                 # Bills, line items, payment
│       ├── pharmacy/                # Medicine stock, dispensation
│       ├── laboratory/              # Lab tests, orders, results
│       └── reports/                 # Cross-module aggregated reports
├── prisma/
│   ├── schema.prisma                # Prisma data model
│   └── migrations/                  # SQL migration history
├── prisma.config.js                 # Prisma 7 migration config (PrismaPg adapter)
├── docs/
│   ├── HLD.md                       # High Level Design
│   ├── LLD.md                       # This document
│   ├── architecture.md              # Architecture overview (original)
│   ├── authentication.md            # Auth flow deep-dive
│   ├── api-reference.md             # REST endpoint reference
│   ├── database.md                  # Database schema documentation
│   ├── security.md                  # Security controls
│   ├── deployment.md                # Docker + bare-metal deployment
│   └── development.md               # Local dev setup
├── logs/                            # Winston log files (gitignored)
├── uploads/                         # File uploads (gitignored)
├── .env                             # Environment variables (gitignored)
├── docker-compose.yml               # API + PostgreSQL + Redis
└── Dockerfile                       # 4-stage build (base→deps→build→production)
```

---

## 3. Module Internal Structure

Every domain module follows the same five-file layout:

```
src/modules/{name}/
├── {name}.route.js        # Express Router — URL binding + middleware chain
├── {name}.controller.js   # Request parsing + response formatting (thin)
├── {name}.service.js      # Business logic + domain rule enforcement
├── {name}.repository.js   # Prisma queries — ONLY layer that touches the DB
└── {name}.validator.js    # Joi schemas for all request shapes
```

### Layer contracts

```
┌──────────────────────────────────────────────────────────────────┐
│  Route           Express.Router — wires URL, HTTP verb,          │
│                  and ordered middleware array                     │
│  Input:  HTTP request                                            │
│  Output: calls next middleware                                   │
├──────────────────────────────────────────────────────────────────┤
│  Validator       validate(schema) factory wraps Joi.object()     │
│  Input:  req.body / req.params / req.query                       │
│  Output: validated+sanitized object, or 422 ValidationError      │
├──────────────────────────────────────────────────────────────────┤
│  Controller      async (req, res, next) → void                   │
│  Input:  req.*                                                   │
│  Output: calls service, then sendSuccess(res, data, code)        │
│  Never:  direct DB access, business rule enforcement             │
├──────────────────────────────────────────────────────────────────┤
│  Service         async function → data | throws ApiError         │
│  Input:  plain JS objects (never req/res)                        │
│  Output: domain objects                                          │
│  Never:  HTTP errors, direct DB calls                            │
├──────────────────────────────────────────────────────────────────┤
│  Repository      async function → data | null                    │
│  Input:  plain JS objects                                        │
│  Output: Prisma model objects                                    │
│  Never:  throws HTTP errors, contains business rules             │
└──────────────────────────────────────────────────────────────────┘
```

---

## 4. Express Application — Middleware Chain

`src/app.js` assembles the following middleware in order for every request:

```
Incoming HTTP Request
        │
        ▼
┌───────────────────┐
│  helmet()         │  9 security headers: CSP, HSTS, X-Frame-Options, etc.
└─────────┬─────────┘
          │
┌─────────▼─────────┐
│  hpp()            │  Prevents HTTP Parameter Pollution (removes duplicate params)
└─────────┬─────────┘
          │
┌─────────▼─────────┐
│  cors(options)    │  Validates Origin against CORS_ORIGIN env var (whitelist)
│                   │  Allows: GET, POST, PUT, PATCH, DELETE, OPTIONS
│                   │  Headers: Content-Type, Authorization
└─────────┬─────────┘
          │
┌─────────▼─────────┐
│  rateLimit        │  Global:   100 req / 15 min per IP → 429
│  (express-rate-   │  Auth:     10 req / 15 min per IP → 429
│   limit)          │  Applied separately to /api/v1/auth/* routes
└─────────┬─────────┘
          │
┌─────────▼─────────┐
│  express.json()   │  Parses JSON body, limit: 10 MB
│  express.urlen-   │  Parses URL-encoded body (forms)
│  coded()          │
└─────────┬─────────┘
          │
┌─────────▼─────────┐
│  requestLogger    │  Winston: logs method, URL, IP, response time (ms)
│  middleware       │  Format: { method, url, ip, duration, statusCode }
└─────────┬─────────┘
          │
┌─────────▼─────────┐
│  /api/v1/health   │  Healthcheck route — no auth, always 200
└─────────┬─────────┘
          │
┌─────────▼─────────┐
│  /api/docs        │  Swagger UI — development only
└─────────┬─────────┘
          │
┌─────────▼─────────┐
│  router (index)   │  Mounts all module routers under /api/v1/{resource}
└─────────┬─────────┘
          │
    [Per-route middleware: authenticate → authorize → validate → controller]
          │
┌─────────▼─────────┐
│  errorHandler     │  Catches ApiError and unexpected errors
│  middleware       │  Formats: { success, status, message, [stack] }
└─────────┬─────────┘
          │
        Response
```

---

## 5. Authentication Middleware — Detailed Design

### `src/middlewares/auth.middleware.js`

#### `authenticate(req, res, next)`

```
Extract token from Authorization header
  └── format: "Bearer <token>"
  └── missing → 401 Unauthorized

jwt.verify(token, JWT_ACCESS_SECRET)
  └── expired → 401 TokenExpiredError
  └── invalid → 401 JsonWebTokenError

Check blacklist (optional — for immediate revocation)
  └── Redis GET blacklist:{jti}
  └── found → 401 Unauthorized (token revoked)

Set req.user = { id, email, role }
  └── call next()
```

#### `authorize(...allowedRoles)(req, res, next)`

```
req.user must exist (authenticate ran first)
  └── missing → 401

allowedRoles.includes(req.user.role)
  └── false → 403 Forbidden
  └── true → next()
```

#### `authorizeOwnerOrRoles(paramKey, ...adminRoles)(req, res, next)`

```
req.user.id === parseInt(req.params[paramKey])  →  owner: pass
  OR
adminRoles.includes(req.user.role)              →  admin: pass
  else → 403 Forbidden
```

---

## 6. JWT Token Design

### `src/utils/jwtToken.js`

```javascript
// Access token payload
{
  id:    number,     // user PK
  email: string,
  role:  string,     // from ROLES constant
  iat:   number,     // issued-at (auto)
  exp:   number      // issued-at + 900s (15 min)
}

// Refresh token payload — same shape, different secret, longer TTL
{
  id:    number,
  email: string,
  role:  string,
  iat:   number,
  exp:   number      // issued-at + 604800s (7 days)
}
```

#### `buildTokenPair(user) → { accessToken, refreshToken }`

```
Sign access token:   jwt.sign(payload, JWT_ACCESS_SECRET,  { expiresIn: '15m' })
Sign refresh token:  jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '7d' })
Return both tokens
(Caller is responsible for persisting refresh token to Redis)
```

#### `verifyToken(token, secret) → decoded`

```
jwt.verify(token, secret)
  → valid:   return decoded payload
  → expired: throw TokenExpiredError (caller catches → 401)
  → invalid: throw JsonWebTokenError (caller catches → 401)
```

---

## 7. Redis Key Schema

All keys use colon-separated namespacing. TTL is always set atomically with the SET command (`EX` option).

```
┌──────────────────────────────┬──────────────────────────────────┬────────────┐
│ Key Pattern                  │ Value                            │ TTL        │
├──────────────────────────────┼──────────────────────────────────┼────────────┤
│ refresh_token:{userId}       │ JWT refresh token string         │ 7 days     │
│ otp:{email}                  │ 6-digit numeric string           │ 10 minutes │
│ blacklist:{jti}              │ "1" (presence = revoked)         │ AT expiry  │
│ [future] session:{sessionId} │ JSON user object                 │ configurable│
│ [future] cache:{resource}:{id}│ JSON response body              │ per-route  │
└──────────────────────────────┴──────────────────────────────────┴────────────┘
```

### Redis client configuration (`src/config/redis.js`)

```javascript
// Connection
host:          REDIS_HOST     // default: 127.0.0.1
port:          REDIS_PORT     // default: 6379
password:      REDIS_PASSWORD // required in production
db:            REDIS_DB       // default: 0
lazyConnect:   true           // does not connect until connectRedis() called

// Retry strategy
retryStrategy(times) {
  if (times > 5) return null;         // stop after 5 failures
  return Math.min(times * 200, 2000); // exponential backoff, max 2 s
}
```

---

## 8. Database — Prisma Configuration

### `src/config/database.js`

```javascript
// pg.Pool settings
{
  host:                   DBHOST,
  port:                   DBPORT,
  user:                   DBUSERNAME,
  password:               DBPASSWORD,
  database:               DBNAME,
  max:                    NODE_ENV === 'production' ? 15 : 5,
  idleTimeoutMillis:      30000,   // 30 s idle before closing connection
  connectionTimeoutMillis: 5000,   // 5 s max wait for a connection
}

// Prisma 7 adapter
adapter = new PrismaPg(pgPool)
prisma  = new PrismaClient({ adapter })
```

### `prisma.config.js` — migration config

```javascript
// Required for Prisma 7 — url field removed from schema.prisma
export default defineConfig({
  earlyAccess: true,
  schema: './prisma/schema.prisma',
  migrate: {
    async adapter() {
      const pool = new pg.Pool({ connectionString: DATABASE_URL });
      return new PrismaPg(pool, { schema: 'public' });
    }
  }
});
```

### Schema — multi-schema layout

```
PostgreSQL
├── auth schema
│   └── users        (id, fullName, email, password, phone, role, isActive, timestamps)
└── public schema
    ├── patients      (id, userId, mrn, dob, gender, bloodGroup, address, emergencyContact)
    ├── doctors       (id, userId, specialization, qualification, licenseNo, department)
    ├── appointments  (id, patientId, doctorId, type, scheduledAt, status, notes)
    ├── opd_visits    (id, appointmentId, patientId, doctorId, symptoms, diagnosis, prescription)
    ├── ipd_admissions(id, patientId, doctorId, wardId, bedId, admittedAt, dischargedAt)
    ├── bills         (id, patientId, totalAmount, paidAmount, status, type)
    ├── bill_items    (id, billId, description, quantity, unitPrice, total)
    ├── medicines     (id, name, genericName, category, stock, unitPrice, expiryDate)
    ├── dispensations (id, patientId, doctorId, medicineId, quantity, dispensedAt)
    ├── lab_tests     (id, name, description, price, turnaroundHours)
    └── lab_orders    (id, patientId, doctorId, testId, orderedAt, status, result, reportUrl)
```

---

## 9. Cluster / Process Model

### `src/server.js`

```
NODE_ENV=production
  └── cluster.isPrimary
        ├── fork() × os.cpus().length   (1 worker per CPU core)
        └── cluster.on('exit') → fork() (auto-restart crashed workers)

NODE_ENV=development
  └── single process (no cluster overhead)

Each worker (primary or single):
  connectDB()      → pg.Pool + Prisma adapter
  connectRedis()   → ioredis client
  app.listen(PORT) → Express server

Graceful shutdown (SIGTERM / SIGINT):
  server.close()   → stop accepting new connections
  disconnectDB()   → close Prisma + pg pool
  process.exit(0)
  setTimeout(process.exit(1), 10000)  → hard kill after 10 s
```

---

## 10. Load Balancer — Nginx Configuration (LLD)

### Frontend Nginx (serves React SPA + proxies API)

```nginx
upstream api_gateway {
    least_conn;
    server api-gateway:80;
    keepalive 32;
}

server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    # React SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy API calls to API Gateway
    location /api/ {
        proxy_pass         http://api_gateway;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_read_timeout 30s;
        proxy_send_timeout 30s;
    }
}
```

### API Gateway Nginx (routes to Node API cluster)

```nginx
upstream node_api_cluster {
    least_conn;
    server node-api-1:5000 max_fails=3 fail_timeout=30s;
    server node-api-2:5000 max_fails=3 fail_timeout=30s;
    server node-api-3:5000 max_fails=3 fail_timeout=30s;
    keepalive 64;
}

server {
    listen 80;

    # Global rate limiting
    limit_req_zone $binary_remote_addr zone=global:10m rate=100r/m;
    limit_req_zone $binary_remote_addr zone=auth:10m   rate=10r/m;

    location /api/v1/auth/ {
        limit_req zone=auth burst=5 nodelay;
        proxy_pass http://node_api_cluster;
        include    /etc/nginx/proxy_params;
    }

    location /api/ {
        limit_req zone=global burst=20 nodelay;
        proxy_pass http://node_api_cluster;
        include    /etc/nginx/proxy_params;
    }

    location /api/v1/health {
        proxy_pass http://node_api_cluster;
        access_log off;
    }
}

# /etc/nginx/proxy_params
proxy_http_version 1.1;
proxy_set_header   Connection        "";
proxy_set_header   Host              $host;
proxy_set_header   X-Real-IP         $remote_addr;
proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
proxy_set_header   X-Forwarded-Proto $scheme;
proxy_read_timeout 30s;
proxy_connect_timeout 5s;
```

---

## 11. API Modules — Endpoint Map

### Auth (`/api/v1/auth`)

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| POST | /register | — | — | Create user account |
| POST | /login | — | — | Issue token pair |
| POST | /logout | ✓ | any | Invalidate refresh token |
| POST | /refresh | — | — | Rotate token pair |
| POST | /forgot-password | — | — | Send OTP email |
| POST | /verify-otp | — | — | Verify OTP → reset token |
| POST | /reset-password | — | — | Set new password using OTP |
| POST | /change-password | ✓ | any | Change password (authenticated) |

### Users (`/api/v1/users`)

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| GET | / | ✓ | admin, super_admin | List all users |
| GET | /:id | ✓ | admin, owner | Get user by ID |
| PUT | /:id | ✓ | admin, owner | Update user |
| DELETE | /:id | ✓ | super_admin | Delete user |
| PATCH | /:id/role | ✓ | super_admin | Change user role |

### Patients (`/api/v1/patients`)

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| POST | / | ✓ | admin, receptionist | Register patient |
| GET | / | ✓ | admin, doctor, nurse | List patients |
| GET | /:id | ✓ | admin, doctor, nurse, owner | Get patient |
| PUT | /:id | ✓ | admin, receptionist | Update patient |
| DELETE | /:id | ✓ | super_admin | Delete patient |

### Doctors (`/api/v1/doctors`)

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| POST | / | ✓ | admin, super_admin | Create doctor profile |
| GET | / | ✓ | any | List doctors |
| GET | /:id | ✓ | any | Get doctor by ID |
| PUT | /:id | ✓ | admin, owner | Update doctor profile |

### Appointments (`/api/v1/appointments`)

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| POST | / | ✓ | receptionist, admin | Book appointment |
| GET | / | ✓ | admin, doctor, receptionist | List appointments |
| GET | /:id | ✓ | admin, doctor, patient | Get appointment |
| PATCH | /:id/status | ✓ | doctor, admin | Update appointment status |
| DELETE | /:id | ✓ | admin | Cancel appointment |

### OPD (`/api/v1/opd`)

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| POST | / | ✓ | doctor | Create OPD visit |
| GET | / | ✓ | admin, doctor, nurse | List visits |
| GET | /:id | ✓ | admin, doctor, nurse | Get visit |
| PUT | /:id | ✓ | doctor | Update visit |

### IPD (`/api/v1/ipd`)

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| POST | / | ✓ | admin, nurse | Admit patient |
| GET | / | ✓ | admin, doctor, nurse | List admissions |
| GET | /:id | ✓ | admin, doctor, nurse | Get admission |
| PATCH | /:id/discharge | ✓ | doctor, admin | Discharge patient |

### Billing (`/api/v1/billing`)

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| POST | / | ✓ | admin, receptionist | Create bill |
| GET | / | ✓ | admin, receptionist | List bills |
| GET | /:id | ✓ | admin, receptionist, owner | Get bill |
| POST | /:id/items | ✓ | admin, receptionist | Add bill item |
| PATCH | /:id/payment | ✓ | admin, receptionist | Record payment |

### Pharmacy (`/api/v1/pharmacy`)

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| POST | /medicines | ✓ | admin, pharmacist | Add medicine to stock |
| GET | /medicines | ✓ | admin, pharmacist, doctor | List medicines |
| PUT | /medicines/:id | ✓ | admin, pharmacist | Update medicine |
| POST | /dispense | ✓ | pharmacist | Dispense medicine to patient |
| GET | /dispense | ✓ | admin, pharmacist | List dispensations |

### Laboratory (`/api/v1/laboratory`)

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| POST | /tests | ✓ | admin | Add lab test type |
| GET | /tests | ✓ | any | List lab tests |
| POST | /orders | ✓ | doctor | Order lab test for patient |
| GET | /orders | ✓ | admin, lab_tech, doctor | List orders |
| PATCH | /orders/:id/result | ✓ | lab_tech | Upload lab result |

### Reports (`/api/v1/reports`)

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| GET | /revenue | ✓ | admin, super_admin | Revenue report (date range) |
| GET | /patients | ✓ | admin | Patient statistics |
| GET | /appointments | ✓ | admin, doctor | Appointment summary |
| GET | /pharmacy | ✓ | admin, pharmacist | Pharmacy usage report |

---

## 12. Validation — Joi Schema Contract

`src/middlewares/validation.middleware.js` exports a factory:

```javascript
// Usage in route:
router.post('/', validate(createPatientSchema), controller.create);

// validate() implementation:
function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly:     false,   // collect all errors, not just first
      stripUnknown:   true,    // remove undeclared fields
      allowUnknown:   false,   // reject unknown fields after strip
    });
    if (error) {
      return next(new ValidationError(error.details.map(d => d.message)));
    }
    req.body = value;          // replace body with sanitized value
    next();
  };
}
```

Every module's `.validator.js` exports Joi schemas:

```javascript
// Pattern: one schema per route shape
export const createPatientSchema = Joi.object({
  userId:           Joi.number().integer().required(),
  dateOfBirth:      Joi.date().iso().required(),
  gender:           Joi.string().valid('male', 'female', 'other').required(),
  bloodGroup:       Joi.string().valid('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
  address:          Joi.string().max(500),
  emergencyContact: Joi.string().max(20),
});
```

---

## 13. Error Handling — Design

### `src/utils/ApiError.js`

```javascript
class ApiError extends Error {
  constructor(statusCode, message, isOperational = true) {
    super(message);
    this.statusCode  = statusCode;
    this.isOperational = isOperational;
  }
}

// Subclasses (all isOperational = true → safe to expose message)
class NotFoundError       extends ApiError { constructor(m) { super(404, m) } }
class UnauthorizedError   extends ApiError { constructor(m) { super(401, m) } }
class ForbiddenError      extends ApiError { constructor(m) { super(403, m) } }
class ValidationError     extends ApiError { constructor(m) { super(422, m) } }
class ConflictError       extends ApiError { constructor(m) { super(409, m) } }
class BadRequestError     extends ApiError { constructor(m) { super(400, m) } }
```

### `src/middlewares/error.middleware.js`

```javascript
// Decision tree
if (err.isOperational) {
  // ApiError subclass — safe message
  res.status(err.statusCode).json({
    success: false, status: err.statusCode, message: err.message
  });
} else {
  // Unknown error — hide details in production
  const msg = NODE_ENV === 'production' ? 'Internal Server Error' : err.message;
  res.status(500).json({
    success: false, status: 500, message: msg,
    stack: NODE_ENV !== 'production' ? err.stack : undefined
  });
}
```

All async controllers are wrapped in Express 5's native async error handling — no need for `try/catch` boilerplate in each controller.

---

## 14. Logging Design

### `src/config/logger.js`

```javascript
winston.createLogger({
  level:  LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    // Console — development only (colorized, simple)
    new winston.transports.Console({ silent: NODE_ENV === 'production' }),

    // app-YYYY-MM-DD.log — all levels, 14-day / 20MB rotation
    new DailyRotateFile({ filename: 'logs/app-%DATE%.log', maxSize: '20m', maxFiles: '14d' }),

    // error-YYYY-MM-DD.log — errors only, 30-day retention
    new DailyRotateFile({ filename: 'logs/error-%DATE%.log', level: 'error', maxFiles: '30d' }),
  ],
  exceptionHandlers: [ new DailyRotateFile({ filename: 'logs/exceptions-%DATE%.log' }) ],
  rejectionHandlers: [ new DailyRotateFile({ filename: 'logs/rejections-%DATE%.log' }) ],
});
```

### Log entry structure (JSON)

```json
{
  "level": "info",
  "message": "Incoming request",
  "method": "GET",
  "url": "/api/v1/patients",
  "ip": "203.0.113.5",
  "duration": 42,
  "statusCode": 200,
  "timestamp": "2026-06-24T10:00:00.000Z"
}
```

---

## 15. Sequence Diagrams — Major Flows

### 15.1 User Login

```
Client         API Gateway     Node API          Redis           PostgreSQL
  │                │               │                │                │
  │  POST /auth/login             │                │                │
  │  {email,password}             │                │                │
  │──────────────>│               │                │                │
  │               │  rate check   │                │                │
  │               │──────────────>│                │                │
  │               │               │  findByEmail   │                │
  │               │               │────────────────────────────────>│
  │               │               │<────────────────────────────────│
  │               │               │  bcrypt.compare()              │
  │               │               │  buildTokenPair()              │
  │               │               │  SET refresh_token:{id}        │
  │               │               │────────────────>│              │
  │               │               │<────────────────│              │
  │<──────────────────────────────│                │                │
  │  200 {accessToken,refreshToken,user}           │                │
```

### 15.2 Authenticated Request (patient list)

```
Client         API Gateway     Node API          Redis           PostgreSQL
  │                │               │                │                │
  │  GET /api/v1/patients         │                │                │
  │  Authorization: Bearer <AT>   │                │                │
  │──────────────>│               │                │                │
  │               │  forward      │                │                │
  │               │──────────────>│                │                │
  │               │               │  authenticate()│                │
  │               │               │  jwt.verify(AT)│                │
  │               │               │  (no Redis hit — stateless)     │
  │               │               │  authorize('admin','doctor')    │
  │               │               │  validate(schema)               │
  │               │               │  service.list()│                │
  │               │               │  repo.findMany()               │
  │               │               │────────────────────────────────>│
  │               │               │<────────────────────────────────│
  │<──────────────────────────────│                │                │
  │  200 {success:true,data:[...]}│                │                │
```

### 15.3 Token Refresh

```
Client         API Gateway     Node API          Redis
  │                │               │                │
  │  POST /auth/refresh            │                │
  │  {refreshToken}                │                │
  │──────────────>│               │                │
  │               │──────────────>│                │
  │               │               │  jwt.verify(RT, REFRESH_SEC)
  │               │               │  decode → userId=42
  │               │               │  GET refresh_token:42
  │               │               │────────────────>│
  │               │               │<── storedToken ─│
  │               │               │  storedToken === RT? ✓
  │               │               │  buildTokenPair()
  │               │               │  SET refresh_token:42 (new RT)
  │               │               │────────────────>│
  │<──────────────────────────────│                │
  │  200 {accessToken, refreshToken}               │
```

### 15.4 OTP Password Reset

```
Client         Node API          Redis              Email (SMTP)
  │                │                │                    │
  │  POST /auth/forgot-password     │                    │
  │  {email}       │                │                    │
  │───────────────>│                │                    │
  │                │  findUserByEmail                    │
  │                │  generateOTP(6) = "847291"          │
  │                │  SET otp:{email} EX 600             │
  │                │────────────────>│                    │
  │                │  sendOTPEmail() │                    │
  │                │─────────────────────────────────────>│
  │<───────────────│                │                    │
  │  200 {message, email: "h***@x.com"}                 │
  │                │                │                    │
  │  POST /auth/verify-otp          │                    │
  │  {email, otp:"847291"}          │                    │
  │───────────────>│                │                    │
  │                │  GET otp:{email}                    │
  │                │────────────────>│                    │
  │                │<── "847291" ───│                    │
  │                │  match ✓ → sign resetToken          │
  │<───────────────│                │                    │
  │  200 {resetToken}               │                    │
  │                │                │                    │
  │  POST /auth/reset-password      │                    │
  │  {email, otp, newPassword}      │                    │
  │───────────────>│                │                    │
  │                │  verify OTP again                   │
  │                │  bcrypt.hash(newPassword, 12)       │
  │                │  updatePassword()                   │
  │                │  DEL otp:{email}                    │
  │                │────────────────>│                    │
  │<───────────────│                │                    │
  │  200 {message:"Password reset successfully"}         │
```

### 15.5 Logout

```
Client         Node API          Redis
  │                │                │
  │  POST /auth/logout              │
  │  Authorization: Bearer <AT>     │
  │───────────────>│                │
  │                │  authenticate()│
  │                │  jwt.verify(AT)│
  │                │  decode userId  │
  │                │  DEL refresh_token:{userId}
  │                │────────────────>│
  │<───────────────│                │
  │  204 No Content│                │
```

---

## 16. Response Shape Contract

### Success

```javascript
// src/utils/response.js → sendSuccess(res, data, statusCode, message)
{
  "success": true,
  "status":  200,           // or 201
  "message": "Operation successful",
  "data":    { ... },       // null for 204
  "timestamp": "2026-06-24T10:00:00.000Z"
}
```

### Error

```javascript
// src/middlewares/error.middleware.js
{
  "success":   false,
  "status":    4xx | 500,
  "message":   "Human-readable error message",
  "timestamp": "2026-06-24T10:00:00.000Z",
  "stack":     [...]        // development only
}
```

### Paginated list

```javascript
{
  "success":    true,
  "status":     200,
  "data":       [ ... ],
  "pagination": {
    "page":     1,
    "limit":    20,
    "total":    350,
    "pages":    18
  }
}
```

---

## 17. Environment Variables — Full Reference

| Variable | Required | Default | Used In |
|---|---|---|---|
| `NODE_ENV` | Yes | development | cluster mode, error verbosity |
| `WEBSERVER_PORT` | No | 5000 | server.js listen port |
| `WEBSERVER_EXPOSED_PORT` | No | 3000 | docker-compose host mapping |
| `LOG_LEVEL` | No | info | logger.js |
| `CORS_ORIGIN` | No | * | app.js cors() config |
| `DATABASE_URL` | Yes | — | prisma.config.js migrations |
| `DBHOST` | Yes | localhost | database.js pg.Pool |
| `DBPORT` | No | 5432 | database.js pg.Pool |
| `DBUSERNAME` | Yes | — | database.js pg.Pool |
| `DBPASSWORD` | Yes | — | database.js pg.Pool |
| `DBNAME` | Yes | hmis_db | database.js pg.Pool |
| `JWT_ACCESS_SECRET` | Yes | — | jwtToken.js sign/verify |
| `JWT_REFRESH_SECRET` | Yes | — | jwtToken.js sign/verify |
| `REDIS_HOST` | No | 127.0.0.1 | redis.js |
| `REDIS_PORT` | No | 6379 | redis.js |
| `REDIS_PASSWORD` | No | — | redis.js (required in prod) |
| `REDIS_DB` | No | 0 | redis.js |
| `EMAIL_HOST` | No | — | email.js SMTP |
| `EMAIL_PORT` | No | 587 | email.js SMTP |
| `EMAIL_SECURE` | No | false | email.js (true for port 465) |
| `EMAIL_USER` | No | — | email.js SMTP auth |
| `EMAIL_PASSWORD` | No | — | email.js SMTP auth |
| `EMAIL_FROM` | No | — | email.js from address |

---

## 18. Docker Compose — Service Graph

```
┌─────────────────────────────────────────────────────┐
│                   hmis-network (bridge)             │
│                                                     │
│  ┌────────────┐  depends_on  ┌───────────────────┐ │
│  │    api     │──────────────│    postgres        │ │
│  │  Node 22   │  (healthy)   │  postgres:16-alpine│ │
│  │  Port 5000 │              │  Port 5432         │ │
│  │            │──────────────│    redis           │ │
│  └────────────┘  (healthy)   │  redis:7-alpine    │ │
│                              │  Port 6379         │ │
│                              └───────────────────┘ │
└─────────────────────────────────────────────────────┘

Volumes:
  postgres_data → /var/lib/postgresql/data
  logs          → /app/logs
  uploads       → /app/uploads
```

Health checks:
- `postgres`: `pg_isready -U $DBUSERNAME -d $DBNAME`
- `redis`: `redis-cli ping`
- `api`: `curl -f http://localhost:5000/api/v1/health`

---

## 19. Constants Reference

`src/utils/constants.js` is the single source of truth for all enumerated values:

```javascript
ROLES = {
  SUPER_ADMIN:   'super_admin',
  ADMIN:         'admin',
  DOCTOR:        'doctor',
  NURSE:         'nurse',
  PHARMACIST:    'pharmacist',
  LAB_TECH:      'lab_technician',
  RECEPTIONIST:  'receptionist',
  PATIENT:       'patient',
}

STATUS = {
  APPOINTMENT: { SCHEDULED, CONFIRMED, COMPLETED, CANCELLED, NO_SHOW },
  IPD:         { ADMITTED, DISCHARGED, TRANSFERRED },
  BILL:        { PENDING, PARTIAL, PAID, CANCELLED },
  LAB_ORDER:   { PENDING, IN_PROGRESS, COMPLETED, CANCELLED },
}

REDIS_KEYS = {
  REFRESH_TOKEN: (userId) => `refresh_token:${userId}`,
  OTP:           (email)  => `otp:${email}`,
  BLACKLIST:     (jti)    => `blacklist:${jti}`,
}

TOKEN_EXPIRY = {
  ACCESS:  '15m',   // 900 s
  REFRESH: '7d',    // 604800 s
  OTP:     600,     // 10 min (seconds for Redis EX)
}
```
