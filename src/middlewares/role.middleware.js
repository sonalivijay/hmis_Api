import ApiError from '../utils/ApiError.js';

/**
 * Creates a middleware that allows the request through only if the authenticated user's role
 * is one of the allowed roles.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {...string} allowedRoles - Roles permitted to access the route.
 * @returns {import('express').RequestHandler} Middleware enforcing the role check.
 */
export function authorize(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return next(new ApiError(401, 'Authentication required'));
        }
        if (!allowedRoles.includes(req.user.role)) {
            return next(new ApiError(403, 'Insufficient permissions'));
        }
        next();
    };
}

/**
 * Creates a middleware that allows the request through if the authenticated user owns the
 * targeted resource (matched via `req.params[paramKey]` or `req.body[paramKey]`) or holds one
 * of the given admin roles.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} [paramKey] - Name of the request param/body field holding the owner's user id.
 * @param {...string} adminRoles - Roles allowed to bypass the ownership check.
 * @returns {import('express').RequestHandler} Middleware enforcing the ownership/role check.
 */
export function authorizeOwnerOrRoles(paramKey = 'userId', ...adminRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return next(new ApiError(401, 'Authentication required'));
        }
        const isAdmin = adminRoles.includes(req.user.role);
        const isOwner = String(req.user.id) === String(req.params[paramKey] ?? req.body[paramKey]);
        if (!isAdmin && !isOwner) {
            return next(new ApiError(403, 'Access denied'));
        }
        next();
    };
}
