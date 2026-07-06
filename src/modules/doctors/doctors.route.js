/**
 * @swagger
 * tags:
 *   name: Doctors
 *   description: Doctor management
 */
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/role.middleware.js';
import { validate, validateParams, validateQuery } from '../../middlewares/validation.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';
import * as controller from './doctors.controller.js';
import { createDoctorSchema, updateDoctorSchema, doctorIdParamSchema, listDoctorsSchema } from './doctors.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', validateQuery(listDoctorsSchema), asyncHandler(controller.getDoctors));
router.post(
    '/',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
    validate(createDoctorSchema),
    asyncHandler(controller.createDoctor)
);
router.get('/:id', validateParams(doctorIdParamSchema), asyncHandler(controller.getDoctorById));
router.put(
    '/:id',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
    validateParams(doctorIdParamSchema),
    validate(updateDoctorSchema),
    asyncHandler(controller.updateDoctor)
);
router.delete(
    '/:id',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
    validateParams(doctorIdParamSchema),
    asyncHandler(controller.deactivateDoctor)
);

export default router;
