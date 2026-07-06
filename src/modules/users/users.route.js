/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management
 */
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/role.middleware.js';
import { validate, validateParams, validateQuery } from '../../middlewares/validation.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ROLES } from '../../utils/constants.js';
import * as usersController from './users.controller.js';
import { updateProfileSchema, userIdParamSchema, listUsersSchema } from './users.validator.js';

const router = Router();

router.use(authenticate);

router.get('/me', asyncHandler(usersController.getMe));

router.get(
    '/',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
    validateQuery(listUsersSchema),
    asyncHandler(usersController.getUsers)
);

router.get('/:id', validateParams(userIdParamSchema), asyncHandler(usersController.getUserById));

router.put(
    '/:id',
    validateParams(userIdParamSchema),
    validate(updateProfileSchema),
    asyncHandler(usersController.updateUser)
);

router.delete(
    '/:id',
    authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
    validateParams(userIdParamSchema),
    asyncHandler(usersController.deactivateUser)
);

export default router;
