/**
 * @swagger
 * tags:
 *   name: Pharmacy
 *   description: Medicine inventory and dispensation
 */
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/role.middleware.js';
import { validate, validateParams } from '../../middlewares/validation.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';
import * as controller from './pharmacy.controller.js';
import {
    createMedicineSchema,
    updateMedicineSchema,
    dispenseSchema,
    medicineIdParamSchema
} from './pharmacy.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', asyncHandler(controller.getMedicines));
router.post(
    '/',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PHARMACIST),
    validate(createMedicineSchema),
    asyncHandler(controller.createMedicine)
);
router.get('/:id', validateParams(medicineIdParamSchema), asyncHandler(controller.getMedicineById));
router.put(
    '/:id',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PHARMACIST),
    validateParams(medicineIdParamSchema),
    validate(updateMedicineSchema),
    asyncHandler(controller.updateMedicine)
);
router.post(
    '/:id/dispense',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PHARMACIST, ROLES.DOCTOR),
    validateParams(medicineIdParamSchema),
    validate(dispenseSchema),
    asyncHandler(controller.dispenseMedicine)
);

export default router;
