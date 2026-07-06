import * as usersRepo from './users.repository.js';
import { sanitizePagination, excludeFields } from '../../utils/helper.js';
import { NotFoundError, ForbiddenError } from '../../utils/ApiError.js';
import { ROLES } from '../../utils/constants.js';

/**
 * Retrieves a paginated, filtered list of users.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} query - Sanitized query parameters.
 * @param {string} [query.page]
 * @param {string} [query.limit]
 * @param {string} [query.search]
 * @param {string} [query.status]
 * @param {string} [query.role]
 * @param {object} _requestingUser - The authenticated requester (currently unused).
 * @returns {Promise<{users: object[], total: number, page: number, limit: number}>} The paginated user list.
 */
export async function getUsers(query, _requestingUser) {
    const { page, limit, skip } = sanitizePagination(query);

    const status = query.status !== undefined ? Number(query.status) : undefined;
    const { users, total } = await usersRepo.findAll({
        skip,
        take: limit,
        search: query.search,
        status,
        roleName: query.role
    });

    return {
        users: users.map((u) => excludeFields({ ...u, role: u.role.roleName }, ['password', 'roleId'])),
        total,
        page,
        limit
    };
}

/**
 * Retrieves a single user by id, enforcing that the requester is either the owner or an admin.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - User id.
 * @param {object} requestingUser - The authenticated requester.
 * @param {number} requestingUser.id
 * @param {string} requestingUser.role
 * @throws {NotFoundError} If the user is not found.
 * @throws {ForbiddenError} If the requester is neither the owner nor an admin.
 * @returns {Promise<object>} The user, with `password`/`roleId` excluded.
 */
export async function getUserById(id, requestingUser) {
    const user = await usersRepo.findById(id);
    if (!user) {
        throw new NotFoundError('User not found');
    }

    const isSelf = requestingUser.id === id;
    const isAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN].includes(requestingUser.role);
    if (!isSelf && !isAdmin) {
        throw new ForbiddenError('Access denied');
    }

    return excludeFields({ ...user, role: user.role.roleName }, ['password', 'roleId']);
}

/**
 * Updates a user's profile, enforcing that the requester is either the owner or an admin.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - User id.
 * @param {object} dto - Validated fields to update.
 * @param {object} requestingUser - The authenticated requester.
 * @param {number} requestingUser.id
 * @param {string} requestingUser.role
 * @throws {NotFoundError} If the user is not found.
 * @throws {ForbiddenError} If the requester is neither the owner nor an admin.
 * @returns {Promise<object>} The updated user, with `password`/`roleId` excluded.
 */
export async function updateUser(id, dto, requestingUser) {
    const user = await usersRepo.findById(id);
    if (!user) {
        throw new NotFoundError('User not found');
    }

    const isSelf = requestingUser.id === id;
    const isAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN].includes(requestingUser.role);
    if (!isSelf && !isAdmin) {
        throw new ForbiddenError('Access denied');
    }

    const updated = await usersRepo.updateById(id, dto);
    return excludeFields({ ...updated, role: updated.role.roleName }, ['password', 'roleId']);
}

/**
 * Deactivates a user. Only admins may perform this action.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - User id.
 * @param {object} requestingUser - The authenticated requester.
 * @param {string} requestingUser.role
 * @throws {ForbiddenError} If the requester is not an admin.
 * @throws {NotFoundError} If the user is not found.
 * @returns {Promise<object>} `{ message }`.
 */
export async function deactivateUser(id, requestingUser) {
    if (![ROLES.SUPER_ADMIN, ROLES.ADMIN].includes(requestingUser.role)) {
        throw new ForbiddenError('Only admins can deactivate users');
    }
    const user = await usersRepo.findById(id);
    if (!user) {
        throw new NotFoundError('User not found');
    }

    await usersRepo.deleteById(id);
    return { message: 'User deactivated' };
}
