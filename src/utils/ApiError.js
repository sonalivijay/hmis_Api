/**
 * Base class for operational HTTP errors thrown throughout the API.
 * Carries the HTTP status code to send and whether the error is an
 * expected/operational failure (vs. an unexpected programming error).
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @augments Error
 */
export default class ApiError extends Error {
    /**
     * Creates an ApiError.
     *
     * @author Harshan Kadam
     * @createdBy Harshan Kadam
     * @updatedBy Harshan Kadam
     * @param {number} statusCode - HTTP status code to send in the response.
     * @param {string} message - Human-readable error message.
     * @param {boolean} [isOperational] - Whether this is an expected/operational error.
     */
    constructor(statusCode, message, isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        Error.captureStackTrace(this, this.constructor);
    }
}

/**
 * 400 Bad Request error — thrown when the client sends invalid or malformed input.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @augments ApiError
 */
export class BadRequestError extends ApiError {
    /**
     * Creates a BadRequestError.
     *
     * @author Harshan Kadam
     * @createdBy Harshan Kadam
     * @updatedBy Harshan Kadam
     * @param {string} [message] - Human-readable error message.
     */
    constructor(message = 'Bad request') {
        super(400, message);
    }
}

/**
 * 401 Unauthorized error — thrown when authentication is missing, invalid, or expired.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @augments ApiError
 */
export class UnauthorizedError extends ApiError {
    /**
     * Creates an UnauthorizedError.
     *
     * @author Harshan Kadam
     * @createdBy Harshan Kadam
     * @updatedBy Harshan Kadam
     * @param {string} [message] - Human-readable error message.
     */
    constructor(message = 'Unauthorized') {
        super(401, message);
    }
}

/**
 * 403 Forbidden error — thrown when an authenticated user lacks permission for the action.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @augments ApiError
 */
export class ForbiddenError extends ApiError {
    /**
     * Creates a ForbiddenError.
     *
     * @author Harshan Kadam
     * @createdBy Harshan Kadam
     * @updatedBy Harshan Kadam
     * @param {string} [message] - Human-readable error message.
     */
    constructor(message = 'Access forbidden') {
        super(403, message);
    }
}

/**
 * 404 Not Found error — thrown when the requested resource doesn't exist.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @augments ApiError
 */
export class NotFoundError extends ApiError {
    /**
     * Creates a NotFoundError.
     *
     * @author Harshan Kadam
     * @createdBy Harshan Kadam
     * @updatedBy Harshan Kadam
     * @param {string} [message] - Human-readable error message.
     */
    constructor(message = 'Resource not found') {
        super(404, message);
    }
}

/**
 * 409 Conflict error — thrown when the request conflicts with existing state (e.g. a duplicate record).
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @augments ApiError
 */
export class ConflictError extends ApiError {
    /**
     * Creates a ConflictError.
     *
     * @author Harshan Kadam
     * @createdBy Harshan Kadam
     * @updatedBy Harshan Kadam
     * @param {string} [message] - Human-readable error message.
     */
    constructor(message = 'Resource already exists') {
        super(409, message);
    }
}

/**
 * 422 Unprocessable Entity error — thrown when input fails semantic/business validation.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @augments ApiError
 */
export class ValidationError extends ApiError {
    /**
     * Creates a ValidationError.
     *
     * @author Harshan Kadam
     * @createdBy Harshan Kadam
     * @updatedBy Harshan Kadam
     * @param {string} [message] - Human-readable error message.
     */
    constructor(message = 'Validation failed') {
        super(422, message);
    }
}

/**
 * 500 Internal Server Error — thrown for unexpected, non-operational failures.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @augments ApiError
 */
export class InternalError extends ApiError {
    /**
     * Creates an InternalError.
     *
     * @author Harshan Kadam
     * @createdBy Harshan Kadam
     * @updatedBy Harshan Kadam
     * @param {string} [message] - Human-readable error message.
     */
    constructor(message = 'Internal server error') {
        super(500, message, false);
    }
}
