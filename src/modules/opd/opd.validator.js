import Joi from 'joi';

export const createOpdVisitSchema = Joi.object({
    patientId: Joi.number().integer().positive().required(),
    doctorId: Joi.number().integer().positive().required(),
    chiefComplaint: Joi.string().max(2000).optional(),
    diagnosis: Joi.string().max(2000).optional(),
    prescription: Joi.string().max(5000).optional(),
    followUpDate: Joi.date().iso().optional()
});

export const updateOpdVisitSchema = Joi.object({
    chiefComplaint: Joi.string().max(2000).optional(),
    diagnosis: Joi.string().max(2000).optional(),
    prescription: Joi.string().max(5000).optional(),
    followUpDate: Joi.date().iso().optional().allow(null),
    status: Joi.string().valid('OPEN', 'CLOSED').optional()
});

export const opdIdParamSchema = Joi.object({ id: Joi.number().integer().positive().required() });
