-- HMIS schema — schemas, tables, and the bill-item table type.
-- Run once against the target database before running sql/procedures/*.sql.

IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'auth')
    EXEC('CREATE SCHEMA auth');
GO
IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'clinical')
    EXEC('CREATE SCHEMA clinical');
GO

-- auth.user_roles ------------------------------------------------------
IF OBJECT_ID('auth.user_roles', 'U') IS NULL
CREATE TABLE auth.user_roles (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    role_name     NVARCHAR(50)  NOT NULL UNIQUE,
    role_type     NVARCHAR(50)  NOT NULL,
    permissions   NVARCHAR(MAX) NULL
);
GO

-- dbo.users --------------------------------------------------------------
IF OBJECT_ID('dbo.users', 'U') IS NULL
CREATE TABLE dbo.users (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    first_name    NVARCHAR(120) NOT NULL,
    last_name     NVARCHAR(120) NOT NULL,
    email         NVARCHAR(150) NOT NULL UNIQUE,
    mobile_no     NVARCHAR(20)  NULL,
    password      NVARCHAR(255) NOT NULL,
    role_id       INT           NOT NULL REFERENCES auth.user_roles(id),
    status        INT           NOT NULL DEFAULT 1,
    created_at    DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at    DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- public.patients ----------------------------------------------------------
IF OBJECT_ID('clinical.patients', 'U') IS NULL
CREATE TABLE clinical.patients (
    id             INT IDENTITY(1,1) PRIMARY KEY,
    patient_code   NVARCHAR(20)  NULL UNIQUE,
    full_name      NVARCHAR(120) NOT NULL,
    date_of_birth  DATE          NULL,
    gender         NVARCHAR(10)  NULL,
    phone          NVARCHAR(20)  NULL,
    email          NVARCHAR(150) NULL,
    address        NVARCHAR(MAX) NULL,
    blood_group    NVARCHAR(5)   NULL,
    status         INT           NOT NULL DEFAULT 1,
    created_at     DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at     DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- public.doctors -------------------------------------------------------
IF OBJECT_ID('clinical.doctors', 'U') IS NULL
CREATE TABLE clinical.doctors (
    id                INT IDENTITY(1,1) PRIMARY KEY,
    user_id           INT           NOT NULL UNIQUE REFERENCES dbo.users(id),
    specialization    NVARCHAR(100) NULL,
    qualification     NVARCHAR(200) NULL,
    experience_years  INT           NULL,
    consultation_fee  DECIMAL(10,2) NULL,
    status            INT           NOT NULL DEFAULT 1,
    created_at        DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at        DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- public.appointments ---------------------------------------------------
IF OBJECT_ID('clinical.appointments', 'U') IS NULL
CREATE TABLE clinical.appointments (
    id                 INT IDENTITY(1,1) PRIMARY KEY,
    patient_id         INT           NOT NULL REFERENCES clinical.patients(id),
    doctor_id          INT           NOT NULL REFERENCES clinical.doctors(id),
    appointment_date   DATE          NOT NULL,
    appointment_time   NVARCHAR(10)  NOT NULL,
    type               NVARCHAR(15)  NOT NULL DEFAULT 'OPD',
    status             NVARCHAR(20)  NOT NULL DEFAULT 'SCHEDULED',
    notes              NVARCHAR(MAX) NULL,
    created_at         DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at         DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- public.opd_visits ------------------------------------------------------
IF OBJECT_ID('clinical.opd_visits', 'U') IS NULL
CREATE TABLE clinical.opd_visits (
    id                INT IDENTITY(1,1) PRIMARY KEY,
    patient_id        INT           NOT NULL REFERENCES clinical.patients(id),
    doctor_id         INT           NOT NULL REFERENCES clinical.doctors(id),
    visit_date        DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    chief_complaint   NVARCHAR(MAX) NULL,
    diagnosis         NVARCHAR(MAX) NULL,
    prescription      NVARCHAR(MAX) NULL,
    follow_up_date    DATE          NULL,
    status            NVARCHAR(20)  NOT NULL DEFAULT 'OPEN',
    created_at        DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at        DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- public.ipd_admissions --------------------------------------------------
IF OBJECT_ID('clinical.ipd_admissions', 'U') IS NULL
CREATE TABLE clinical.ipd_admissions (
    id               INT IDENTITY(1,1) PRIMARY KEY,
    patient_id       INT           NOT NULL REFERENCES clinical.patients(id),
    doctor_id        INT           NOT NULL REFERENCES clinical.doctors(id),
    bed_number       NVARCHAR(20)  NULL,
    ward             NVARCHAR(50)  NULL,
    admission_date   DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    discharge_date   DATETIME2     NULL,
    diagnosis        NVARCHAR(MAX) NULL,
    status           NVARCHAR(20)  NOT NULL DEFAULT 'ADMITTED',
    created_at       DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at       DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- public.bills -------------------------------------------------------------
IF OBJECT_ID('clinical.bills', 'U') IS NULL
CREATE TABLE clinical.bills (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    bill_number   NVARCHAR(30)  NOT NULL UNIQUE,
    patient_id    INT           NOT NULL REFERENCES clinical.patients(id),
    total_amount  DECIMAL(10,2) NOT NULL,
    paid_amount   DECIMAL(10,2) NOT NULL DEFAULT 0,
    status        NVARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    bill_date     DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    created_at    DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at    DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- public.bill_items --------------------------------------------------------
IF OBJECT_ID('clinical.bill_items', 'U') IS NULL
CREATE TABLE clinical.bill_items (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    bill_id       INT           NOT NULL REFERENCES clinical.bills(id),
    description   NVARCHAR(200) NOT NULL,
    quantity      INT           NOT NULL DEFAULT 1,
    unit_price    DECIMAL(10,2) NOT NULL,
    total_price   DECIMAL(10,2) NOT NULL
);
GO

-- public.medicines --------------------------------------------------------
IF OBJECT_ID('clinical.medicines', 'U') IS NULL
CREATE TABLE clinical.medicines (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    name            NVARCHAR(100) NOT NULL,
    generic_name    NVARCHAR(100) NULL,
    category        NVARCHAR(50)  NULL,
    unit            NVARCHAR(20)  NULL,
    stock           INT           NOT NULL DEFAULT 0,
    reorder_level   INT           NOT NULL DEFAULT 10,
    unit_price      DECIMAL(10,2) NOT NULL,
    status          INT           NOT NULL DEFAULT 1,
    created_at      DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at      DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- public.dispensations -----------------------------------------------------
IF OBJECT_ID('clinical.dispensations', 'U') IS NULL
CREATE TABLE clinical.dispensations (
    id             INT IDENTITY(1,1) PRIMARY KEY,
    medicine_id    INT           NOT NULL REFERENCES clinical.medicines(id),
    quantity       INT           NOT NULL,
    dispensed_to   NVARCHAR(100) NULL,
    dispensed_at   DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    created_at     DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- public.lab_tests ----------------------------------------------------------
IF OBJECT_ID('clinical.lab_tests', 'U') IS NULL
CREATE TABLE clinical.lab_tests (
    id           INT IDENTITY(1,1) PRIMARY KEY,
    test_name    NVARCHAR(100) NOT NULL,
    category     NVARCHAR(50)  NULL,
    price        DECIMAL(10,2) NOT NULL,
    turnaround   INT           NULL,
    status       INT           NOT NULL DEFAULT 1,
    created_at   DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at   DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- public.lab_orders -----------------------------------------------------
IF OBJECT_ID('clinical.lab_orders', 'U') IS NULL
CREATE TABLE clinical.lab_orders (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    patient_id    INT           NOT NULL REFERENCES clinical.patients(id),
    test_id       INT           NOT NULL REFERENCES clinical.lab_tests(id),
    ordered_at    DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    result        NVARCHAR(MAX) NULL,
    result_date   DATETIME2     NULL,
    status        NVARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    created_at    DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at    DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- Table type for billing.sp_CreateBill's line-item TVP -------------------
IF TYPE_ID('dbo.BillItemTableType') IS NULL
CREATE TYPE dbo.BillItemTableType AS TABLE (
    description   NVARCHAR(200),
    quantity      INT,
    unit_price    DECIMAL(10,2),
    total_price   DECIMAL(10,2)
);
GO

-- Seed roles needed for registration (sp_GetDefaultRole looks up 'patient') --
IF NOT EXISTS (SELECT 1 FROM auth.user_roles WHERE role_name = 'super_admin')
    INSERT INTO auth.user_roles (role_name, role_type, permissions) VALUES ('super_admin', 'SYSTEM', NULL);
IF NOT EXISTS (SELECT 1 FROM auth.user_roles WHERE role_name = 'admin')
    INSERT INTO auth.user_roles (role_name, role_type, permissions) VALUES ('admin', 'SYSTEM', NULL);
IF NOT EXISTS (SELECT 1 FROM auth.user_roles WHERE role_name = 'doctor')
    INSERT INTO auth.user_roles (role_name, role_type, permissions) VALUES ('doctor', 'STAFF', NULL);
IF NOT EXISTS (SELECT 1 FROM auth.user_roles WHERE role_name = 'patient')
    INSERT INTO auth.user_roles (role_name, role_type, permissions) VALUES ('patient', 'PUBLIC', NULL);
GO
