/**
 * @swagger
 * tags:
 *   name: Reports
 *   description: Analytics and reporting
 */
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/role.middleware.js';
import { validateQuery } from '../../middlewares/validation.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';
import * as controller from './reports.controller.js';
import { dateRangeSchema } from './reports.validator.js';

const router = Router();
router.use(authenticate);
router.use(authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN));

router.get('/dashboard', asyncHandler(controller.getDashboardStats));
router.get('/revenue', validateQuery(dateRangeSchema), asyncHandler(controller.getRevenueReport));
router.get('/appointments', validateQuery(dateRangeSchema), asyncHandler(controller.getAppointmentReport));

export default router;
