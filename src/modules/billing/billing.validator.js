import Joi from 'joi';

const billItemSchema = Joi.object({
    description: Joi.string().max(200).required(),
    quantity: Joi.number().integer().positive().required(),
    unitPrice: Joi.number().precision(2).positive().required()
});

export const createBillSchema = Joi.object({
    patientId: Joi.number().integer().positive().required(),
    items: Joi.array().items(billItemSchema).min(1).required(),
    paidAmount: Joi.number().precision(2).min(0).default(0)
});

export const paymentSchema = Joi.object({
    amount: Joi.number().precision(2).positive().required()
});

export const billIdParamSchema = Joi.object({ id: Joi.number().integer().positive().required() });

export const listBillsSchema = Joi.object({
    page: Joi.number().integer().positive().default(1),
    limit: Joi.number().integer().positive().max(100).default(20),
    patientId: Joi.number().integer().positive().optional(),
    status: Joi.string().valid('PENDING', 'PARTIAL', 'PAID', 'CANCELLED').optional()
});
