/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */
import { Router } from 'express';
import { validate } from '../../middlewares/validation.middleware.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as authController from './auth.controller.js';
import {
    registerSchema,
    loginSchema,
    forgotPasswordSchema,
    verifyOtpSchema,
    resetPasswordSchema,
    refreshTokenSchema,
    changePasswordSchema
} from './auth.validator.js';

const router = Router();

router.get('/redis/keys', asyncHandler(authController.getRedisKeys));
router.delete('/redis/delete', asyncHandler(authController.deleteRedisKeys));

// Public routes
router.post('/register', validate(registerSchema), asyncHandler(authController.register));
router.post('/login', validate(loginSchema), asyncHandler(authController.login));
router.post('/verify/otp', validate(verifyOtpSchema), asyncHandler(authController.verifyOtp));
router.post('/refresh', validate(refreshTokenSchema), asyncHandler(authController.refreshToken));

router.post('/forgot-password', validate(forgotPasswordSchema), asyncHandler(authController.forgotPassword));
router.post('/reset-password', validate(resetPasswordSchema), asyncHandler(authController.resetPassword));


// Protected routes
router.use(authenticate);
router.post('/logout', asyncHandler(authController.logout));
router.post('/change-password', validate(changePasswordSchema), asyncHandler(authController.changePassword));

export default router;
