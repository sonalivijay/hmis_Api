# Security

## Defense Layers

HMIS API applies multiple independent security controls. Each layer stops a different class of attack. No single control is relied upon exclusively.

```
Request
  │
  ├─ 1. Helmet          — HTTP response headers
  ├─ 2. HPP             — Parameter pollution prevention
  ├─ 3. CORS            — Origin whitelist
  ├─ 4. Rate Limiting   — Brute-force and DoS mitigation
  ├─ 5. Body Parser     — Size cap (10 MB)
  ├─ 6. JWT Auth        — Identity verification
  ├─ 7. RBAC            — Role enforcement
  ├─ 8. Joi Validation  — Input sanitization
  └─ 9. bcrypt          — Password storage
```

---

## 1. HTTP Security Headers (Helmet)

`helmet` sets a suite of HTTP response headers that instruct browsers to apply protections:

| Header | Effect |
|---|---|
| `Content-Security-Policy` | Restricts sources for scripts, styles, frames |
| `X-Content-Type-Options: nosniff` | Prevents MIME-type sniffing |
| `X-Frame-Options: SAMEORIGIN` | Blocks clickjacking via iframes |
| `Strict-Transport-Security` | Forces HTTPS (HSTS) |
| `X-XSS-Protection` | Tells legacy browsers to block XSS |
| `Referrer-Policy` | Controls referrer information |
| `Permissions-Policy` | Restricts browser features (camera, geolocation) |

**Configuration:** `app.use(helmet())` — applied globally before any route.

---

## 2. HTTP Parameter Pollution Prevention (HPP)

`hpp` strips duplicate query/body parameters, keeping only the last value for each key.

**Why it matters:** Some Express middleware can be confused by `?role=patient&role=admin` — HPP prevents exploiting this ambiguity to bypass validation or authorization checks.

---

## 3. CORS (Cross-Origin Resource Sharing)

```javascript
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') ?? '*',
  credentials: true,
}));
```

- Set `CORS_ORIGIN` to a comma-separated list of allowed origins in production (e.g., `https://app.hospital.com`).
- Leaving it unset defaults to `*` — acceptable in development, **not** in production.
- `credentials: true` allows cookies and `Authorization` headers from listed origins.

**Production example:**

```env
CORS_ORIGIN=https://app.hospital.com,https://admin.hospital.com
```

---

## 4. Rate Limiting

Two rate limiters are applied using `express-rate-limit`.

### Global API limiter

Applied to all `/api/*` requests:

| Setting | Value |
|---|---|
| Window | 15 minutes |
| Max requests | 100 per IP |
| Headers | Standard (`RateLimit-*`) |

### Auth limiter

Applied specifically to `/api/v1/auth/login` and `/api/v1/auth/register`:

| Setting | Value |
|---|---|
| Window | 15 minutes |
| Max requests | 10 per IP |

This slows credential brute-force attacks. A stronger defense would add Redis-backed distributed rate limiting so limits survive across cluster workers and process restarts.

---

## 5. Body Size Limit

```javascript
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
```

Prevents excessively large payloads from causing memory pressure or denial of service. Adjust downward if file uploads are not expected; use `multer` (already a dependency) for file-specific size limits.

---

## 6. JWT Authentication

See [authentication.md](authentication.md) for the full token lifecycle. Security-relevant details:

- **Two separate secrets** — `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`. Compromise of one does not compromise the other.
- **Short access token TTL (15 minutes)** — limits the window of a stolen access token.
- **Refresh token in Redis** — can be revoked immediately (logout); cannot be used after rotation.
- **Token errors** — expired and invalid tokens are distinguished with appropriate 401 messages without leaking internal details.
- **No `algorithm: 'none'`** — `jsonwebtoken` defaults to `HS256`.

### What to do if a token is stolen

Access token: wait for 15-minute expiry (cannot revoke server-side). Optionally implement a blacklist using `REDIS_KEYS.BLACKLIST_TOKEN(jti)`.

Refresh token: call `POST /auth/logout` — deletes `refresh_token:{userId}` from Redis immediately.

---

## 7. Role-Based Access Control (RBAC)

`authorize(...roles)` in `src/middlewares/role.middleware.js` checks `req.user.role` (decoded from the JWT) against an explicit allowlist of permitted roles.

**Principle of least privilege** — each endpoint declares exactly which roles may access it:

```javascript
// Only super_admin and admin can delete patients
router.delete('/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), controller.deactivatePatient);
```

Roles are embedded in the JWT and verified on every request — no database lookup required per request.

**Owner-or-admin** pattern for self-service endpoints:

```javascript
authorizeOwnerOrRoles('userId', ROLES.SUPER_ADMIN, ROLES.ADMIN)
```

Allows a user to access their own resource, or an admin to access any.

---

## 8. Input Validation (Joi)

All external input — request body, URL parameters, query strings — is validated by a Joi schema **before** the controller runs.

```javascript
// Middleware chain example
router.post('/', validate(createPatientSchema), controller.createPatient);
```

The `validate` middleware:
1. Runs `schema.validate` with `abortEarly: false` (collects all errors).
2. Sets `stripUnknown: true` — unknown fields are silently removed, so only declared fields reach the controller.
3. On failure, throws `ApiError(422, message)` — the error handler returns a structured JSON response.

**Why this matters:** Even if business logic has a bug, injected fields never reach it. SQL injection via Prisma's parameterized queries is a secondary defense.

---

## 9. Password Security (bcrypt)

```javascript
// src/utils/helper.js
const SALT_ROUNDS = 12;
export async function hashPassword(password) {
    return bcrypt.hash(password, SALT_ROUNDS);
}
```

- 12 rounds ≈ ~250ms per hash on a modern CPU — slow enough to make offline brute-force expensive, fast enough for normal login latency.
- Passwords are never logged or returned in any API response.
- `excludeFields(user, ['password', 'roleId'])` is applied before sending user objects in responses.

---

## 10. OTP Security

```javascript
// src/utils/helper.js
export function generateOTP(length = 6) {
    return crypto.randomInt(10 ** (length - 1), 10 ** length).toString();
}
```

- Uses `crypto.randomInt` from Node.js's built-in `node:crypto` — cryptographically secure random number generator (CSPRNG), not `Math.random`.
- OTP is stored in Redis with a **10-minute TTL** (`REDIS_TTL.OTP = 10 * 60`).
- OTP is deleted from Redis immediately after a successful password reset.
- The email returned in the forgot-password response is masked (`j***e@hospital.com`) to avoid leaking full email addresses in logs or responses.

---

## 11. Error Handling

```javascript
// src/middlewares/error.middleware.js
const body = {
    success: false,
    status: statusCode,
    message: isOperational || isDev ? err.message : 'Internal Server Error',
    timestamp: new Date().toISOString(),
};
```

- In **production**, non-operational errors return a generic message — internal details (stack traces, query errors) are never exposed.
- In **development**, the full stack trace is included to aid debugging.
- All errors are logged server-side with method, path, IP, and status code — nothing is silently swallowed.

---

## Security Checklist for Production

Before deploying to production, verify:

- [ ] `NODE_ENV=production` is set
- [ ] `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are random strings of at least 64 characters
- [ ] `CORS_ORIGIN` is set to exact allowed origins (not `*`)
- [ ] PostgreSQL and Redis are not publicly accessible — only reachable from the app server
- [ ] `DATABASE_URL` uses a dedicated database user with minimum required privileges (not superuser)
- [ ] Redis is password-protected (`REDIS_PASSWORD`)
- [ ] HTTPS is terminated at the reverse proxy (Nginx/load balancer)
- [ ] Log files (`logs/`) are excluded from version control and backed up securely
- [ ] `SMTP_*` credentials use an application password, not a personal account
- [ ] Rate limit values are reviewed for the expected traffic profile

---

## Known Limitations and Recommendations

| Limitation | Recommendation |
|---|---|
| Rate limiter is per-worker (in-memory) | Switch to Redis-backed limiter (`rate-limit-redis`) for distributed enforcement |
| Access tokens cannot be revoked before expiry | Implement token blacklist via `REDIS_KEYS.BLACKLIST_TOKEN(jti)` on logout |
| No IP allowlisting for admin routes | Consider network-level controls (VPN, firewall rules) for `/api/v1/reports` and user management |
| File uploads via `multer` have no virus scanning | Add ClamAV or cloud scanning before storing uploaded files |
| OTP is 6 digits (1,000,000 space) | Add per-email rate limiting on OTP requests to prevent enumeration |
