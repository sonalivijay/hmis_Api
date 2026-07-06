-- Stored procedures for dashboard/report aggregates (reports module)

CREATE OR ALTER PROCEDURE dbo.sp_GetDashboardStats
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        (SELECT COUNT(*) FROM clinical.patients WHERE status = 1) AS totalPatients,
        (SELECT COUNT(*) FROM clinical.doctors WHERE status = 1) AS totalDoctors,
        (SELECT COUNT(*) FROM clinical.appointments WHERE appointment_date = CAST(SYSUTCDATETIME() AS DATE)) AS totalAppointmentsToday,
        (SELECT COUNT(*) FROM clinical.ipd_admissions WHERE status = 'ADMITTED') AS activeIpdAdmissions,
        (SELECT COUNT(*) FROM clinical.bills WHERE status IN ('PENDING', 'PARTIAL')) AS pendingBills,
        (SELECT COUNT(*) FROM clinical.lab_orders WHERE status IN ('PENDING', 'IN_PROGRESS')) AS pendingLabOrders;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetRevenueReport
    @startDate DATETIME2,
    @endDate   DATETIME2
AS
BEGIN
    SET NOCOUNT ON;
    SELECT total_amount AS totalAmount, paid_amount AS paidAmount, bill_date AS billDate, status
    FROM clinical.bills
    WHERE bill_date >= @startDate AND bill_date <= @endDate
      AND status IN ('PARTIAL', 'PAID');
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetAppointmentReport
    @startDate DATE,
    @endDate   DATE
AS
BEGIN
    SET NOCOUNT ON;
    SELECT status, COUNT(*) AS count
    FROM clinical.appointments
    WHERE appointment_date >= @startDate AND appointment_date <= @endDate
    GROUP BY status;
END
GO
