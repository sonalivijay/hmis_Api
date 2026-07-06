/**
 * @swagger
 * tags:
 *   name: Appointments
 *   description: Appointment scheduling
 */
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/role.middleware.js';
import { validate, validateParams, validateQuery } from '../../middlewares/validation.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';
import * as controller from './appointments.controller.js';
import {
    createAppointmentSchema,
    updateAppointmentSchema,
    appointmentIdParamSchema,
    listAppointmentsSchema
} from './appointments.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', validateQuery(listAppointmentsSchema), asyncHandler(controller.getAppointments));
router.post(
    '/',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.DOCTOR),
    validate(createAppointmentSchema),
    asyncHandler(controller.createAppointment)
);
router.get('/:id', validateParams(appointmentIdParamSchema), asyncHandler(controller.getAppointmentById));
router.put(
    '/:id',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.DOCTOR),
    validateParams(appointmentIdParamSchema),
    validate(updateAppointmentSchema),
    asyncHandler(controller.updateAppointment)
);

export default router;
