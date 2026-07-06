import { callProcedure } from '../../utils/storedProcedure.js';

/**
 * Reshapes a flat `role_*`-prefixed row (from a JOIN with auth.user_roles)
 * into a user object with a nested `role` property.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object|undefined} row - Raw recordset row from a user stored procedure.
 * @returns {object|null} User object with `role: { id, roleName, roleType, permissions }`, or `null` if `row` is falsy.
 */
function mapUserRow(row) {
    if (!row) {
        return null;
    }
    const { role_id, role_roleName, role_roleType, role_permissions, ...user } = row;
    return {
        ...user,
        role: { id: role_id, roleName: role_roleName, roleType: role_roleType, permissions: role_permissions }
    };
}

/**
 * Finds a user by email, joined with their role.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} email
 * @returns {Promise<object|null>} The user (with nested `role`), or `null` if no match.
 */
export async function findUserByEmail(email) {
    const { recordset } = await callProcedure('sp_GetUserByEmail', { email });
    return mapUserRow(recordset[0]);
}

/**
 * Finds a user by primary key, joined with their role.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id
 * @returns {Promise<object|null>} The user (with nested `role`), or `null` if no match.
 */
export async function findUserById(id) {
    const { recordset } = await callProcedure('sp_GetUserById', { id });
    return mapUserRow(recordset[0]);
}

/**
 * Creates a new user via sp_RegisterUser.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} data
 * @param {string} data.firstName
 * @param {string} data.lastName
 * @param {string} data.email
 * @param {string} data.password - Already-hashed password.
 * @param {string|null} [data.mobileNo]
 * @param {number} data.roleId
 * @returns {Promise<object|null>} The newly created user (with nested `role`).
 */
export async function createUser(data) {
    const { recordset } = await callProcedure('sp_RegisterUser', {
        first_name: data.firstName,
        last_name: data.lastName,
        email: data.email,
        password: data.password,
        mobile_no: data.mobileNo ?? null,
        role_id: data.roleId,
        created_by: 1
    });
    return recordset[0] ? mapUserRow(recordset[0]) : null;
}

/**
 * Updates a user's password hash.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} userId
 * @param {string} hashedPassword - Already-hashed password.
 * @returns {Promise<object|null>} The updated user (with nested `role`).
 */
export async function updateUserPassword(userId, hashedPassword) {
    const { recordset } = await callProcedure('sp_UpdateUserPassword', { id: userId, password: hashedPassword });
    return mapUserRow(recordset[0]);
}

/**
 * Finds a role by primary key.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} roleId
 * @returns {Promise<object|null>} The role, or `null` if no match.
 */
export async function findRoleById(roleId) {
    const { recordset } = await callProcedure('sp_GetRoleById', { id: roleId });
    return recordset[0] ?? null;
}

/**
 * Finds the default role assigned to new registrations that omit `roleId` ('patient').
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @returns {Promise<object|null>} The default role, or `null` if not configured.
 */
export async function findDefaultRole() {
    const { recordset } = await callProcedure('sp_GetDefaultRole');
    return recordset[0] ?? null;
}
