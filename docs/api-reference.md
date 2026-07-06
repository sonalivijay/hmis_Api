# API Reference

## Conventions

**Base URL:** `/api/v1`

**Authentication:** All protected endpoints require `Authorization: Bearer <accessToken>`.

**Standard success response:**

```json
{
  "success": true,
  "status": 200,
  "message": "Success",
  "data": { ... },
  "timestamp": "2026-06-18T10:00:00.000Z"
}
```

**Paginated response:**

```json
{
  "success": true,
  "status": 200,
  "message": "Success",
  "data": [...],
  "pagination": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "totalPages": 8
  },
  "timestamp": "2026-06-18T10:00:00.000Z"
}
```

**Error response:**

```json
{
  "success": false,
  "status": 422,
  "message": "Validation error message",
  "timestamp": "2026-06-18T10:00:00.000Z"
}
```

**Role abbreviations used in this document:**

| Abbreviation | Role |
|---|---|
| SA | `super_admin` |
| A | `admin` |
| D | `doctor` |
| N | `nurse` |
| PH | `pharmacist` |
| LT | `lab_technician` |
| R | `receptionist` |
| P | `patient` |

---

## Health

### GET `/api/v1/health`

No authentication required.

**Response 200:**

```json
{
  "status": "ok",
  "uptime": 1234.56,
  "timestamp": "2026-06-18T10:00:00.000Z"
}
```

---

## Auth — `/api/v1/auth`

Rate-limited to **10 requests per 15 minutes** on `/login` and `/register`.

---

### POST `/auth/register`

Create a new user account.

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `fullName` | string | Yes | 2–120 chars |
| `email` | string | Yes | Valid email, unique |
| `password` | string | Yes | Min 8 chars |
| `phone` | string | No | |
| `roleId` | integer | No | Defaults to system default role |

**Response 201:**

```json
{
  "data": {
    "id": 1,
    "fullName": "Jane Doe",
    "email": "jane@hospital.com",
    "phone": null,
    "role": "receptionist",
    "status": 1,
    "createdAt": "2026-06-18T10:00:00.000Z"
  }
}
```

**Errors:** `409` email already registered · `400` invalid role

---

### POST `/auth/login`

Authenticate and receive token pair.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `email` | string | Yes |
| `password` | string | Yes |

**Response 200:**

```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "expiresIn": "15m",
    "user": {
      "id": 1,
      "fullName": "Jane Doe",
      "email": "jane@hospital.com",
      "role": "receptionist",
      "status": 1
    }
  }
}
```

**Errors:** `401` invalid credentials · `401` account deactivated

---

### POST `/auth/refresh`

Exchange a refresh token for a new token pair.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `refreshToken` | string | Yes |

**Response 200:**

```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "expiresIn": "15m"
  }
}
```

**Errors:** `401` token revoked or invalid

---

### POST `/auth/logout`

Auth required. Invalidates the refresh token in Redis.

**Response 204:** No content.

---

### POST `/auth/forgot-password`

Sends OTP to the registered email address.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `email` | string | Yes |

**Response 200:**

```json
{ "data": { "message": "OTP sent to your email", "email": "j***e@hospital.com" } }
```

---

### POST `/auth/verify-otp`

Validate OTP and receive a short-lived reset token.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `email` | string | Yes |
| `otp` | string/number | Yes |

**Response 200:**

```json
{ "data": { "message": "OTP verified", "resetToken": "eyJ..." } }
```

---

### POST `/auth/reset-password`

Reset password using a valid OTP.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `email` | string | Yes |
| `otp` | string/number | Yes |
| `newPassword` | string | Yes | Min 8 chars |

**Response 200:**

```json
{ "data": { "message": "Password reset successfully" } }
```

---

### POST `/auth/change-password`

Auth required. Change password for the currently authenticated user.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `oldPassword` | string | Yes |
| `newPassword` | string | Yes |

**Response 200:**

```json
{ "data": { "message": "Password changed successfully" } }
```

**Errors:** `400` old password incorrect

---

## Users — `/api/v1/users`

All endpoints require authentication.

---

### GET `/users/me`

Returns the currently authenticated user's profile.

**Response 200:** User object (no password).

---

### GET `/users`

Roles: **SA, A**. List all users with optional filters.

**Query params:**

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | integer | 1 | |
| `limit` | integer | 20 | Max 100 |
| `status` | integer | — | `0` or `1` |

**Response 200:** Paginated user list.

---

### GET `/users/:id`

Auth required. Fetch a single user by ID.

**Response 200:** User object · **404** if not found.

---

### PUT `/users/:id`

Auth required. Update user profile. Users can update their own profile; admins can update any.

**Request body (all optional):**

| Field | Type |
|---|---|
| `fullName` | string |
| `phone` | string |

**Response 200:** Updated user object.

---

### DELETE `/users/:id`

Roles: **SA, A**. Soft-delete — sets `status = 0`.

**Response 200:** Confirmation message.

---

## Patients — `/api/v1/patients`

All endpoints require authentication.

---

### GET `/patients`

All authenticated roles. List patients.

**Query params:** `page`, `limit`, `search` (name/phone/email), `status`

**Response 200:** Paginated patient list.

---

### POST `/patients`

Roles: **SA, A, R**. Create a new patient record.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `fullName` | string | Yes |
| `dateOfBirth` | date | No |
| `gender` | string | No | `male`, `female`, `other` |
| `phone` | string | No |
| `email` | string | No |
| `address` | string | No |
| `bloodGroup` | string | No | e.g. `A+`, `O-` |

**Response 201:** Created patient with auto-generated `patientCode`.

---

### GET `/patients/:id`

All authenticated roles. Fetch patient by ID.

**Response 200:** Patient object with related counts · **404** not found.

---

### PUT `/patients/:id`

Roles: **SA, A, R**. Update patient details.

**Response 200:** Updated patient object.

---

### DELETE `/patients/:id`

Roles: **SA, A**. Soft-deactivate patient.

**Response 200:** Confirmation message.

---

## Doctors — `/api/v1/doctors`

All endpoints require authentication.

---

### GET `/doctors`

All authenticated roles. List doctor profiles.

**Query params:** `page`, `limit`, `specialization`, `status`

---

### POST `/doctors`

Roles: **SA, A**. Create a doctor profile linked to an existing user.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `userId` | integer | Yes | Must have `doctor` role |
| `specialization` | string | No |
| `qualification` | string | No |
| `experienceYears` | integer | No |
| `consultationFee` | decimal | No |

**Response 201:** Doctor profile.

---

### GET `/doctors/:id`

All authenticated roles.

---

### PUT `/doctors/:id`

Roles: **SA, A**. Update doctor profile fields.

---

### DELETE `/doctors/:id`

Roles: **SA, A**. Soft-deactivate.

---

## Appointments — `/api/v1/appointments`

All endpoints require authentication.

---

### GET `/appointments`

All authenticated roles.

**Query params:** `page`, `limit`, `patientId`, `doctorId`, `date`, `status`, `type`

---

### POST `/appointments`

Roles: **SA, A, R, D**.

**Request body:**

| Field | Type | Required | Values |
|---|---|---|---|
| `patientId` | integer | Yes | |
| `doctorId` | integer | Yes | |
| `appointmentDate` | date | Yes | `YYYY-MM-DD` |
| `appointmentTime` | string | Yes | `HH:MM` |
| `type` | string | No | `OPD` (default), `IPD`, `EMERGENCY` |
| `notes` | string | No | |

**Response 201:** Appointment with status `SCHEDULED`.

---

### GET `/appointments/:id`

All authenticated roles.

---

### PUT `/appointments/:id`

Roles: **SA, A, R, D**. Update appointment or change status.

**Status values:** `SCHEDULED` → `CONFIRMED` → `COMPLETED` or `CANCELLED` / `NO_SHOW`

---

## OPD — `/api/v1/opd`

All endpoints require authentication.

---

### GET `/opd`

All authenticated roles. List OPD visits.

---

### POST `/opd`

Roles: **SA, A, D, N**. Record an outpatient visit.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `patientId` | integer | Yes |
| `doctorId` | integer | Yes |
| `chiefComplaint` | string | No |
| `diagnosis` | string | No |
| `prescription` | string | No |
| `followUpDate` | date | No |

**Response 201:** OPD visit with status `OPEN`.

---

### GET `/opd/:id`

All authenticated roles.

---

### PUT `/opd/:id`

Roles: **SA, A, D, N**. Update visit — diagnosis, prescription, close visit (`status: CLOSED`).

---

## IPD — `/api/v1/ipd`

All endpoints require authentication.

---

### GET `/ipd`

All authenticated roles. List admissions.

---

### POST `/ipd`

Roles: **SA, A, D**. Admit a patient.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `patientId` | integer | Yes |
| `doctorId` | integer | Yes |
| `bedNumber` | string | No |
| `ward` | string | No |
| `diagnosis` | string | No |

**Response 201:** Admission with status `ADMITTED`.

---

### GET `/ipd/:id`

All authenticated roles.

---

### PUT `/ipd/:id`

Roles: **SA, A, D, N**. Update admission details.

---

### POST `/ipd/:id/discharge`

Roles: **SA, A, D**. Discharge a patient.

Sets status to `DISCHARGED` and records `dischargeDate`.

**Response 200:** Updated admission record.

---

## Billing — `/api/v1/billing`

All endpoints require authentication.

---

### GET `/billing`

Roles: **SA, A, R**. List bills.

**Query params:** `page`, `limit`, `patientId`, `status`, `fromDate`, `toDate`

---

### POST `/billing`

Roles: **SA, A, R**. Create a bill with line items.

**Request body:**

```json
{
  "patientId": 1,
  "items": [
    { "description": "Consultation", "quantity": 1, "unitPrice": 500 },
    { "description": "X-Ray", "quantity": 1, "unitPrice": 1200 }
  ]
}
```

`totalAmount` is calculated server-side from items. Status starts as `PENDING`.

**Response 201:** Bill with auto-generated `billNumber`.

---

### GET `/billing/:id`

All authenticated roles. Returns bill with all `billItems`.

---

### POST `/billing/:id/payment`

Roles: **SA, A, R**. Record a payment against a bill.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `amount` | decimal | Yes |

Status transitions: `PENDING` → `PARTIAL` (partial payment) → `PAID` (fully paid).

**Response 200:** Updated bill.

---

## Pharmacy — `/api/v1/pharmacy`

All endpoints require authentication.

---

### GET `/pharmacy`

All authenticated roles. List medicines in inventory.

---

### POST `/pharmacy`

Roles: **SA, A, PH**. Add a new medicine to inventory.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `name` | string | Yes |
| `genericName` | string | No |
| `category` | string | No |
| `unit` | string | No | e.g. `tablet`, `ml` |
| `stock` | integer | No | Default 0 |
| `reorderLevel` | integer | No | Default 10 |
| `unitPrice` | decimal | Yes |

---

### GET `/pharmacy/:id`

All authenticated roles.

---

### PUT `/pharmacy/:id`

Roles: **SA, A, PH**. Update medicine details or restock (`stock` field).

---

### POST `/pharmacy/:id/dispense`

Roles: **SA, A, PH, D**. Dispense medicine — decrements stock.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `quantity` | integer | Yes |
| `dispensedTo` | string | No | Patient name or ID |

**Errors:** `400` insufficient stock.

---

## Laboratory — `/api/v1/laboratory`

All endpoints require authentication.

---

### GET `/laboratory/tests`

All authenticated roles. List available lab tests.

---

### POST `/laboratory/tests`

Roles: **SA, A**. Add a new lab test to the catalog.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `testName` | string | Yes |
| `category` | string | No |
| `price` | decimal | Yes |
| `turnaround` | integer | No | Expected hours |

---

### PUT `/laboratory/tests/:id`

Roles: **SA, A**. Update test details.

---

### GET `/laboratory/orders`

All authenticated roles. List lab orders.

---

### POST `/laboratory/orders`

Roles: **SA, A, D, LT**. Place a lab order for a patient.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `patientId` | integer | Yes |
| `testId` | integer | Yes |

**Response 201:** Order with status `PENDING`.

---

### PUT `/laboratory/orders/:id/result`

Roles: **SA, A, LT**. Record test result.

**Request body:**

| Field | Type | Required |
|---|---|---|
| `result` | string | Yes |
| `resultDate` | datetime | No | Defaults to now |

Status transitions: `PENDING` → `IN_PROGRESS` → `COMPLETED`.

---

## Reports — `/api/v1/reports`

All endpoints require authentication. Roles: **SA, A** only.

---

### GET `/reports/dashboard`

Hospital-wide summary statistics.

**Response 200:**

```json
{
  "data": {
    "totalPatients": 1200,
    "totalDoctors": 45,
    "todayAppointments": 38,
    "activeIpdAdmissions": 12,
    "pendingLabOrders": 7,
    "todayRevenue": 95000.00
  }
}
```

---

### GET `/reports/revenue`

Revenue report over a date range.

**Query params:**

| Param | Type | Required |
|---|---|---|
| `fromDate` | date | Yes | `YYYY-MM-DD` |
| `toDate` | date | Yes | `YYYY-MM-DD` |

---

### GET `/reports/appointments`

Appointment statistics over a date range.

**Query params:** Same as revenue.

---

## HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 204 | No Content (logout) |
| 400 | Bad Request (business rule violation) |
| 401 | Unauthorized (missing/expired token) |
| 403 | Forbidden (insufficient role) |
| 404 | Not Found |
| 409 | Conflict (duplicate resource) |
| 422 | Unprocessable Entity (validation failure) |
| 429 | Too Many Requests (rate limit) |
| 500 | Internal Server Error |
