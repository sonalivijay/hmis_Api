import Joi from 'joi';

export const createIpdSchema = Joi.object({
    patientId: Joi.number().integer().positive().required(),
    doctorId: Joi.number().integer().positive().required(),
    bedNumber: Joi.string().max(20).optional(),
    ward: Joi.string().max(50).optional(),
    diagnosis: Joi.string().max(2000).optional()
});

export const updateIpdSchema = Joi.object({
    bedNumber: Joi.string().max(20).optional(),
    ward: Joi.string().max(50).optional(),
    diagnosis: Joi.string().max(2000).optional(),
    status: Joi.string().valid('ADMITTED', 'DISCHARGED', 'TRANSFERRED').optional(),
    dischargeDate: Joi.date().iso().optional()
});

export const ipdIdParamSchema = Joi.object({ id: Joi.number().integer().positive().required() });
