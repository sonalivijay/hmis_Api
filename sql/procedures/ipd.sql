-- Stored procedures for public.ipd_admissions (ipd module)

CREATE OR ALTER PROCEDURE dbo.sp_ListIpdAdmissions
    @patientId  INT = NULL,
    @doctorId   INT = NULL,
    @status     NVARCHAR(20) = NULL,
    @skip       INT,
    @take       INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT i.id, i.patient_id AS patientId, i.doctor_id AS doctorId, i.bed_number AS bedNumber, i.ward,
           i.admission_date AS admissionDate, i.discharge_date AS dischargeDate, i.diagnosis, i.status,
           i.created_at AS createdAt, i.updated_at AS updatedAt,
           p.id AS patient_id, p.full_name AS patient_fullName, p.phone AS patient_phone,
           d.id AS doctor_id, d.specialization AS doctor_specialization
    FROM clinical.ipd_admissions i
    JOIN clinical.patients p ON p.id = i.patient_id
    JOIN clinical.doctors d ON d.id = i.doctor_id
    WHERE (@patientId IS NULL OR i.patient_id = @patientId)
      AND (@doctorId IS NULL OR i.doctor_id = @doctorId)
      AND (@status IS NULL OR i.status = @status)
    ORDER BY i.admission_date DESC
    OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY;

    SELECT COUNT(*) AS total
    FROM clinical.ipd_admissions i
    WHERE (@patientId IS NULL OR i.patient_id = @patientId)
      AND (@doctorId IS NULL OR i.doctor_id = @doctorId)
      AND (@status IS NULL OR i.status = @status);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetIpdAdmissionById
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT i.id, i.patient_id AS patientId, i.doctor_id AS doctorId, i.bed_number AS bedNumber, i.ward,
           i.admission_date AS admissionDate, i.discharge_date AS dischargeDate, i.diagnosis, i.status,
           i.created_at AS createdAt, i.updated_at AS updatedAt,
           p.id AS patient_id, p.full_name AS patient_fullName, p.phone AS patient_phone,
           d.id AS doctor_id, d.specialization AS doctor_specialization
    FROM clinical.ipd_admissions i
    JOIN clinical.patients p ON p.id = i.patient_id
    JOIN clinical.doctors d ON d.id = i.doctor_id
    WHERE i.id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_CreateIpdAdmission
    @patientId   INT,
    @doctorId    INT,
    @bedNumber   NVARCHAR(20) = NULL,
    @ward        NVARCHAR(50) = NULL,
    @diagnosis   NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO clinical.ipd_admissions (patient_id, doctor_id, bed_number, ward, admission_date, diagnosis, status)
    VALUES (@patientId, @doctorId, @bedNumber, @ward, SYSUTCDATETIME(), @diagnosis, 'ADMITTED');

    DECLARE @newId INT = CAST(SCOPE_IDENTITY() AS INT);
    EXEC dbo.sp_GetIpdAdmissionById @id = @newId;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_UpdateIpdAdmission
    @id             INT,
    @bedNumber      NVARCHAR(20) = NULL,
    @ward           NVARCHAR(50) = NULL,
    @dischargeDate  DATETIME2 = NULL,
    @diagnosis      NVARCHAR(MAX) = NULL,
    @status         NVARCHAR(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE clinical.ipd_admissions
    SET bed_number      = COALESCE(@bedNumber, bed_number),
        ward            = COALESCE(@ward, ward),
        discharge_date  = COALESCE(@dischargeDate, discharge_date),
        diagnosis       = COALESCE(@diagnosis, diagnosis),
        status          = COALESCE(@status, status),
        updated_at      = SYSUTCDATETIME()
    WHERE id = @id;

    EXEC dbo.sp_GetIpdAdmissionById @id = @id;
END
GO
