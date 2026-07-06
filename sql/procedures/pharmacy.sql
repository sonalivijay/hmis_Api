-- Stored procedures for public.medicines / public.dispensations (pharmacy module)

CREATE OR ALTER PROCEDURE dbo.sp_ListMedicines
    @search   NVARCHAR(100) = NULL,
    @status   INT = NULL,
    @skip     INT,
    @take     INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id, name, generic_name AS genericName, category, unit, stock, reorder_level AS reorderLevel,
           unit_price AS unitPrice, status, created_at AS createdAt, updated_at AS updatedAt
    FROM clinical.medicines
    WHERE (@search IS NULL OR name LIKE '%' + @search + '%')
      AND (@status IS NULL OR status = @status)
    ORDER BY name ASC
    OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY;

    SELECT COUNT(*) AS total
    FROM clinical.medicines
    WHERE (@search IS NULL OR name LIKE '%' + @search + '%')
      AND (@status IS NULL OR status = @status);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetMedicineById
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id, name, generic_name AS genericName, category, unit, stock, reorder_level AS reorderLevel,
           unit_price AS unitPrice, status, created_at AS createdAt, updated_at AS updatedAt
    FROM clinical.medicines WHERE id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_CreateMedicine
    @name           NVARCHAR(100),
    @genericName    NVARCHAR(100) = NULL,
    @category       NVARCHAR(50) = NULL,
    @unit           NVARCHAR(20) = NULL,
    @stock          INT = 0,
    @reorderLevel   INT = 10,
    @unitPrice      DECIMAL(10,2)
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO clinical.medicines (name, generic_name, category, unit, stock, reorder_level, unit_price, status)
    OUTPUT INSERTED.id, INSERTED.name, INSERTED.generic_name AS genericName, INSERTED.category, INSERTED.unit,
           INSERTED.stock, INSERTED.reorder_level AS reorderLevel, INSERTED.unit_price AS unitPrice,
           INSERTED.status, INSERTED.created_at AS createdAt, INSERTED.updated_at AS updatedAt
    VALUES (@name, @genericName, @category, @unit, COALESCE(@stock, 0), COALESCE(@reorderLevel, 10), @unitPrice, 1);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_UpdateMedicine
    @id             INT,
    @name           NVARCHAR(100) = NULL,
    @genericName    NVARCHAR(100) = NULL,
    @category       NVARCHAR(50) = NULL,
    @unit           NVARCHAR(20) = NULL,
    @reorderLevel   INT = NULL,
    @unitPrice      DECIMAL(10,2) = NULL,
    @status         INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE clinical.medicines
    SET name           = COALESCE(@name, name),
        generic_name   = COALESCE(@genericName, generic_name),
        category       = COALESCE(@category, category),
        unit           = COALESCE(@unit, unit),
        reorder_level  = COALESCE(@reorderLevel, reorder_level),
        unit_price     = COALESCE(@unitPrice, unit_price),
        status         = COALESCE(@status, status),
        updated_at     = SYSUTCDATETIME()
    WHERE id = @id;

    EXEC dbo.sp_GetMedicineById @id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_DispenseMedicine
    @medicineId   INT,
    @quantity     INT,
    @dispensedTo  NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRAN;

    UPDATE clinical.medicines SET stock = stock - @quantity, updated_at = SYSUTCDATETIME() WHERE id = @medicineId;

    INSERT INTO clinical.dispensations (medicine_id, quantity, dispensed_to, dispensed_at)
    VALUES (@medicineId, @quantity, @dispensedTo, SYSUTCDATETIME());
    DECLARE @dispensationId INT = CAST(SCOPE_IDENTITY() AS INT);

    COMMIT;

    SELECT id, name, generic_name AS genericName, category, unit, stock, reorder_level AS reorderLevel,
           unit_price AS unitPrice, status, created_at AS createdAt, updated_at AS updatedAt
    FROM clinical.medicines WHERE id = @medicineId;

    SELECT id, medicine_id AS medicineId, quantity, dispensed_to AS dispensedTo,
           dispensed_at AS dispensedAt, created_at AS createdAt
    FROM clinical.dispensations WHERE id = @dispensationId;
END
GO
