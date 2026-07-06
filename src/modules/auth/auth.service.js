import * as authRepo from './auth.repository.js';
import redis from '../../config/redis.js';
import { hashPassword, comparePassword, generateOTP, maskEmail, excludeFields } from '../../utils/helper.js';
import { signAccessToken, verifyRefreshToken, buildTokenPair } from '../../utils/jwtToken.js';
import { sendOTPEmail, sendPasswordChangedEmail } from '../../utils/email.js';
import { REDIS_KEYS, REDIS_TTL, ROLESID } from '../../utils/constants.js';
import { BadRequestError, NotFoundError, UnauthorizedError } from '../../utils/ApiError.js';

/**
 * Registers a new user account.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} dto - Validated request body.
 * @throws {import('../../utils/ApiError.js').ConflictError} If the email is already registered.
 * @returns {Promise<object>} The created user, with `password`/`roleId` excluded.
 */
export async function register(dto) {
    // const existing = await authRepo.findUserByEmail(dto.email);
    // if (existing) throw new ConflictError('Email is already registered');

    const roleId = ROLESID[dto.role];
    // if (!roleId) {
    //     const defaultRole = await authRepo.findDefaultRole();
    //     if (!defaultRole) throw new BadRequestError('Default role not configured');
    //     roleId = defaultRole.id;
    // } else {
    //     const role = await authRepo.findRoleById(roleId);
    //     if (!role) throw new BadRequestError('Invalid role');
    // }
    const hashedPassword = await hashPassword(dto.password);
    const user = await authRepo.createUser({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        mobileNo: dto.mobileNo ?? null,
        password: hashedPassword,
        roleId,
        status: 1
    });

    //await sendWelcomeEmail(user.email, user.fullName);

    return excludeFields({ ...user, role: user.role.roleName }, ['password', 'roleId']);
}

/**
 * Authenticates a user and issues an access/refresh token pair.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} dto - Validated request body.
 * @param {string} dto.email
 * @param {string} dto.password
 * @throws {import('../../utils/ApiError.js').UnauthorizedError} If the credentials are invalid or
 *   the account is deactivated.
 * @returns {Promise<object>} `{ accessToken, refreshToken, expiresIn, user }`.
 */
export async function login(dto) {
    const user = await authRepo.findUserByEmail(dto.email);
    if (!user) {
        throw new UnauthorizedError('Invalid email or password');
    }
    if (parseInt(user.status) !== 1) {
        throw new UnauthorizedError('Account is deactivated');
    }

    const valid = await comparePassword(dto.password, user.password);
    if (!valid) {
        throw new UnauthorizedError('Invalid email or password');
    }

    const otp = generateOTP(6);
    await redis.set(REDIS_KEYS.OTP(user.id, otp), otp, 'EX', REDIS_TTL.REFRESH);
    return { otp, email: user.email, message: 'OTP sent to your mobile number' };
    // const tokens = buildTokenPair({ id: user.id, email: user.email, role: user.role.roleName });
    // await redis.set(REDIS_KEYS.REFRESH_TOKEN(user.id), tokens.refreshToken, 'EX', REDIS_TTL.REFRESH);
    // await redis.set(REDIS_KEYS.USER_TOKEN(tokens.accessToken), tokens.accessToken, 'EX', REDIS_TTL.REFRESH);

    // return {
    //     ...tokens,
    //     user: excludeFields({ ...user, role: user.role.roleName }, ['password', 'roleId']),
    // };
}

/**
 * Authenticates a user and issues an access/refresh token pair.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} otp - Validated request body.
 * @param {number} userId - Validated request body.
 * @throws {import('../../utils/ApiError.js').UnauthorizedError} If the credentials are invalid or
 *   the account is deactivated.
 * @returns {Promise<object>} `{ accessToken, refreshToken, expiresIn, user }`.
 */
export async function verifyOTPLogin(otp, userId) {
    const user = await authRepo.findUserById(userId);
    if (!user) {
        throw new UnauthorizedError('Invalid user');
    }
    if (parseInt(user.status) !== 1) {
        throw new UnauthorizedError('Account is deactivated');
    }

    const storedOtp = await redis.get(REDIS_KEYS.OTP(user.id, otp));
    if (!storedOtp) {
        throw new UnauthorizedError('Invalid OTP');
    }

    const tokens = buildTokenPair({ id: user.id, email: user.email, role: user.role.roleName });
    await redis.set(REDIS_KEYS.REFRESH_TOKEN(user.id), tokens.refreshToken, 'EX', REDIS_TTL.REFRESH);
    await redis.set(REDIS_KEYS.USER_TOKEN(tokens.accessToken), tokens.accessToken, 'EX', REDIS_TTL.REFRESH);

    return {
        ...tokens,
        user: excludeFields({ ...user, role: user.role.roleName }, ['password', 'roleId'])
    };
}

/**
 * Exchanges a valid refresh token for a new access/refresh token pair.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} rawRefreshToken
 * @throws {import('../../utils/ApiError.js').UnauthorizedError} If the token is invalid, expired,
 *   revoked, or the account no longer exists/is inactive.
 * @returns {Promise<object>} `{ accessToken, refreshToken, expiresIn }`.
 */
export async function refreshTokens(rawRefreshToken) {
    const decoded = verifyRefreshToken(rawRefreshToken);

    const stored = await redis.get(REDIS_KEYS.REFRESH_TOKEN(decoded.id));
    if (stored !== rawRefreshToken) {
        throw new UnauthorizedError('Refresh token has been revoked');
    }

    const user = await authRepo.findUserById(decoded.id);
    if (!user || user.status !== 1) {
        throw new UnauthorizedError('Account not found');
    }

    const tokens = buildTokenPair({ id: user.id, email: user.email, role: user.role.roleName });
    await redis.set(REDIS_KEYS.REFRESH_TOKEN(user.id), tokens.refreshToken, 'EX', REDIS_TTL.REFRESH);

    return tokens;
}

/**
 * Revokes a user's stored refresh token.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} userId
 * @throws {import('../../utils/ApiError.js').UnauthorizedError} If the request is not authenticated
 *   (enforced by the route middleware).
 * @returns {Promise<void>}
 */
export async function logout(userId) {
    await redis.del(REDIS_KEYS.REFRESH_TOKEN(userId));
}

/**
 * Generates and emails a password-reset OTP.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} email
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no account is registered for the email.
 * @returns {Promise<object>} `{ message, email }` with the email masked.
 */
export async function forgotPassword(email) {
    const user = await authRepo.findUserByEmail(email);
    if (!user) {
        throw new NotFoundError('Email not registered');
    }

    const otp = generateOTP(6);
    await redis.set(REDIS_KEYS.OTP(email), otp, 'EX', REDIS_TTL.OTP);

    await sendOTPEmail(email, otp, `${user.firstName} ${user.lastName}`.trim());

    return { message: 'OTP sent to your email', email: maskEmail(email) };
}

/**
 * Verifies a password-reset OTP and issues a short-lived reset token.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} userId
 * @param {string|number} otp
 * @throws {import('../../utils/ApiError.js').BadRequestError} If the OTP is missing, expired, or doesn't match.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no account is registered for the email.
 * @returns {Promise<object>} `{ message, resetToken }`.
 */
export async function verifyOtp(userId, otp) {
    const stored = await redis.get(REDIS_KEYS.OTP(userId, otp));
    if (!stored || stored !== String(otp)) {
        throw new BadRequestError('Invalid or expired OTP');
    }

    const user = await authRepo.findUserById(userId);
    if (!user) {
        throw new NotFoundError('User not found');
    }

    const resetToken = signAccessToken({ id: user.id, email: user.email, action: 'reset_password' });

    return { message: 'OTP verified', resetToken };
}

/**
 * Resets a user's password using a verified OTP.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} email
 * @param {string|number} otp
 * @param {string} newPassword
 * @throws {import('../../utils/ApiError.js').BadRequestError} If the OTP is missing, expired, or doesn't match.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no account is registered for the email.
 * @returns {Promise<object>} `{ message }`.
 */
export async function resetPassword(email, otp, newPassword) {
    const stored = await redis.get(REDIS_KEYS.OTP(email));
    if (!stored || stored !== String(otp)) {
        throw new BadRequestError('Invalid or expired OTP');
    }

    const user = await authRepo.findUserByEmail(email);
    if (!user) {
        throw new NotFoundError('User not found');
    }

    const hashed = await hashPassword(newPassword);
    await authRepo.updateUserPassword(user.id, hashed);
    await redis.del(REDIS_KEYS.OTP(email));

    await sendPasswordChangedEmail(email, `${user.firstName} ${user.lastName}`.trim());

    return { message: 'Password reset successfully' };
}

/**
 * Changes an authenticated user's password.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} userId
 * @param {string} oldPassword
 * @param {string} newPassword
 * @throws {import('../../utils/ApiError.js').NotFoundError} If the user no longer exists.
 * @throws {import('../../utils/ApiError.js').BadRequestError} If `oldPassword` doesn't match.
 * @returns {Promise<object>} `{ message }`.
 */
export async function changePassword(userId, oldPassword, newPassword) {
    const user = await authRepo.findUserById(userId);
    if (!user) {
        throw new NotFoundError('User not found');
    }

    const valid = await comparePassword(oldPassword, user.password);
    if (!valid) {
        throw new BadRequestError('Old password is incorrect');
    }

    const hashed = await hashPassword(newPassword);
    await authRepo.updateUserPassword(userId, hashed);

    return { message: 'Password changed successfully' };
}
