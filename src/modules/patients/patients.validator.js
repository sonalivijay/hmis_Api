import Joi from 'joi';

export const createPatientSchema = Joi.object({
    fullName: Joi.string().min(2).max(120).required(),
    dateOfBirth: Joi.date().iso().max('now').optional(),
    gender: Joi.string().valid('male', 'female', 'other').optional(),
    phone: Joi.string().pattern(/^\+?[\d\s\-().]{7,20}$/).optional(),
    email: Joi.string().email().max(150).optional(),
    address: Joi.string().max(500).optional(),
    bloodGroup: Joi.string().valid('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-').optional()
});

export const updatePatientSchema = createPatientSchema.fork(
    ['fullName'],
    (s) => s.optional()
);

export const patientIdParamSchema = Joi.object({
    id: Joi.number().integer().positive().required()
});

export const listPatientsSchema = Joi.object({
    page: Joi.number().integer().positive().default(1),
    limit: Joi.number().integer().positive().max(100).default(20),
    search: Joi.string().max(100).optional(),
    status: Joi.number().integer().valid(0, 1).optional()
});
