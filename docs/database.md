# Database

## Overview

HMIS API uses PostgreSQL with two schemas:

- **`auth`** — user accounts and roles (access control)
- **`public`** — all clinical and operational data

Prisma 7 manages migrations and query generation. The `@prisma/adapter-pg` driver wraps a `pg.Pool`, which handles connection pooling outside Prisma's built-in connection management.

---

## Multi-Schema Setup

Prisma's `multiSchema` preview feature maps each model to a specific schema via the `@@schema("auth")` or `@@schema("public")` attribute.

```prisma
datasource db {
  provider = "postgresql"
  schemas  = ["auth", "public"]
}
```

This requires PostgreSQL schemas to exist before migration:

```sql
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS public;
```

All migrations are applied with:

```bash
npm run db:migrate      # prisma migrate dev
npm run db:push         # prisma db push (no migration file — for schema drift)
```

---

## Entity-Relationship Diagram

```
auth schema
──────────────────────────────────────────────────────────
 Role                          User
 ─────                         ──────
 id (PK)                       id (PK)
 roleName (unique)              fullName
 roleType                       email (unique)
 permissions (JSON)             phone
                                password
                    1           roleId (FK → Role.id)
 Role ──────────────────────── User
                    *

public schema
──────────────────────────────────────────────────────────
 Patient                       Doctor
 ───────                       ──────
 id (PK)                       id (PK)
 patientCode (unique)           userId (unique FK → auth.User.id)
 fullName                       specialization
 dateOfBirth                    qualification
 gender                         experienceYears
 phone                          consultationFee
 email                          status
 address
 bloodGroup
 status

 Patient ──────────────────────────── Appointment ──── Doctor
   1                  *         *               1

 Patient ──────────────────────────── OpdVisit ──────── Doctor
   1                  *         *               1

 Patient ──────────────────────────── IpdAdmission ──── Doctor
   1                  *         *               1

 Patient ──────────────────────────── Bill
   1                  *

 Bill ──────────────────────────────── BillItem
   1                  *

 Patient ──────────────────────────── LabOrder ──────── LabTest
   1                  *         *               1

 Medicine ──────────────────────────── Dispensation
   1                   *
```

---

## Models

### `auth.User`

Table: `auth.users`

| Column | Type | Constraints |
|---|---|---|
| `id` | `INT` | PK, autoincrement |
| `full_name` | `VARCHAR(120)` | Not null |
| `email` | `VARCHAR(150)` | Unique, not null |
| `phone` | `VARCHAR(20)` | Nullable |
| `password` | `VARCHAR(255)` | bcrypt hash |
| `role_id` | `INT` | FK → `auth.user_roles.id` |
| `status` | `INT` | `1` = active, `0` = inactive |
| `created_at` | `TIMESTAMPTZ` | Default now() |
| `updated_at` | `TIMESTAMPTZ` | Auto-updated |

---

### `auth.Role`

Table: `auth.user_roles`

| Column | Type | Constraints |
|---|---|---|
| `id` | `INT` | PK, autoincrement |
| `role_name` | `VARCHAR(50)` | Unique |
| `role_type` | `VARCHAR(50)` | |
| `permissions` | `JSON` | Nullable; reserved for future granular permissions |

**Seed roles:**

| `role_name` | `role_type` |
|---|---|
| `super_admin` | administrative |
| `admin` | administrative |
| `doctor` | clinical |
| `nurse` | clinical |
| `pharmacist` | operational |
| `lab_technician` | operational |
| `receptionist` | operational |
| `patient` | patient |

---

### `public.Patient`

Table: `public.patients`

| Column | Type | Notes |
|---|---|---|
| `id` | `INT` | PK |
| `patient_code` | `VARCHAR(20)` | Unique, auto-generated (e.g. `PAT-00042`) |
| `full_name` | `VARCHAR(120)` | |
| `date_of_birth` | `DATE` | |
| `gender` | `VARCHAR(10)` | `male`, `female`, `other` |
| `phone` | `VARCHAR(20)` | |
| `email` | `VARCHAR(150)` | |
| `address` | `TEXT` | |
| `blood_group` | `VARCHAR(5)` | e.g. `A+`, `O-` |
| `status` | `INT` | `1` active, `0` deactivated |
| `created_at` | `TIMESTAMPTZ` | |
| `updated_at` | `TIMESTAMPTZ` | |

Relations: appointments, OPD visits, IPD admissions, bills, lab orders.

---

### `public.Doctor`

Table: `public.doctors`

| Column | Type | Notes |
|---|---|---|
| `id` | `INT` | PK |
| `user_id` | `INT` | Unique FK → `auth.users.id` |
| `specialization` | `VARCHAR(100)` | |
| `qualification` | `VARCHAR(200)` | |
| `experience_years` | `INT` | |
| `consultation_fee` | `DECIMAL(10,2)` | |
| `status` | `INT` | |

A doctor is always linked to a User account. One User → at most one Doctor profile.

---

### `public.Appointment`

Table: `public.appointments`

| Column | Type | Notes |
|---|---|---|
| `id` | `INT` | PK |
| `patient_id` | `INT` | FK → patients |
| `doctor_id` | `INT` | FK → doctors |
| `appointment_date` | `DATE` | |
| `appointment_time` | `VARCHAR(10)` | `HH:MM` |
| `type` | `VARCHAR(15)` | `OPD`, `IPD`, `EMERGENCY` |
| `status` | `VARCHAR(20)` | `SCHEDULED`, `CONFIRMED`, `CANCELLED`, `COMPLETED`, `NO_SHOW` |
| `notes` | `TEXT` | |

---

### `public.OpdVisit`

Table: `public.opd_visits`

| Column | Type | Notes |
|---|---|---|
| `id` | `INT` | PK |
| `patient_id` | `INT` | FK → patients |
| `doctor_id` | `INT` | FK → doctors |
| `visit_date` | `TIMESTAMPTZ` | Default now() |
| `chief_complaint` | `TEXT` | |
| `diagnosis` | `TEXT` | |
| `prescription` | `TEXT` | |
| `follow_up_date` | `DATE` | |
| `status` | `VARCHAR(20)` | `OPEN`, `CLOSED` |

---

### `public.IpdAdmission`

Table: `public.ipd_admissions`

| Column | Type | Notes |
|---|---|---|
| `id` | `INT` | PK |
| `patient_id` | `INT` | FK → patients |
| `doctor_id` | `INT` | FK → doctors |
| `bed_number` | `VARCHAR(20)` | |
| `ward` | `VARCHAR(50)` | |
| `admission_date` | `TIMESTAMPTZ` | Default now() |
| `discharge_date` | `TIMESTAMPTZ` | Null until discharged |
| `diagnosis` | `TEXT` | |
| `status` | `VARCHAR(20)` | `ADMITTED`, `DISCHARGED`, `TRANSFERRED` |

---

### `public.Bill`

Table: `public.bills`

| Column | Type | Notes |
|---|---|---|
| `id` | `INT` | PK |
| `bill_number` | `VARCHAR(30)` | Unique, auto-generated |
| `patient_id` | `INT` | FK → patients |
| `total_amount` | `DECIMAL(10,2)` | Sum of bill items |
| `paid_amount` | `DECIMAL(10,2)` | Default 0 |
| `status` | `VARCHAR(20)` | `PENDING`, `PARTIAL`, `PAID`, `CANCELLED` |
| `bill_date` | `TIMESTAMPTZ` | Default now() |

---

### `public.BillItem`

Table: `public.bill_items`

| Column | Type | Notes |
|---|---|---|
| `id` | `INT` | PK |
| `bill_id` | `INT` | FK → bills |
| `description` | `VARCHAR(200)` | |
| `quantity` | `INT` | Default 1 |
| `unit_price` | `DECIMAL(10,2)` | |
| `total_price` | `DECIMAL(10,2)` | `quantity × unit_price` |

---

### `public.Medicine`

Table: `public.medicines`

| Column | Type | Notes |
|---|---|---|
| `id` | `INT` | PK |
| `name` | `VARCHAR(100)` | |
| `generic_name` | `VARCHAR(100)` | |
| `category` | `VARCHAR(50)` | |
| `unit` | `VARCHAR(20)` | `tablet`, `ml`, etc. |
| `stock` | `INT` | Current quantity; decremented on dispense |
| `reorder_level` | `INT` | Alert threshold, default 10 |
| `unit_price` | `DECIMAL(10,2)` | |
| `status` | `INT` | |

---

### `public.Dispensation`

Table: `public.dispensations`

| Column | Type | Notes |
|---|---|---|
| `id` | `INT` | PK |
| `medicine_id` | `INT` | FK → medicines |
| `quantity` | `INT` | |
| `dispensed_to` | `VARCHAR(100)` | Patient name or reference |
| `dispensed_at` | `TIMESTAMPTZ` | Default now() |

Immutable audit record — no `updated_at`.

---

### `public.LabTest`

Table: `public.lab_tests`

| Column | Type | Notes |
|---|---|---|
| `id` | `INT` | PK |
| `test_name` | `VARCHAR(100)` | |
| `category` | `VARCHAR(50)` | |
| `price` | `DECIMAL(10,2)` | |
| `turnaround` | `INT` | Expected hours to result |
| `status` | `INT` | |

---

### `public.LabOrder`

Table: `public.lab_orders`

| Column | Type | Notes |
|---|---|---|
| `id` | `INT` | PK |
| `patient_id` | `INT` | FK → patients |
| `test_id` | `INT` | FK → lab_tests |
| `ordered_at` | `TIMESTAMPTZ` | Default now() |
| `result` | `TEXT` | Filled when test completes |
| `result_date` | `TIMESTAMPTZ` | |
| `status` | `VARCHAR(20)` | `PENDING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED` |

---

## Prisma Configuration

### Client generation

```bash
npm run db:generate   # prisma generate
```

Generates the typed Prisma Client under `node_modules/@prisma/client`.

### Migrations

```bash
npm run db:migrate    # prisma migrate dev --name <migration-name>
```

Creates a SQL migration file in `prisma/migrations/` and applies it.

### Prisma Studio

```bash
npm run db:studio     # prisma studio
```

Opens a browser-based GUI for browsing and editing data.

---

## Connection Pool

Configured in `src/config/database.js`:

```javascript
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: process.env.NODE_ENV === 'production' ? 15 : 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});
```

The pool is shared across all Prisma operations via the `PrismaPg` adapter. With Node.js cluster, each worker process gets its own pool — total production connections = `workers × 15`. Size accordingly relative to PostgreSQL's `max_connections` setting.

---

## Naming Conventions

| Prisma | PostgreSQL |
|---|---|
| `camelCase` model fields | `snake_case` columns (via `@map`) |
| `PascalCase` models | lowercase table names (via `@@map`) |
| `dateOfBirth` | `date_of_birth` |
| `createdAt` | `created_at` |

This keeps TypeScript types ergonomic while PostgreSQL conventions are preserved in the actual schema.
