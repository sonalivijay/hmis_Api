# Authentication

## Overview

HMIS API uses a dual-token JWT strategy: a short-lived **access token** for every request and a long-lived **refresh token** stored in Redis. Stateless verification happens on the access token; the refresh token enables silent renewal without re-login.

---

## Token Types

| Token | Secret | Expiry | Storage |
|---|---|---|---|
| Access token | `JWT_ACCESS_SECRET` | 15 minutes | Client memory / Authorization header |
| Refresh token | `JWT_REFRESH_SECRET` | 7 days | Redis (`refresh_token:{userId}`) |

### Access token payload

```json
{
  "id": 42,
  "email": "doctor@hospital.com",
  "role": "doctor",
  "iat": 1750000000,
  "exp": 1750000900
}
```

### Refresh token payload

Same shape. Verified against Redis on every refresh — if the stored value does not match the presented token (e.g., after logout or rotation), the refresh is rejected.

---

## Authentication Flow

### Login

```
Client                          Server                         Redis
  │                               │                              │
  │  POST /api/v1/auth/login      │                              │
  │  { email, password }          │                              │
  │──────────────────────────────>│                              │
  │                               │  look up user by email       │
  │                               │  bcrypt.compare(password)    │
  │                               │  buildTokenPair(user)        │
  │                               │──── SET refresh_token:42 ───>│
  │                               │     (EX 604800)              │
  │<──────────────────────────────│                              │
  │  { accessToken,               │                              │
  │    refreshToken,              │                              │
  │    expiresIn: "15m", user }   │                              │
```

### Authenticated Request

```
Client                          Server
  │                               │
  │  GET /api/v1/patients         │
  │  Authorization: Bearer <AT>   │
  │──────────────────────────────>│
  │                               │  jwt.verify(token, ACCESS_SECRET)
  │                               │  → sets req.user = { id, email, role }
  │                               │  → next() to controller
  │<──────────────────────────────│
  │  200 { data: [...] }          │
```

### Token Refresh

When the access token expires, the client presents the refresh token to get a new token pair. The old refresh token is immediately invalidated and replaced (rotation).

```
Client                          Server                         Redis
  │                               │                              │
  │  POST /api/v1/auth/refresh    │                              │
  │  { refreshToken: "<RT>" }     │                              │
  │──────────────────────────────>│                              │
  │                               │  verifyRefreshToken(RT)      │
  │                               │  decode → userId = 42        │
  │                               │──── GET refresh_token:42 ───>│
  │                               │<─── "<stored RT>" ───────────│
  │                               │  stored === presented?  ✓    │
  │                               │  buildTokenPair(user)        │
  │                               │──── SET refresh_token:42 ───>│
  │                               │     (new token, EX 604800)   │
  │<──────────────────────────────│                              │
  │  { accessToken, refreshToken, │                              │
  │    expiresIn: "15m" }         │                              │
```

### Logout

```
Client                          Server                         Redis
  │                               │                              │
  │  POST /api/v1/auth/logout     │                              │
  │  Authorization: Bearer <AT>   │                              │
  │──────────────────────────────>│                              │
  │                               │──── DEL refresh_token:42 ───>│
  │<──────────────────────────────│                              │
  │  204 No Content               │                              │
```

After logout, the refresh token stored in Redis is deleted. Any further refresh attempt returns 401 because the key no longer exists.

---

## Password Reset via OTP

A 6-digit cryptographically random OTP (`crypto.randomInt`) is generated and stored in Redis with a 10-minute TTL.

```
Client                          Server                         Redis          Email
  │                               │                              │               │
  │  POST /auth/forgot-password   │                              │               │
  │  { email }                    │                              │               │
  │──────────────────────────────>│                              │               │
  │                               │  generateOTP(6)              │               │
  │                               │──── SET otp:email@x.com ───>│               │
  │                               │     (EX 600)                 │               │
  │                               │──── sendOTPEmail() ─────────────────────────>│
  │<──────────────────────────────│                              │               │
  │  { message, email: "h***@x" } │                              │               │
  │                               │                              │               │
  │  POST /auth/verify-otp        │                              │               │
  │  { email, otp: "123456" }     │                              │               │
  │──────────────────────────────>│                              │               │
  │                               │──── GET otp:email@x.com ───>│               │
  │                               │<─── "123456" ───────────────│               │
  │                               │  match ✓ → sign resetToken  │               │
  │<──────────────────────────────│                              │               │
  │  { message, resetToken }      │                              │               │
  │                               │                              │               │
  │  POST /auth/reset-password    │                              │               │
  │  { email, otp, newPassword }  │                              │               │
  │──────────────────────────────>│                              │               │
  │                               │  verify OTP again            │               │
  │                               │  bcrypt.hash(newPassword)    │               │
  │                               │  updateUserPassword(userId)  │               │
  │                               │──── DEL otp:email@x.com ───>│               │
  │<──────────────────────────────│                              │               │
  │  { message: "Password reset" }│                              │               │
```

---

## Change Password (Authenticated)

Requires the user to be logged in and know their current password.

```
POST /api/v1/auth/change-password
Authorization: Bearer <AT>
{
  "oldPassword": "current",
  "newPassword": "new-secure-pass"
}
```

The service compares `oldPassword` against the bcrypt hash in the database before updating.

---

## Role-Based Access Control

After `authenticate` verifies the JWT, the `authorize(...roles)` middleware checks `req.user.role` against the allowed roles:

```javascript
// Example: only doctors and admins can access
router.get('/opd', authenticate, authorize('doctor', 'admin'), controller.list);
```

`authorizeOwnerOrRoles(paramKey, ...adminRoles)` allows either the resource owner or an admin to proceed — useful for patient self-service endpoints.

### Role hierarchy (loosely)

```
super_admin
    └── admin
            ├── doctor
            ├── nurse
            ├── pharmacist
            ├── lab_technician
            └── receptionist
patient  (self-service only)
```

---

## How to Use the API as a Client

### Step 1 — Register or receive credentials

```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "fullName": "Jane Doe",
  "email": "jane@hospital.com",
  "password": "SecurePass123!",
  "phone": "+911234567890"
}
```

### Step 2 — Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "jane@hospital.com",
  "password": "SecurePass123!"
}
```

Response:

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "expiresIn": "15m",
    "user": { "id": 1, "fullName": "Jane Doe", "role": "receptionist" }
  }
}
```

### Step 3 — Attach token to every request

```http
GET /api/v1/patients
Authorization: Bearer eyJ...
```

### Step 4 — Refresh before the access token expires

```http
POST /api/v1/auth/refresh
Content-Type: application/json

{ "refreshToken": "eyJ..." }
```

---

## Security Considerations

- Access tokens are **not** stored server-side — verification is purely cryptographic. This means individual access tokens cannot be revoked before expiry; keep the 15-minute TTL.
- Refresh tokens **are** stored in Redis. Logout immediately invalidates the refresh token.
- Refresh token **rotation** — each refresh call issues a new refresh token and discards the old one. A stolen refresh token can only be used once before becoming invalid.
- OTP is 6 digits from `crypto.randomInt` — cryptographically secure, not `Math.random`.
- Passwords are hashed with bcrypt, 12 rounds.
- Auth endpoints are rate-limited to **10 requests per 15 minutes** per IP to slow brute-force attacks.
