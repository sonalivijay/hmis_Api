# HMIS — High Level Design (HLD)

## 1. Purpose

This document describes the high-level system architecture of the Hospital Management Information System (HMIS). It covers component topology, inter-service communication, security boundaries, data flow, and scaling strategy. This is the starting point for any architectural decision or infrastructure change.

---

## 2. System Overview

HMIS is a multi-tier, horizontally scalable web application. The system handles hospital workflows: patient registration, appointments, OPD/IPD care, billing, pharmacy, laboratory, and reporting. All state is externalized (PostgreSQL + Redis), so every application tier is stateless and independently scalable.

---

## 3. High-Level Architecture Diagram

```
                        ┌──────────────────────────────────────────────────────────┐
                        │                     INTERNET / CLIENT                    │
                        │         Browsers · Mobile Apps · Third-party Systems     │
                        └──────────────────────────┬───────────────────────────────┘
                                                   │ HTTPS (443)
                        ┌──────────────────────────▼───────────────────────────────┐
                        │                    LOAD BALANCER (LB)                    │
                        │              Nginx / AWS ALB / Cloudflare LB             │
                        │     • SSL Termination   • DDoS Protection                │
                        │     • Health Checks     • Sticky Sessions (disabled)     │
                        └──────────┬───────────────────────────────────────────────┘
                                   │
              ┌────────────────────┼────────────────────┐
              │                    │                    │
  ┌───────────▼──────┐  ┌──────────▼────────┐  ┌───────▼───────────┐
  │  React Frontend  │  │  React Frontend   │  │  React Frontend   │
  │      (R1)        │  │      (R2)         │  │      (R3)         │
  │  Node 22 / Nginx │  │  Node 22 / Nginx  │  │  Node 22 / Nginx  │
  │  Port: 80/443    │  │  Port: 80/443     │  │  Port: 80/443     │
  └───────────┬──────┘  └──────────┬────────┘  └───────┬───────────┘
              │                    │                    │
              └────────────────────┼────────────────────┘
                                   │ HTTP/REST (API calls)
                        ┌──────────▼───────────────────────────────────────────────┐
                        │                     API GATEWAY                          │
                        │         Nginx / Kong / AWS API Gateway                   │
                        │  • Rate Limiting    • Request Routing                    │
                        │  • Auth Header Forward   • CORS Enforcement              │
                        │  • Request Logging  • Circuit Breaker (optional)         │
                        └──────────┬───────────────────────────────────────────────┘
                                   │
              ┌────────────────────┼────────────────────┐
              │                    │                    │
  ┌───────────▼──────┐  ┌──────────▼────────┐  ┌───────▼───────────┐
  │   Node.js API    │  │   Node.js API     │  │   Node.js API     │
  │      (N1)        │  │      (N2)         │  │      (N3)         │
  │  Express 5       │  │  Express 5        │  │  Express 5        │
  │  Cluster Mode    │  │  Cluster Mode     │  │  Cluster Mode     │
  │  Port: 5000      │  │  Port: 5000       │  │  Port: 5000       │
  └───────────┬──────┘  └──────────┬────────┘  └───────┬───────────┘
              │                    │                    │
              └────────────────────┼────────────────────┘
                                   │
              ┌────────────────────┼────────────────────┐
              │                                         │
  ┌───────────▼──────────────────┐      ┌──────────────▼────────────────┐
  │         Redis Cluster        │      │    PostgreSQL (Primary +       │
  │  • Refresh Tokens            │      │    Read Replicas)              │
  │  • OTP (10-min TTL)          │      │  • Schema: auth  (users,roles) │
  │  • Token Blacklist           │      │  • Schema: public (domain)     │
  │  • Session Cache             │      │  • Connection Pool: 15/node    │
  │  Port: 6379                  │      │  Port: 5432                    │
  └──────────────────────────────┘      └───────────────────────────────┘
                                   │
              ┌────────────────────┼────────────────────┐
              │                                         │
  ┌───────────▼──────────────────┐      ┌──────────────▼────────────────┐
  │       Email Service          │      │     File / Object Storage      │
  │    SMTP (Nodemailer)         │      │   Local uploads/ or AWS S3     │
  │  • OTP emails                │      │  • Lab reports, prescriptions  │
  │  • Notifications             │      │  • Document attachments        │
  └──────────────────────────────┘      └───────────────────────────────┘
```

---

## 4. Tier Responsibilities

### 4.1 Load Balancer (LB)

| Responsibility | Detail |
|---|---|
| SSL termination | HTTPS → HTTP internally; certificates managed at LB |
| Routing | Distributes traffic to React Frontend replicas (R1–R3) |
| Health checks | Probes `/health` on each upstream; removes failed nodes |
| DDoS / rate limiting | First line of defense; drops obvious abuse |
| HTTP → HTTPS redirect | Forces all traffic to TLS |

**Sticky sessions are disabled** — the frontend and API are fully stateless.

### 4.2 React Frontend (R1, R2, R3)

| Aspect | Detail |
|---|---|
| Technology | React 18 + Vite (or CRA), served via Nginx static hosting |
| Auth | Stores JWT access token in memory (not localStorage) to prevent XSS theft |
| Token storage | Refresh token in httpOnly cookie or secure memory |
| API calls | All calls go through the API Gateway on `/api/*` |
| Scaling | Identical stateless replicas; add/remove without coordination |
| Health | Nginx serves `200` on `GET /` — used for LB health probe |

### 4.3 API Gateway

| Responsibility | Detail |
|---|---|
| Rate limiting | Global: 100 req/15 min; Auth endpoints: 10 req/15 min |
| Routing | Forwards `/api/v1/*` to Node API cluster (round-robin) |
| CORS enforcement | Validates `Origin` header against whitelist |
| Header forwarding | `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto` |
| Circuit breaker | Stops routing to a failing Node API node (optional, via Kong) |
| Auth header passthrough | JWT `Authorization` header forwarded transparently |

### 4.4 Node.js API (N1, N2, N3)

| Aspect | Detail |
|---|---|
| Framework | Express 5 (async-native error handling) |
| Process model | Node.js `cluster` — 1 worker per CPU core |
| Auth | Verifies JWT access token on every protected route |
| Business logic | Enforces hospital domain rules via service layer |
| DB access | Prisma 7 with `@prisma/adapter-pg` → PostgreSQL connection pool |
| Cache access | ioredis → Redis for token storage, OTP, blacklist checks |
| Scaling | All three nodes are identical; shared state is in Redis + PostgreSQL |

### 4.5 Redis

| Key Pattern | Purpose | TTL |
|---|---|---|
| `refresh_token:{userId}` | JWT refresh token (rotated on each use) | 7 days |
| `otp:{email}` | 6-digit password-reset OTP | 10 minutes |
| `blacklist:{jti}` | Revoked JWT access token JTI | Until original expiry |
| Future: `cache:{resource}:{id}` | Application-level response cache | Per resource |

### 4.6 PostgreSQL

| Schema | Tables | Purpose |
|---|---|---|
| `auth` | `users`, `roles` | Authentication and identity |
| `public` | `patients`, `doctors`, `appointments`, `opd_visits`, `ipd_admissions`, `bills`, `bill_items`, `medicines`, `dispensations`, `lab_tests`, `lab_orders` | Hospital domain data |

Connection pool: 15 connections per Node API instance (N1, N2, N3 = 45 total maximum).

---

## 5. Request Flow — Authenticated API Call

```
Browser
  │
  │  HTTPS GET https://hmis.hospital.com/api/v1/patients
  │  Authorization: Bearer <access-token>
  │
  ▼
Load Balancer                  (SSL terminated, forwarded as HTTP)
  │
  ▼
React Frontend Nginx           (passes /api/* to API Gateway — does NOT handle this)
  │
  ▼
API Gateway                    (validates rate limit, forwards headers)
  │
  ▼
Node.js API (round-robin)
  │
  ├── Helmet               sets security headers
  ├── CORS                 validates Origin
  ├── Rate Limiter         checks req/IP counter
  ├── Body Parser          parses JSON body
  ├── Request Logger       logs to Winston
  ├── Router               matches /api/v1/patients
  ├── authenticate()       jwt.verify(token, ACCESS_SECRET) → req.user
  ├── authorize('admin')   checks req.user.role
  ├── validate(schema)     Joi validates query/params
  ├── Controller           extracts input, calls service
  ├── Service              applies business rules
  └── Repository           Prisma → PostgreSQL
                               │
                           Response JSON
                               │
  ◄──────────────────────────────────────────
  200 OK { success: true, data: [...] }
```

---

## 6. JWT Authentication Architecture

```
                  ┌─────────────────────────────────┐
                  │           Login Flow             │
                  └────────────────┬────────────────┘
                                   │
                  POST /auth/login {email, password}
                                   │
                    ┌──────────────▼──────────────┐
                    │   Validate credentials       │
                    │   bcrypt.compare (12 rounds) │
                    └──────────────┬──────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │   buildTokenPair(user)       │
                    │   AT: JWT 15m (ACCESS_SEC)   │
                    │   RT: JWT 7d (REFRESH_SEC)   │
                    └──────────────┬──────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │   Redis SET                  │
                    │   refresh_token:{userId}     │
                    │   EX 604800 (7 days)         │
                    └──────────────┬──────────────┘
                                   │
                  Response: { accessToken, refreshToken }


                  ┌─────────────────────────────────┐
                  │     Authenticated Request        │
                  └────────────────┬────────────────┘
                                   │
                  Authorization: Bearer <AT>
                                   │
                    ┌──────────────▼──────────────┐
                    │   jwt.verify(AT, ACCESS_SEC) │
                    │   → decode: {id, email, role}│
                    │   → check blacklist:{jti}    │
                    └──────────────┬──────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │   authorize(role)            │
                    │   req.user.role ∈ allowedSet │
                    └──────────────┬──────────────┘
                                   │
                              Controller


                  ┌─────────────────────────────────┐
                  │       Token Refresh Flow         │
                  └────────────────┬────────────────┘
                                   │
                  POST /auth/refresh { refreshToken }
                                   │
                    ┌──────────────▼──────────────┐
                    │   jwt.verify(RT, REFRESH_SEC)│
                    │   decode → userId            │
                    └──────────────┬──────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │   Redis GET                  │
                    │   refresh_token:{userId}     │
                    │   stored === presented? ✓    │
                    └──────────────┬──────────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │   Issue new token pair       │
                    │   Redis SET new RT           │
                    │   (old RT invalidated)       │
                    └──────────────┬──────────────┘
                                   │
                  Response: { accessToken, refreshToken }
```

---

## 7. Role-Based Access Control (RBAC)

```
super_admin ──┐
              ├── Full system access
admin ─────────┤
              │
doctor ────────┼── Clinical data (patients, OPD, IPD, lab, prescriptions)
nurse ─────────┤
              │
pharmacist ────┼── Pharmacy (medicines, dispensation)
lab_tech ──────┤
              │
receptionist ──┼── Registration, appointments, billing
              │
patient ───────┘── Self-service (own profile, appointments)
```

Enforced at the API layer via `authorize(...roles)` middleware. The JWT payload carries `role` — no database lookup on every request.

---

## 8. Scalability Strategy

### Horizontal scaling

| Tier | Scale method |
|---|---|
| React Frontend | Add more Nginx replicas; LB distributes traffic |
| API Gateway | Scale as a single reverse proxy or use managed service (Kong, AWS) |
| Node.js API | Add more Node instances (N4, N5…); all stateless |
| Redis | Redis Cluster (sharding) or Redis Sentinel (HA) |
| PostgreSQL | Read replicas for report queries; connection pooling via PgBouncer |

### Stateless design

All application state lives in Redis (tokens, OTP) or PostgreSQL (data). No in-memory session. Any Node API node can serve any request.

### Process-level scaling (per node)

Each Node API instance runs `cluster` mode: 1 OS process per CPU core. A 4-core server runs 4 Express workers, sharing the same port via OS round-robin.

---

## 9. Security Architecture

| Layer | Control |
|---|---|
| Network | TLS everywhere; HTTPS-only via LB redirect |
| Gateway | Rate limiting, CORS, HTTP parameter pollution (HPP) |
| Application | Helmet headers, JWT verification, RBAC |
| Input | Joi schema validation on every request body/params/query |
| Credentials | Passwords: bcrypt 12 rounds; Tokens: HS256 JWT with strong secrets |
| Tokens | Access token: 15 min; Refresh: rotated on use + stored in Redis |
| OTP | crypto.randomInt (CSPRNG), 10-min TTL, single-use |
| Database | Parameterized queries via Prisma (SQL injection prevented) |
| Container | Non-root user (UID 1000), minimal Alpine image |

---

## 10. Technology Stack Summary

| Component | Technology | Version |
|---|---|---|
| Runtime | Node.js | 22 LTS |
| API Framework | Express | 5.x |
| ORM | Prisma | 7.x |
| Database driver | @prisma/adapter-pg | 7.x |
| Database | PostgreSQL | 16 |
| Cache / Token store | Redis | 7.x |
| Redis client | ioredis | latest |
| Auth | jsonwebtoken | latest |
| Password hash | bcryptjs | 12 rounds |
| Validation | Joi | latest |
| Logging | Winston + daily-rotate | latest |
| API Docs | swagger-jsdoc + swagger-ui | latest |
| Frontend | React 18 + Vite | 18.x / 5.x |
| Reverse proxy | Nginx | 1.25+ |
| Containerization | Docker + docker-compose | latest |
| Process manager | Node cluster / PM2 | built-in / latest |

---

## 11. Deployment Topology

```
┌──────────────────────────────────────────────────────────────────────┐
│                        Production Cluster                            │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │  Load Balancer (1 instance — managed service or HA pair)     │   │
│  │  Port 443 (HTTPS) → Port 80 (HTTP internal)                  │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐               │
│  │   React R1  │   │   React R2  │   │   React R3  │               │
│  │  (Docker)   │   │  (Docker)   │   │  (Docker)   │               │
│  └─────────────┘   └─────────────┘   └─────────────┘               │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │  API Gateway (Nginx upstream / Kong)                         │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐               │
│  │  Node API   │   │  Node API   │   │  Node API   │               │
│  │    N1       │   │    N2       │   │    N3       │               │
│  │  (Docker)   │   │  (Docker)   │   │  (Docker)   │               │
│  │  4 workers  │   │  4 workers  │   │  4 workers  │               │
│  └─────────────┘   └─────────────┘   └─────────────┘               │
│                                                                      │
│  ┌──────────────────────────┐   ┌───────────────────────────────┐   │
│  │  Redis 7 Cluster         │   │  PostgreSQL 16 (Primary +     │   │
│  │  (or Sentinel HA pair)   │   │  1 Read Replica)              │   │
│  └──────────────────────────┘   └───────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 12. Failure Modes and Recovery

| Failure | Impact | Recovery |
|---|---|---|
| Single React replica down | LB removes from pool; other replicas serve traffic | LB health check + auto-restart |
| Single Node API node down | API Gateway removes from upstream; other nodes serve | Watchdog restart + LB health check |
| Node.js worker crash | Primary process forks a replacement worker | Built-in cluster auto-fork |
| Redis unavailable | Auth fails (token verification fails) | Redis HA (Sentinel); access tokens still verifiable for 15 min |
| PostgreSQL primary down | All write operations fail | Read replica promotion (manual or automated) |
| API Gateway overload | Rate limiter triggers; clients get 429 | Managed gateway auto-scales |

---

## 13. Observability

| Signal | Tool | Detail |
|---|---|---|
| Application logs | Winston + daily-rotate | JSON logs, 4 files (app, error, exceptions, rejections) |
| Log aggregation | Datadog / Loki / CloudWatch | Ship from containers via log driver |
| Metrics | Prometheus + Grafana (optional) | Node process metrics, request rates, error rates |
| Uptime / health | LB health probe | `GET /api/v1/health` → 200 |
| Distributed tracing | OpenTelemetry (future) | Trace request across API Gateway → Node → DB |
| Alerts | PagerDuty / OpsGenie | Trigger on error log spike or health check failure |
