import { verifyAccessToken } from '../utils/jwtToken.js';
import ApiError from '../utils/ApiError.js';

/**
 * Verifies the Bearer access token on the request and attaches the decoded payload to `req.user`.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Express next function.
 * @returns {void}
 */
export function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        return next(new ApiError(401, 'Authentication required sd'));
    }

    const token = authHeader.split(' ')[1];
    try {
        req.user = verifyAccessToken(token);
        next();
    } catch (err) {
        next(err);
    }
}

/**
 * Attaches the decoded token payload to `req.user` when a valid Bearer token is present,
 * but allows the request to proceed unauthenticated otherwise.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Express next function.
 * @returns {void}
 */
export function optionalAuthenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        return next();
    }
    const token = authHeader.split(' ')[1];
    try {
        req.user = verifyAccessToken(token);
    } catch {
        // allow unauthenticated access
    }
    next();
}
