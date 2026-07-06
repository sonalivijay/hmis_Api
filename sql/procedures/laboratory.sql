-- Stored procedures for public.lab_tests / public.lab_orders (laboratory module)

CREATE OR ALTER PROCEDURE dbo.sp_ListLabTests
    @search    NVARCHAR(100) = NULL,
    @category  NVARCHAR(50) = NULL,
    @skip      INT,
    @take      INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id, test_name AS testName, category, price, turnaround, status,
           created_at AS createdAt, updated_at AS updatedAt
    FROM clinical.lab_tests
    WHERE (@search IS NULL OR test_name LIKE '%' + @search + '%')
      AND (@category IS NULL OR category = @category)
    ORDER BY test_name ASC
    OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY;

    SELECT COUNT(*) AS total
    FROM clinical.lab_tests
    WHERE (@search IS NULL OR test_name LIKE '%' + @search + '%')
      AND (@category IS NULL OR category = @category);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetLabTestById
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id, test_name AS testName, category, price, turnaround, status,
           created_at AS createdAt, updated_at AS updatedAt
    FROM clinical.lab_tests WHERE id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_CreateLabTest
    @testName    NVARCHAR(100),
    @category    NVARCHAR(50) = NULL,
    @price       DECIMAL(10,2),
    @turnaround  INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO clinical.lab_tests (test_name, category, price, turnaround, status)
    OUTPUT INSERTED.id, INSERTED.test_name AS testName, INSERTED.category, INSERTED.price,
           INSERTED.turnaround, INSERTED.status, INSERTED.created_at AS createdAt, INSERTED.updated_at AS updatedAt
    VALUES (@testName, @category, @price, @turnaround, 1);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_UpdateLabTest
    @id          INT,
    @testName    NVARCHAR(100) = NULL,
    @category    NVARCHAR(50) = NULL,
    @price       DECIMAL(10,2) = NULL,
    @turnaround  INT = NULL,
    @status      INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE clinical.lab_tests
    SET test_name   = COALESCE(@testName, test_name),
        category    = COALESCE(@category, category),
        price       = COALESCE(@price, price),
        turnaround  = COALESCE(@turnaround, turnaround),
        status      = COALESCE(@status, status),
        updated_at  = SYSUTCDATETIME()
    WHERE id = @id;

    EXEC dbo.sp_GetLabTestById @id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_ListLabOrders
    @patientId  INT = NULL,
    @status     NVARCHAR(20) = NULL,
    @skip       INT,
    @take       INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT o.id, o.patient_id AS patientId, o.test_id AS testId, o.ordered_at AS orderedAt,
           o.result, o.result_date AS resultDate, o.status,
           o.created_at AS createdAt, o.updated_at AS updatedAt,
           p.id AS patient_id, p.full_name AS patient_fullName, p.phone AS patient_phone,
           t.id AS test_id, t.test_name AS test_testName, t.price AS test_price
    FROM clinical.lab_orders o
    JOIN clinical.patients p ON p.id = o.patient_id
    JOIN clinical.lab_tests t ON t.id = o.test_id
    WHERE (@patientId IS NULL OR o.patient_id = @patientId)
      AND (@status IS NULL OR o.status = @status)
    ORDER BY o.ordered_at DESC
    OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY;

    SELECT COUNT(*) AS total
    FROM clinical.lab_orders o
    WHERE (@patientId IS NULL OR o.patient_id = @patientId)
      AND (@status IS NULL OR o.status = @status);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetLabOrderById
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT o.id, o.patient_id AS patientId, o.test_id AS testId, o.ordered_at AS orderedAt,
           o.result, o.result_date AS resultDate, o.status,
           o.created_at AS createdAt, o.updated_at AS updatedAt,
           p.id AS patient_id, p.full_name AS patient_fullName, p.phone AS patient_phone,
           t.id AS test_id, t.test_name AS test_testName, t.price AS test_price
    FROM clinical.lab_orders o
    JOIN clinical.patients p ON p.id = o.patient_id
    JOIN clinical.lab_tests t ON t.id = o.test_id
    WHERE o.id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_CreateLabOrder
    @patientId  INT,
    @testId     INT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO clinical.lab_orders (patient_id, test_id, ordered_at, status)
    VALUES (@patientId, @testId, SYSUTCDATETIME(), 'PENDING');

    DECLARE @newId INT = CAST(SCOPE_IDENTITY() AS INT);
    EXEC dbo.sp_GetLabOrderById @id = @newId;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_UpdateLabOrder
    @id           INT,
    @result       NVARCHAR(MAX) = NULL,
    @resultDate   DATETIME2 = NULL,
    @status       NVARCHAR(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE clinical.lab_orders
    SET result       = COALESCE(@result, result),
        result_date  = COALESCE(@resultDate, result_date),
        status       = COALESCE(@status, status),
        updated_at   = SYSUTCDATETIME()
    WHERE id = @id;

    EXEC dbo.sp_GetLabOrderById @id = @id;
END
GO
