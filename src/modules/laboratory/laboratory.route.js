/**
 * @swagger
 * tags:
 *   name: Laboratory
 *   description: Lab tests and orders
 */
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/role.middleware.js';
import { validate, validateParams } from '../../middlewares/validation.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';
import * as controller from './laboratory.controller.js';
import {
    createLabTestSchema,
    createLabOrderSchema,
    updateResultSchema,
    labIdParamSchema
} from './laboratory.validator.js';

const router = Router();
router.use(authenticate);

router.get('/tests', asyncHandler(controller.getTests));
router.post(
    '/tests',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
    validate(createLabTestSchema),
    asyncHandler(controller.createTest)
);
router.put(
    '/tests/:id',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
    validateParams(labIdParamSchema),
    validate(createLabTestSchema.fork(['testName', 'price'], (s) => s.optional())),
    asyncHandler(controller.updateTest)
);

router.get('/orders', asyncHandler(controller.getOrders));
router.post(
    '/orders',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.DOCTOR, ROLES.LAB_TECHNICIAN),
    validate(createLabOrderSchema),
    asyncHandler(controller.createOrder)
);
router.put(
    '/orders/:id/result',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.LAB_TECHNICIAN),
    validateParams(labIdParamSchema),
    validate(updateResultSchema),
    asyncHandler(controller.updateOrderResult)
);

export default router;
