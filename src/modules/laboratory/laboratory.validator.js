import Joi from 'joi';

export const createLabTestSchema = Joi.object({
    testName: Joi.string().max(100).required(),
    category: Joi.string().max(50).optional(),
    price: Joi.number().precision(2).positive().required(),
    turnaround: Joi.number().integer().positive().optional()
});

export const createLabOrderSchema = Joi.object({
    patientId: Joi.number().integer().positive().required(),
    testId: Joi.number().integer().positive().required()
});

export const updateResultSchema = Joi.object({
    result: Joi.string().required()
});

export const labIdParamSchema = Joi.object({ id: Joi.number().integer().positive().required() });
