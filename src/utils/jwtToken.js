import jwt from 'jsonwebtoken';
import { TOKEN_EXPIRY } from './constants.js';
import { UnauthorizedError } from './ApiError.js';

/**
 * Signs a short-lived JWT access token.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} payload - Claims to embed in the token (e.g. `{ id, email, role }`).
 * @returns {string} The signed access token.
 */
export function signAccessToken(payload) {
    return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, { expiresIn: TOKEN_EXPIRY.ACCESS });
}

/**
 * Signs a long-lived JWT refresh token.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} payload - Claims to embed in the token (e.g. `{ id, email, role }`).
 * @returns {string} The signed refresh token.
 */
export function signRefreshToken(payload) {
    return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, { expiresIn: TOKEN_EXPIRY.REFRESH });
}

/**
 * Verifies and decodes a JWT access token.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} token - Access token to verify.
 * @throws {UnauthorizedError} If the token is expired or invalid.
 * @returns {object} The decoded token payload.
 */
export function verifyAccessToken(token) {
    try {
        return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            throw new UnauthorizedError('Access token expired');
        }
        throw new UnauthorizedError('Invalid access token');
    }
}

/**
 * Verifies and decodes a JWT refresh token.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} token - Refresh token to verify.
 * @throws {UnauthorizedError} If the token is expired or invalid.
 * @returns {object} The decoded token payload.
 */
export function verifyRefreshToken(token) {
    try {
        return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            throw new UnauthorizedError('Refresh token expired');
        }
        throw new UnauthorizedError('Invalid refresh token');
    }
}

/**
 * Builds a matching access/refresh token pair for a user.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} user - User to embed in the token payload.
 * @param {number|string} user.id - User id.
 * @param {string} user.email - User email.
 * @param {string} user.role - User role name.
 * @returns {{accessToken: string, refreshToken: string, expiresIn: string}} The token pair.
 */
export function buildTokenPair(user) {
    const payload = { id: user.id, email: user.email, role: user.role };
    return {
        accessToken: signAccessToken(payload),
        refreshToken: signRefreshToken(payload),
        expiresIn: TOKEN_EXPIRY.ACCESS
    };
}
