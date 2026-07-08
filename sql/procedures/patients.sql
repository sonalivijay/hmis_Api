-- Stored procedures for public.patients (patients module)

CREATE OR ALTER PROCEDURE dbo.sp_ListPatients
    @search   NVARCHAR(100) = NULL,
    @status   INT = NULL,
    @skip     INT,
    @take     INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        id,
        patient_code AS patientCode,
        full_name AS fullName,
        date_of_birth AS dateOfBirth,
        gender,
        phone,
        email,
        address,
        blood_group AS bloodGroup,
        guardian_name AS guardianName,
        guardian_relationship AS guardianRelationship,
        status,
        created_at AS createdAt,
        updated_at AS updatedAt
    FROM clinical.patients
    WHERE
        (@search IS NULL
            OR full_name LIKE '%' + @search + '%'
            OR phone LIKE '%' + @search + '%'
            OR patient_code LIKE '%' + @search + '%')
        AND (@status IS NULL OR status = @status)
    ORDER BY created_at DESC
    OFFSET @skip ROWS
    FETCH NEXT @take ROWS ONLY;

    SELECT COUNT(*) AS total
    FROM clinical.patients
    WHERE
        (@search IS NULL
            OR full_name LIKE '%' + @search + '%'
            OR phone LIKE '%' + @search + '%'
            OR patient_code LIKE '%' + @search + '%')
        AND (@status IS NULL OR status = @status);
END;
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetPatientById
    @id INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        id,
        patient_code AS patientCode,
        full_name AS fullName,
        date_of_birth AS dateOfBirth,
        gender,
        phone,
        email,
        address,
        blood_group AS bloodGroup,
        guardian_name AS guardianName,
        guardian_relationship AS guardianRelationship,
        status,
        created_at AS createdAt,
        updated_at AS updatedAt
    FROM clinical.patients
    WHERE id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_CreatePatient
    @patientCode   NVARCHAR(20)  = NULL,
    @fullName      NVARCHAR(120),
    @dateOfBirth   DATE          = NULL,
    @gender        NVARCHAR(10)  = NULL,
    @phone         NVARCHAR(20)  = NULL,
    @email         NVARCHAR(150) = NULL,
    @address       NVARCHAR(MAX) = NULL,
    @bloodGroup    NVARCHAR(5)   = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO clinical.patients (patient_code, full_name, date_of_birth, gender, phone, email, address, blood_group, status)
    OUTPUT INSERTED.id, INSERTED.patient_code AS patientCode, INSERTED.full_name AS fullName,
           INSERTED.date_of_birth AS dateOfBirth, INSERTED.gender, INSERTED.phone, INSERTED.email,
           INSERTED.address, INSERTED.blood_group AS bloodGroup, INSERTED.status,
           INSERTED.created_at AS createdAt, INSERTED.updated_at AS updatedAt
    VALUES (@patientCode, @fullName, @dateOfBirth, @gender, @phone, @email, @address, @bloodGroup, 1);
END
GO
CREATE OR ALTER PROCEDURE dbo.sp_UpdatePatient
    @id                     INT,
    @fullName               NVARCHAR(120) = NULL,
    @dateOfBirth            DATE          = NULL,
    @gender                 NVARCHAR(10)  = NULL,
    @phone                  NVARCHAR(20)  = NULL,
    @email                  NVARCHAR(150) = NULL,
    @address                NVARCHAR(MAX) = NULL,
    @bloodGroup             NVARCHAR(5)   = NULL,
    @guardianName           NVARCHAR(120) = NULL,
    @guardianRelationship   NVARCHAR(50)  = NULL,
    @status                 INT           = NULL
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE clinical.patients
    SET
        full_name = COALESCE(@fullName, full_name),
        date_of_birth = COALESCE(@dateOfBirth, date_of_birth),
        gender = COALESCE(@gender, gender),
        phone = COALESCE(@phone, phone),
        email = COALESCE(@email, email),
        address = COALESCE(@address, address),
        blood_group = COALESCE(@bloodGroup, blood_group),
        guardian_name = COALESCE(@guardianName, guardian_name),
        guardian_relationship = COALESCE(@guardianRelationship, guardian_relationship),
        status = COALESCE(@status, status),
        updated_at = SYSUTCDATETIME()
    WHERE id = @id;

    EXEC dbo.sp_GetPatientById @id = @id;
END
GO


CREATE OR ALTER PROCEDURE dbo.sp_DeactivatePatient
    @id INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE clinical.patients
    SET
        status = 0,
        updated_at = SYSUTCDATETIME()
    WHERE id = @id;

    EXEC dbo.sp_GetPatientById @id = @id;
END
GO