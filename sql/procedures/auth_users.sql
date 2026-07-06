-- Stored procedures for dbo.users / auth.user_roles (auth + users modules)

CREATE OR ALTER PROCEDURE dbo.sp_RegisterUser
    @first_name NVARCHAR(120),
    @last_name  NVARCHAR(120),
    @email      NVARCHAR(150),
    @password   NVARCHAR(255),
    @mobile_no  NVARCHAR(20) = NULL,
    @role_id    INT,
    @created_by BIGINT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.users (first_name, last_name, email, mobile_no, password, role_id, status)
    OUTPUT INSERTED.id, INSERTED.first_name AS firstName, INSERTED.last_name AS lastName,
           INSERTED.email, INSERTED.mobile_no AS mobileNo, INSERTED.role_id AS roleId,
           INSERTED.status, INSERTED.created_at AS createdAt, INSERTED.updated_at AS updatedAt
    VALUES (@first_name, @last_name, @email, @mobile_no, @password, @role_id, 1);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetUserByEmail
    @email NVARCHAR(150)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT u.id, u.first_name AS firstName, u.last_name AS lastName, u.email,
           u.mobile_no AS mobileNo, u.password, u.role_id AS roleId, u.status,
           u.created_at AS createdAt, u.updated_at AS updatedAt,
           r.id AS role_id, r.role_name AS role_roleName, r.role_type AS role_roleType,
           r.permissions AS role_permissions
    FROM dbo.users u
    JOIN auth.user_roles r ON r.id = u.role_id
    WHERE u.email = @email;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetUserById
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT u.id, u.first_name AS firstName, u.last_name AS lastName, u.email,
           u.mobile_no AS mobileNo, u.password, u.role_id AS roleId, u.status,
           u.created_at AS createdAt, u.updated_at AS updatedAt,
           r.id AS role_id, r.role_name AS role_roleName, r.role_type AS role_roleType,
           r.permissions AS role_permissions
    FROM dbo.users u
    JOIN auth.user_roles r ON r.id = u.role_id
    WHERE u.id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_UpdateUserPassword
    @id INT,
    @password NVARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.users SET password = @password, updated_at = SYSUTCDATETIME() WHERE id = @id;
    EXEC dbo.sp_GetUserById @id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetRoleById
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id, role_name AS roleName, role_type AS roleType, permissions
    FROM auth.user_roles WHERE id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GetDefaultRole
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id, role_name AS roleName, role_type AS roleType, permissions
    FROM auth.user_roles WHERE role_name = 'patient';
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_ListUsers
    @search    NVARCHAR(100) = NULL,
    @status    INT = NULL,
    @roleName  NVARCHAR(50) = NULL,
    @skip      INT,
    @take      INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT u.id, u.first_name AS firstName, u.last_name AS lastName, u.email,
           u.mobile_no AS mobileNo, u.role_id AS roleId, u.status,
           u.created_at AS createdAt, u.updated_at AS updatedAt,
           r.id AS role_id, r.role_name AS role_roleName, r.role_type AS role_roleType,
           r.permissions AS role_permissions
    FROM dbo.users u
    JOIN auth.user_roles r ON r.id = u.role_id
    WHERE (@search IS NULL OR u.first_name LIKE '%' + @search + '%' OR u.last_name LIKE '%' + @search + '%' OR u.email LIKE '%' + @search + '%')
      AND (@status IS NULL OR u.status = @status)
      AND (@roleName IS NULL OR r.role_name = @roleName)
    ORDER BY u.created_at DESC
    OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY;

    SELECT COUNT(*) AS total
    FROM dbo.users u
    JOIN auth.user_roles r ON r.id = u.role_id
    WHERE (@search IS NULL OR u.first_name LIKE '%' + @search + '%' OR u.last_name LIKE '%' + @search + '%' OR u.email LIKE '%' + @search + '%')
      AND (@status IS NULL OR u.status = @status)
      AND (@roleName IS NULL OR r.role_name = @roleName);
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_UpdateUser
    @id         INT,
    @firstName  NVARCHAR(120) = NULL,
    @lastName   NVARCHAR(120) = NULL,
    @mobileNo   NVARCHAR(20)  = NULL,
    @status     INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.users
    SET first_name = COALESCE(@firstName, first_name),
        last_name  = COALESCE(@lastName, last_name),
        mobile_no  = COALESCE(@mobileNo, mobile_no),
        status     = COALESCE(@status, status),
        updated_at = SYSUTCDATETIME()
    WHERE id = @id;

    EXEC dbo.sp_GetUserById @id = @id;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_DeactivateUser
    @id INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.users SET status = 0, updated_at = SYSUTCDATETIME() WHERE id = @id;
    EXEC dbo.sp_GetUserById @id = @id;
END
GO
