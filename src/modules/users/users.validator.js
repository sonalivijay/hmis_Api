import Joi from 'joi';

export const updateProfileSchema = Joi.object({
    firstName: Joi.string().min(2).max(120).optional(),
    lastName: Joi.string().min(2).max(120).optional(),
    mobileNo: Joi.string().pattern(/^\+?[\d\s\-().]{7,20}$/).optional().allow(null, '')
});

export const userIdParamSchema = Joi.object({
    id: Joi.number().integer().positive().required()
});

export const listUsersSchema = Joi.object({
    page: Joi.number().integer().positive().default(1),
    limit: Joi.number().integer().positive().max(100).default(20),
    status: Joi.number().integer().valid(0, 1).optional(),
    role: Joi.string().optional(),
    search: Joi.string().max(100).optional()
});
