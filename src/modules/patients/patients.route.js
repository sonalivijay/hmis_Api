/**
 * @swagger
 * tags:
 *   name: Patients
 *   description: Patient management
 */
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/role.middleware.js';
import { validate, validateParams, validateQuery } from '../../middlewares/validation.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';
import * as controller from './patients.controller.js';
import {
    createPatientSchema,
    updatePatientSchema,
    patientIdParamSchema,
    listPatientsSchema
} from './patients.validator.js';

const router = Router();
// router.use(authenticate);

router.get('/', validateQuery(listPatientsSchema), asyncHandler(controller.getPatients));
router.post(
    '/',
    // authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RECEPTIONIST),
    validate(createPatientSchema),
    asyncHandler(controller.createPatient)
);
router.get('/:id', validateParams(patientIdParamSchema), asyncHandler(controller.getPatientById));
router.put(
    '/:id',
    // authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RECEPTIONIST),
    validateParams(patientIdParamSchema),
    validate(updatePatientSchema),
    asyncHandler(controller.updatePatient)
);
router.delete(
    '/:id',
    // authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
    validateParams(patientIdParamSchema),
    asyncHandler(controller.deactivatePatient)
);

export default router;
