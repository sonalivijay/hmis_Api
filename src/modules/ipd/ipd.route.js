/**
 * @swagger
 * tags:
 *   name: IPD
 *   description: Inpatient Department admissions
 */
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/role.middleware.js';
import { validate, validateParams } from '../../middlewares/validation.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';
import * as controller from './ipd.controller.js';
import { createIpdSchema, updateIpdSchema, ipdIdParamSchema } from './ipd.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', asyncHandler(controller.getAdmissions));
router.post(
    '/',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.DOCTOR),
    validate(createIpdSchema),
    asyncHandler(controller.createAdmission)
);
router.get('/:id', validateParams(ipdIdParamSchema), asyncHandler(controller.getAdmissionById));
router.put(
    '/:id',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.DOCTOR, ROLES.NURSE),
    validateParams(ipdIdParamSchema),
    validate(updateIpdSchema),
    asyncHandler(controller.updateAdmission)
);
router.post(
    '/:id/discharge',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.DOCTOR),
    validateParams(ipdIdParamSchema),
    asyncHandler(controller.dischargePatient)
);

export default router;
