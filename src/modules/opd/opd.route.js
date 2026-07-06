/**
 * @swagger
 * tags:
 *   name: OPD
 *   description: Outpatient Department visits
 */
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/role.middleware.js';
import { validate, validateParams } from '../../middlewares/validation.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';
import * as controller from './opd.controller.js';
import { createOpdVisitSchema, updateOpdVisitSchema, opdIdParamSchema } from './opd.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', asyncHandler(controller.getVisits));
router.post(
    '/',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.DOCTOR, ROLES.NURSE),
    validate(createOpdVisitSchema),
    asyncHandler(controller.createVisit)
);
router.get('/:id', validateParams(opdIdParamSchema), asyncHandler(controller.getVisitById));
router.put(
    '/:id',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.DOCTOR, ROLES.NURSE),
    validateParams(opdIdParamSchema),
    validate(updateOpdVisitSchema),
    asyncHandler(controller.updateVisit)
);

export default router;
