-- Stored procedures for public.opd_visits (opd module)

CREATE OR ALTER PROCEDURE dbo.sp_ListOpdVisits
    @patientId  INT = NULL,
    @doctorId   INT = NULL,
    @status     NVARCHAR(20) = NULL,
    @skip       INT,
    @take       INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT v.id, v.patient_id AS patientId, v.doctor_id AS doctorId, v.visit_date AS visitDate,
           v.chief_complaint AS chiefComplaint, v.diagnosis, v.prescription, v.follow_up_date AS followUpDate,
           v.status, v.created_at AS createdAt, v.updated_at AS updatedAt,
           p.id AS patient_id, p.full_name AS patient_fullName, p.phone AS patient_phone,
           d.id AS doctor_id, d.specialization AS doctor_specialization
    FROM clinical.opd_visits v
    JOIN clinical.patients p ON p.id = v.patient_id
    JOIN clinical.doctors d ON d.id = v.doctor_id
    WHERE (@patientId IS NULL OR v.patient_id = @patientId)
      AND (@doctorId IS NULL OR v.doctor_id = @doctorId)
      AND (@status IS NULL OR v.status = @status)
    ORDER BY v.visit_date DESC
    OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY;

    SELECT COUNT(*) AS total
    FROM clinical.opd_visits v
    WHERE (@patientId IS NULL OR v.patient_id = @patientId)
      AND (@doctorId IS NULL OR v.doctor_id = @doctorId)
      AND (@status IS NULL OR v.status = @status);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetOpdVisitById
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT v.id, v.patient_id AS patientId, v.doctor_id AS doctorId, v.visit_date AS visitDate,
           v.chief_complaint AS chiefComplaint, v.diagnosis, v.prescription, v.follow_up_date AS followUpDate,
           v.status, v.created_at AS createdAt, v.updated_at AS updatedAt,
           p.id AS patient_id, p.full_name AS patient_fullName, p.phone AS patient_phone,
           d.id AS doctor_id, d.specialization AS doctor_specialization
    FROM clinical.opd_visits v
    JOIN clinical.patients p ON p.id = v.patient_id
    JOIN clinical.doctors d ON d.id = v.doctor_id
    WHERE v.id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_CreateOpdVisit
    @patientId        INT,
    @doctorId         INT,
    @chiefComplaint   NVARCHAR(MAX) = NULL,
    @diagnosis        NVARCHAR(MAX) = NULL,
    @prescription     NVARCHAR(MAX) = NULL,
    @followUpDate     DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO clinical.opd_visits (patient_id, doctor_id, visit_date, chief_complaint, diagnosis, prescription, follow_up_date, status)
    VALUES (@patientId, @doctorId, SYSUTCDATETIME(), @chiefComplaint, @diagnosis, @prescription, @followUpDate, 'OPEN');

    DECLARE @newId INT = CAST(SCOPE_IDENTITY() AS INT);
    EXEC dbo.sp_GetOpdVisitById @id = @newId;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_UpdateOpdVisit
    @id               INT,
    @chiefComplaint   NVARCHAR(MAX) = NULL,
    @diagnosis        NVARCHAR(MAX) = NULL,
    @prescription     NVARCHAR(MAX) = NULL,
    @followUpDate     DATE = NULL,
    @status           NVARCHAR(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE clinical.opd_visits
    SET chief_complaint = COALESCE(@chiefComplaint, chief_complaint),
        diagnosis        = COALESCE(@diagnosis, diagnosis),
        prescription     = COALESCE(@prescription, prescription),
        follow_up_date   = COALESCE(@followUpDate, follow_up_date),
        status           = COALESCE(@status, status),
        updated_at       = SYSUTCDATETIME()
    WHERE id = @id;

    EXEC dbo.sp_GetOpdVisitById @id = @id;
END
GO
