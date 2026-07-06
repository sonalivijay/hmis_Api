/**
 * @swagger
 * tags:
 *   name: Billing
 *   description: Patient billing and payments
 */
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/role.middleware.js';
import { validate, validateParams, validateQuery } from '../../middlewares/validation.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';
import * as controller from './billing.controller.js';
import { createBillSchema, paymentSchema, billIdParamSchema, listBillsSchema } from './billing.validator.js';

const router = Router();
router.use(authenticate);

router.get(
    '/',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RECEPTIONIST),
    validateQuery(listBillsSchema),
    asyncHandler(controller.getBills)
);
router.post(
    '/',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RECEPTIONIST),
    validate(createBillSchema),
    asyncHandler(controller.createBill)
);
router.get('/:id', validateParams(billIdParamSchema), asyncHandler(controller.getBillById));
router.post(
    '/:id/payment',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RECEPTIONIST),
    validateParams(billIdParamSchema),
    validate(paymentSchema),
    asyncHandler(controller.recordPayment)
);

export default router;
