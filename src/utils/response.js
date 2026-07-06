/**
 * Sends a standardized success JSON response.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Response} res - Express response.
 * @param {*} [data] - Payload to return to the client.
 * @param {string} [message] - Human-readable status message.
 * @param {number} [statusCode] - HTTP status code to send.
 * @returns {import('express').Response} The Express response, for chaining.
 */
export function sendSuccess(res, data = null, message = 'Success', statusCode = 200) {
    return res.status(statusCode).json({
        success: true,
        status: statusCode,
        message,
        data,
        timestamp: new Date().toISOString()
    });
}

/**
 * Sends a standardized 201 Created JSON response.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Response} res - Express response.
 * @param {*} [data] - Payload to return to the client.
 * @param {string} [message] - Human-readable status message.
 * @returns {import('express').Response} The Express response, for chaining.
 */
export function sendCreated(res, data = null, message = 'Created successfully') {
    return sendSuccess(res, data, message, 201);
}

/**
 * Sends a 204 No Content response.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Response} res - Express response.
 * @returns {import('express').Response} The Express response, for chaining.
 */
export function sendNoContent(res) {
    return res.status(204).send();
}

/**
 * Sends a standardized paginated JSON response.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Response} res - Express response.
 * @param {Array} data - Page of items to return to the client.
 * @param {number} total - Total number of items across all pages.
 * @param {number|string} page - Current page number.
 * @param {number|string} limit - Page size.
 * @param {string} [message] - Human-readable status message.
 * @returns {import('express').Response} The Express response, for chaining.
 */
export function sendPaginated(res, data, total, page, limit, message = 'Success') {
    return res.status(200).json({
        success: true,
        status: 200,
        message,
        data,
        pagination: {
            total,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil(total / limit)
        },
        timestamp: new Date().toISOString()
    });
}
