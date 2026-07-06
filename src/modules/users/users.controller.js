import * as usersService from './users.service.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';

/**
 * Lists users with pagination and optional filters (admin only).
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.query
 * @param {string} [req.query.page]
 * @param {string} [req.query.limit]
 * @param {string} [req.query.search]
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with a paginated list of users.
 * @swagger
 * /users:
 *   get:
 *     tags: [Users]
 *     summary: List all users (admin)
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 */
export async function getUsers(req, res) {
    const { users, total, page, limit } = await usersService.getUsers(req.query, req.user);
    sendPaginated(res, users, total, page, limit, 'Users retrieved');
}

/**
 * Retrieves a single user by id.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request (requires `req.user` from the auth middleware).
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').default} If the user is not found or access is denied.
 * @returns {Promise<void>} Sends 200 with the user.
 * @swagger
 * /users/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Get a user by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 */
export async function getUserById(req, res) {
    const user = await usersService.getUserById(Number(req.params.id), req.user);
    sendSuccess(res, user, 'User retrieved');
}

/**
 * Updates a user's profile.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request (requires `req.user` from the auth middleware).
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').default} If the user is not found or access is denied.
 * @returns {Promise<void>} Sends 200 with the updated user.
 * @swagger
 * /users/{id}:
 *   put:
 *     tags: [Users]
 *     summary: Update user profile
 */
export async function updateUser(req, res) {
    const user = await usersService.updateUser(Number(req.params.id), req.body, req.user);
    sendSuccess(res, user, 'Profile updated');
}

/**
 * Deactivates a user (admin only).
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request (requires `req.user` from the auth middleware).
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').default} If the user is not found or the requester lacks permission.
 * @returns {Promise<void>} Sends 200 with a confirmation message.
 * @swagger
 * /users/{id}:
 *   delete:
 *     tags: [Users]
 *     summary: Deactivate a user (admin)
 */
export async function deactivateUser(req, res) {
    const result = await usersService.deactivateUser(Number(req.params.id), req.user);
    sendSuccess(res, result);
}

/**
 * Retrieves the authenticated user's own profile.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request (requires `req.user` from the auth middleware).
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with the user's own profile.
 * @swagger
 * /users/me:
 *   get:
 *     tags: [Users]
 *     summary: Get own profile
 */
export async function getMe(req, res) {
    const user = await usersService.getUserById(req.user.id, req.user);
    sendSuccess(res, user, 'Profile retrieved');
}
