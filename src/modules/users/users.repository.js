import { callProcedure } from '../../utils/storedProcedure.js';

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
 * Fetches a paginated, filtered list of users via the `sp_ListUsers` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} root0 - Query options.
 * @param {number} root0.skip - Number of rows to skip.
 * @param {number} root0.take - Number of rows to return.
 * @param {string} [root0.search] - Free-text search term.
 * @param {number} [root0.status] - Filter by user status.
 * @param {string} [root0.roleName] - Filter by role name.
 * @returns {Promise<{users: object[], total: number}>} The matching users and total count.
 */
export async function findAll({ skip, take, search, status, roleName }) {
    const result = await callProcedure('sp_ListUsers', {
        search: search ?? null,
        status: status ?? null,
        roleName: roleName ?? null,
        skip,
        take
    });
    return { users: result.recordsets[0].map(mapUserRow), total: result.recordsets[1][0].total };
}

/**
 * Fetches a single user by id via the `sp_GetUserById` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - User id.
 * @returns {Promise<object|null>} The user, or `null` if not found.
 */
export async function findById(id) {
    const { recordset } = await callProcedure('sp_GetUserById', { id });
    return mapUserRow(recordset[0]);
}

/**
 * Updates a user's profile fields via the `sp_UpdateUser` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - User id.
 * @param {object} data - Fields to update.
 * @param {string} [data.firstName]
 * @param {string} [data.lastName]
 * @param {string} [data.mobileNo]
 * @param {number} [data.status]
 * @returns {Promise<object>} The updated user.
 */
export async function updateById(id, data) {
    const { recordset } = await callProcedure('sp_UpdateUser', {
        id,
        firstName: data.firstName ?? null,
        lastName: data.lastName ?? null,
        mobileNo: data.mobileNo ?? null,
        status: data.status ?? null
    });
    return mapUserRow(recordset[0]);
}

/**
 * Deactivates a user via the `sp_DeactivateUser` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - User id.
 * @returns {Promise<object>} The deactivated user.
 */
export async function deleteById(id) {
    const { recordset } = await callProcedure('sp_DeactivateUser', { id });
    return mapUserRow(recordset[0]);
}
