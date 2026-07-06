import * as authService from './auth.service.js';
import { sendSuccess, sendCreated } from '../../utils/response.js';
import redis from '../../config/redis.js';

/**
 * Registers a new user account.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').ConflictError} If the email is already registered.
 * @returns {Promise<void>} Sends 201 with the created user.
 */
export async function register(req, res) {
    const user = await authService.register(req.body);
    sendCreated(res, user, 'Registration successful');
}

/**
 * Logs a user in and issues an access/refresh token pair.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {string} req.body.email
 * @param {string} req.body.password
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').UnauthorizedError} If the credentials are invalid or
 *   the account is deactivated.
 * @returns {Promise<void>} Sends 200 with `{ accessToken, refreshToken, expiresIn, user }`.
 */
export async function login(req, res) {
    const tokens = await authService.login(req.body);
    sendSuccess(res, tokens, 'Login successful');
}

/**
 * Exchanges a valid refresh token for a new access/refresh token pair.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {string} req.body.refreshToken
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').UnauthorizedError} If the refresh token is invalid, expired, or revoked.
 * @returns {Promise<void>} Sends 200 with `{ accessToken, refreshToken, expiresIn }`.
 */
export async function refreshToken(req, res) {
    const tokens = await authService.refreshTokens(req.body.refreshToken);
    sendSuccess(res, tokens, 'Token refreshed');
}

/**
 * Logs out the authenticated user by revoking their stored refresh token.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request (requires `req.user` from the auth middleware).
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').UnauthorizedError} If the request is not authenticated.
 * @returns {Promise<void>} Sends 200 with a confirmation message.
 */
export async function logout(req, res) {
    await authService.logout(req.user.id);
    sendSuccess(res, null, 'Logged out successfully');
}

/**
 * Requests a password-reset OTP for the given email.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {string} req.body.email
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no account is registered for the email.
 * @returns {Promise<void>} Sends 200 with `{ message, email }` (email masked).
 */
export async function forgotPassword(req, res) {
    const result = await authService.forgotPassword(req.body.email);
    sendSuccess(res, result);
}

/**
 * Verifies a password-reset OTP and issues a short-lived reset token.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {string} req.body.otp
 * @param {string} req.body.userId
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').BadRequestError} If the OTP is missing, expired, or doesn't match.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no account is registered for the email.
 * @returns {Promise<void>} Sends 200 with `{ message, resetToken }`.
 */
export async function verifyOtp(req, res) {
    const result = await authService.verifyOTPLogin(req.body.otp, req.body.userId);
    sendSuccess(res, result);
}

/**
 * Resets a user's password using a verified OTP.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {string} req.body.email
 * @param {string} req.body.otp
 * @param {string} req.body.newPassword
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').BadRequestError} If the OTP is missing, expired, or doesn't match.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no account is registered for the email.
 * @returns {Promise<void>} Sends 200 with `{ message }`.
 */
export async function resetPassword(req, res) {
    const { email, otp, newPassword } = req.body;
    const result = await authService.resetPassword(email, otp, newPassword);
    sendSuccess(res, result);
}

/**
 * Changes the authenticated user's password.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request (requires `req.user` from the auth middleware).
 * @param {object} req.body
 * @param {string} req.body.oldPassword
 * @param {string} req.body.newPassword
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If the user no longer exists.
 * @throws {import('../../utils/ApiError.js').BadRequestError} If `oldPassword` doesn't match.
 * @returns {Promise<void>} Sends 200 with `{ message }`.
 */
export async function changePassword(req, res) {
    const { oldPassword, newPassword } = req.body;
    const result = await authService.changePassword(
        req.user.id,
        oldPassword,
        newPassword
    );
    sendSuccess(res, result);
}

/**
 * Debug endpoint — lists Redis keys matching `user_token:*`.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with an array of matching Redis keys.
 */
export const getRedisKeys = async (req, res) => {
    const keys = await redis.keys('*');
    res.json(keys);
};

export const deleteRedisKeys = async (req, res) => {
    const keys = await redis.keys('*');
    if (keys.length > 0) {
        await redis.del(keys);
    }
    res.json({ message: `Deleted ${keys.length} keys from Redis.` });
};