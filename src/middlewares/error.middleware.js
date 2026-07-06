import logger from '../config/logger.js';
import ApiError from '../utils/ApiError.js';

/**
 * Builds a 404 ApiError for unmatched routes and forwards it to the error handler.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Express next function.
 * @returns {void}
 */
export function notFoundHandler(req, res, next) {
    next(new ApiError(404, `Route ${req.method} ${req.originalUrl} not found`));
}

/**
 * Centralized Express error handler — logs the error and sends a JSON error response.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {Error|import('../utils/ApiError.js').default} err - The error to handle.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} _next - Express next function (unused, required so
 * Express recognizes this as an error-handling middleware).
 * @returns {import('express').Response} The JSON error response.
 */
export function errorHandler(err, req, res, _next) {
    const isDev = process.env.NODE_ENV !== 'production';
    const statusCode = err.statusCode || 500;
    const isOperational = err.isOperational ?? false;

    logger.error(err.message, {
        statusCode,
        method: req.method,
        path: req.originalUrl,
        ip: req.ip,
        ...(isDev && { stack: err.stack })
    });

    const body = {
        success: false,
        status: statusCode,
        message: isOperational || isDev ? err.message : 'Internal Server Error',
        timestamp: new Date().toISOString()
    };

    if (isDev && err.stack) {
        body.stack = err.stack.split('\n');
    }

    return res.status(statusCode).json(body);
}
