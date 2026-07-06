import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { PAGINATION } from './constants.js';

const SALT_ROUNDS = 12;

/**
 * Hashes a plaintext password using bcrypt.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} password - Plaintext password to hash.
 * @returns {Promise<string>} The bcrypt hash.
 */
export async function hashPassword(password) {
    return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compares a plaintext password against a bcrypt hash.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} plain - Plaintext password to check.
 * @param {string} hashed - Bcrypt hash to compare against.
 * @returns {Promise<boolean>} `true` if the password matches the hash.
 */
export async function comparePassword(plain, hashed) {
    return bcrypt.compare(plain, hashed);
}

/**
 * Generates a numeric one-time password of the given length.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} [length] - Number of digits in the OTP.
 * @returns {string} The generated OTP.
 */
export function generateOTP(length = 6) {
    return crypto.randomInt(10 ** (length - 1), 10 ** length).toString();
}

/**
 * Generates a cryptographically secure random token.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} [bytes] - Number of random bytes to generate.
 * @returns {string} The token, hex-encoded.
 */
export function generateSecureToken(bytes = 32) {
    return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Normalizes pagination query params into safe page/limit/skip values.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} query - Request query params (e.g. `req.query`).
 * @param {string|number} [query.page] - Requested page number.
 * @param {string|number} [query.limit] - Requested page size.
 * @returns {{page: number, limit: number, skip: number}} Sanitized pagination values.
 */
export function sanitizePagination(query) {
    const page = Math.max(1, parseInt(query.page) || PAGINATION.DEFAULT_PAGE);
    const limit = Math.min(
        PAGINATION.MAX_LIMIT,
        Math.max(1, parseInt(query.limit) || PAGINATION.DEFAULT_LIMIT)
    );
    return { page, limit, skip: (page - 1) * limit };
}

/**
 * Masks the local part of an email address for display purposes.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} email - Email address to mask.
 * @returns {string} The masked email, e.g. `j***e@example.com`.
 */
export function maskEmail(email) {
    const [user, domain] = email.split('@');
    const masked = user.length > 2
        ? user[0] + '*'.repeat(user.length - 2) + user.at(-1)
        : user[0] + '*';
    return `${masked}@${domain}`;
}

/**
 * Checks whether a string is a syntactically valid email address.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} email - Value to validate.
 * @returns {boolean} `true` if the value looks like a valid email address.
 */
export function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Checks whether a string is a syntactically valid phone number.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} phone - Value to validate.
 * @returns {boolean} `true` if the value looks like a valid phone number.
 */
export function validatePhone(phone) {
    return /^\+?[\d\s\-().]{7,20}$/.test(phone);
}

/**
 * Returns a shallow copy of an object with the given keys removed.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} obj - Source object.
 * @param {string[]} keys - Keys to exclude from the result.
 * @returns {object} A new object without the excluded keys.
 */
export function excludeFields(obj, keys) {
    return Object.fromEntries(
        Object.entries(obj).filter(([k]) => !keys.includes(k))
    );
}
