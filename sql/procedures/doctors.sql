-- Stored procedures for public.doctors (doctors module)

CREATE OR ALTER PROCEDURE dbo.sp_ListDoctors
    @specialization NVARCHAR(100) = NULL,
    @skip           INT,
    @take           INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id, user_id AS userId, specialization, qualification, experience_years AS experienceYears,
           consultation_fee AS consultationFee, status, created_at AS createdAt, updated_at AS updatedAt
    FROM clinical.doctors
    WHERE (@specialization IS NULL OR specialization LIKE '%' + @specialization + '%')
    ORDER BY created_at DESC
    OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY;

    SELECT COUNT(*) AS total
    FROM clinical.doctors
    WHERE (@specialization IS NULL OR specialization LIKE '%' + @specialization + '%');
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetDoctorById
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id, user_id AS userId, specialization, qualification, experience_years AS experienceYears,
           consultation_fee AS consultationFee, status, created_at AS createdAt, updated_at AS updatedAt
    FROM clinical.doctors WHERE id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_CreateDoctor
    @userId           INT,
    @specialization   NVARCHAR(100) = NULL,
    @qualification    NVARCHAR(200) = NULL,
    @experienceYears  INT = NULL,
    @consultationFee  DECIMAL(10,2) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO clinical.doctors (user_id, specialization, qualification, experience_years, consultation_fee, status)
    OUTPUT INSERTED.id, INSERTED.user_id AS userId, INSERTED.specialization, INSERTED.qualification,
           INSERTED.experience_years AS experienceYears, INSERTED.consultation_fee AS consultationFee,
           INSERTED.status, INSERTED.created_at AS createdAt, INSERTED.updated_at AS updatedAt
    VALUES (@userId, @specialization, @qualification, @experienceYears, @consultationFee, 1);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_UpdateDoctor
    @id               INT,
    @specialization   NVARCHAR(100) = NULL,
    @qualification    NVARCHAR(200) = NULL,
    @experienceYears  INT = NULL,
    @consultationFee  DECIMAL(10,2) = NULL,
    @status           INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE clinical.doctors
    SET specialization    = COALESCE(@specialization, specialization),
        qualification     = COALESCE(@qualification, qualification),
        experience_years  = COALESCE(@experienceYears, experience_years),
        consultation_fee  = COALESCE(@consultationFee, consultation_fee),
        status            = COALESCE(@status, status),
        updated_at        = SYSUTCDATETIME()
    WHERE id = @id;

    EXEC dbo.sp_GetDoctorById @id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_DeactivateDoctor
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE clinical.doctors SET status = 0, updated_at = SYSUTCDATETIME() WHERE id = @id;
    EXEC dbo.sp_GetDoctorById @id = @id;
END
GO
