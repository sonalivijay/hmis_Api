import Joi from 'joi';

export const createDoctorSchema = Joi.object({
    userId: Joi.number().integer().positive().required(),
    specialization: Joi.string().max(100).optional(),
    qualification: Joi.string().max(200).optional(),
    experienceYears: Joi.number().integer().min(0).optional(),
    consultationFee: Joi.number().precision(2).positive().optional()
});

export const updateDoctorSchema = createDoctorSchema.fork(['userId'], (s) => s.optional());

export const doctorIdParamSchema = Joi.object({
    id: Joi.number().integer().positive().required()
});

export const listDoctorsSchema = Joi.object({
    page: Joi.number().integer().positive().default(1),
    limit: Joi.number().integer().positive().max(100).default(20),
    search: Joi.string().max(100).optional(),
    specialization: Joi.string().optional()
});
