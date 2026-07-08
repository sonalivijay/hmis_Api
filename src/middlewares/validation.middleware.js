import ApiError from '../utils/ApiError.js';

/**
 * Creates a middleware that validates the given request property against a Joi schema,
 * replacing it with the sanitized value on success or forwarding a 422 ApiError on failure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('joi').Schema} schema - Joi schema to validate against.
 * @param {string} [source] - Request property to validate (`'body'`, `'params'`, or `'query'`).
 * @returns {import('express').RequestHandler} Middleware performing the validation.
 */
export function validate(schema, source = 'body') {
    return (req, res, next) => {
        const { error, value } = schema.validate(req[source], {
            abortEarly: false,
            stripUnknown: true,
            convert: true
        });
        if (error) {
            const message = error.details.map((d) => d.message).join('; ');
            return next(new ApiError(422, message));
        }
        // req[source] = value;

        Object.assign(req[source], value);

        next();
    };
}

/**
 * Creates a middleware that validates `req.params` against a Joi schema.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('joi').Schema} schema - Joi schema to validate against.
 * @returns {import('express').RequestHandler} Middleware performing the validation.
 */
export function validateParams(schema) {
    return validate(schema, 'params');
}

/**
 * Creates a middleware that validates `req.query` against a Joi schema.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('joi').Schema} schema - Joi schema to validate against.
 * @returns {import('express').RequestHandler} Middleware performing the validation.
 */
export function validateQuery(schema) {
    return validate(schema, 'query');
}
