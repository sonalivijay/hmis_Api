-- Stored procedures for public.appointments (appointments module)
-- List/Get join patients + doctors with prefixed columns (patient_*, doctor_*)
-- so the repository can reshape rows into { ...appointment, patient: {...}, doctor: {...} }.

CREATE OR ALTER PROCEDURE dbo.sp_ListAppointments
    @patientId  INT = NULL,
    @doctorId   INT = NULL,
    @status     NVARCHAR(20) = NULL,
    @date       DATE = NULL,
    @skip       INT,
    @take       INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT a.id, a.patient_id AS patientId, a.doctor_id AS doctorId, a.appointment_date AS appointmentDate,
           a.appointment_time AS appointmentTime, a.type, a.status, a.notes,
           a.created_at AS createdAt, a.updated_at AS updatedAt,
           p.id AS patient_id, p.patient_code AS patient_patientCode, p.full_name AS patient_fullName,
           p.phone AS patient_phone, p.email AS patient_email, p.status AS patient_status,
           d.id AS doctor_id, d.user_id AS doctor_userId, d.specialization AS doctor_specialization,
           d.consultation_fee AS doctor_consultationFee, d.status AS doctor_status
    FROM clinical.appointments a
    JOIN clinical.patients p ON p.id = a.patient_id
    JOIN clinical.doctors d ON d.id = a.doctor_id
    WHERE (@patientId IS NULL OR a.patient_id = @patientId)
      AND (@doctorId IS NULL OR a.doctor_id = @doctorId)
      AND (@status IS NULL OR a.status = @status)
      AND (@date IS NULL OR a.appointment_date = @date)
    ORDER BY a.appointment_date ASC
    OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY;

    SELECT COUNT(*) AS total
    FROM clinical.appointments a
    WHERE (@patientId IS NULL OR a.patient_id = @patientId)
      AND (@doctorId IS NULL OR a.doctor_id = @doctorId)
      AND (@status IS NULL OR a.status = @status)
      AND (@date IS NULL OR a.appointment_date = @date);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetAppointmentById
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT a.id, a.patient_id AS patientId, a.doctor_id AS doctorId, a.appointment_date AS appointmentDate,
           a.appointment_time AS appointmentTime, a.type, a.status, a.notes,
           a.created_at AS createdAt, a.updated_at AS updatedAt,
           p.id AS patient_id, p.patient_code AS patient_patientCode, p.full_name AS patient_fullName,
           p.phone AS patient_phone, p.email AS patient_email, p.status AS patient_status,
           d.id AS doctor_id, d.user_id AS doctor_userId, d.specialization AS doctor_specialization,
           d.consultation_fee AS doctor_consultationFee, d.status AS doctor_status
    FROM clinical.appointments a
    JOIN clinical.patients p ON p.id = a.patient_id
    JOIN clinical.doctors d ON d.id = a.doctor_id
    WHERE a.id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_CreateAppointment
    @patientId         INT,
    @doctorId          INT,
    @appointmentDate   DATE,
    @appointmentTime   NVARCHAR(10),
    @type              NVARCHAR(15) = 'OPD',
    @notes             NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO clinical.appointments (patient_id, doctor_id, appointment_date, appointment_time, type, status, notes)
    VALUES (@patientId, @doctorId, @appointmentDate, @appointmentTime, COALESCE(@type, 'OPD'), 'SCHEDULED', @notes);

    DECLARE @newId INT = CAST(SCOPE_IDENTITY() AS INT);
    EXEC dbo.sp_GetAppointmentById @id = @newId;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_UpdateAppointment
    @id                INT,
    @appointmentDate   DATE = NULL,
    @appointmentTime   NVARCHAR(10) = NULL,
    @type              NVARCHAR(15) = NULL,
    @status            NVARCHAR(20) = NULL,
    @notes             NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE clinical.appointments
    SET appointment_date = COALESCE(@appointmentDate, appointment_date),
        appointment_time = COALESCE(@appointmentTime, appointment_time),
        type             = COALESCE(@type, type),
        status           = COALESCE(@status, status),
        notes            = COALESCE(@notes, notes),
        updated_at       = SYSUTCDATETIME()
    WHERE id = @id;

    EXEC dbo.sp_GetAppointmentById @id = @id;
END
GO
