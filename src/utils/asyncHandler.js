/**
 * Wraps an async Express route handler so rejected promises are forwarded to
 * Express's error-handling middleware via `next`, instead of crashing the process.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').RequestHandler} handler - Async Express route handler.
 * @returns {import('express').RequestHandler} A wrapped handler safe to pass to Express.
 */
export function asyncHandler(handler) {
    return async (req, res, next) => {
        try {
            await handler(req, res, next);
        } catch (error) {
            next(error);
        }
    };
}