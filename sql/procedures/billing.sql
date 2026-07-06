-- Stored procedures for public.bills / public.bill_items (billing module)
-- Requires dbo.BillItemTableType (see sql/schema/001_create_schemas_and_tables.sql)

CREATE OR ALTER PROCEDURE dbo.sp_ListBills
    @patientId  INT = NULL,
    @status     NVARCHAR(20) = NULL,
    @skip       INT,
    @take       INT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @ids TABLE (id INT);
    INSERT INTO @ids (id)
    SELECT id FROM clinical.bills
    WHERE (@patientId IS NULL OR patient_id = @patientId)
      AND (@status IS NULL OR status = @status)
    ORDER BY bill_date DESC
    OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY;

    SELECT b.id, b.bill_number AS billNumber, b.patient_id AS patientId, b.total_amount AS totalAmount,
           b.paid_amount AS paidAmount, b.status, b.bill_date AS billDate,
           b.created_at AS createdAt, b.updated_at AS updatedAt,
           p.id AS patient_id, p.full_name AS patient_fullName, p.phone AS patient_phone
    FROM clinical.bills b
    JOIN clinical.patients p ON p.id = b.patient_id
    WHERE b.id IN (SELECT id FROM @ids)
    ORDER BY b.bill_date DESC;

    SELECT COUNT(*) AS total
    FROM clinical.bills
    WHERE (@patientId IS NULL OR patient_id = @patientId)
      AND (@status IS NULL OR status = @status);

    SELECT bi.id, bi.bill_id AS billId, bi.description, bi.quantity, bi.unit_price AS unitPrice, bi.total_price AS totalPrice
    FROM clinical.bill_items bi
    WHERE bi.bill_id IN (SELECT id FROM @ids);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetBillById
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT b.id, b.bill_number AS billNumber, b.patient_id AS patientId, b.total_amount AS totalAmount,
           b.paid_amount AS paidAmount, b.status, b.bill_date AS billDate,
           b.created_at AS createdAt, b.updated_at AS updatedAt,
           p.id AS patient_id, p.full_name AS patient_fullName, p.phone AS patient_phone
    FROM clinical.bills b
    JOIN clinical.patients p ON p.id = b.patient_id
    WHERE b.id = @id;

    SELECT id, bill_id AS billId, description, quantity, unit_price AS unitPrice, total_price AS totalPrice
    FROM clinical.bill_items WHERE bill_id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_CreateBill
    @billNumber   NVARCHAR(30),
    @patientId    INT,
    @totalAmount  DECIMAL(10,2),
    @paidAmount   DECIMAL(10,2) = 0,
    @status       NVARCHAR(20) = 'PENDING',
    @items        dbo.BillItemTableType READONLY
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRAN;

    INSERT INTO clinical.bills (bill_number, patient_id, total_amount, paid_amount, status, bill_date)
    VALUES (@billNumber, @patientId, @totalAmount, @paidAmount, @status, SYSUTCDATETIME());
    DECLARE @newId INT = CAST(SCOPE_IDENTITY() AS INT);

    INSERT INTO clinical.bill_items (bill_id, description, quantity, unit_price, total_price)
    SELECT @newId, description, quantity, unit_price, total_price FROM @items;

    COMMIT;

    EXEC dbo.sp_GetBillById @id = @newId;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_UpdateBill
    @id          INT,
    @paidAmount  DECIMAL(10,2) = NULL,
    @status      NVARCHAR(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE clinical.bills
    SET paid_amount = COALESCE(@paidAmount, paid_amount),
        status       = COALESCE(@status, status),
        updated_at   = SYSUTCDATETIME()
    WHERE id = @id;

    EXEC dbo.sp_GetBillById @id = @id;
END
GO
