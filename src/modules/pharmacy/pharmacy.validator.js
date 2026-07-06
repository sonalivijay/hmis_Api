import Joi from 'joi';

export const createMedicineSchema = Joi.object({
    name: Joi.string().max(100).required(),
    genericName: Joi.string().max(100).optional(),
    category: Joi.string().max(50).optional(),
    unit: Joi.string().max(20).optional(),
    stock: Joi.number().integer().min(0).default(0),
    reorderLevel: Joi.number().integer().min(0).default(10),
    unitPrice: Joi.number().precision(2).positive().required()
});

export const updateMedicineSchema = createMedicineSchema.fork(['name', 'unitPrice'], (s) => s.optional());

export const dispenseSchema = Joi.object({
    quantity: Joi.number().integer().positive().required(),
    dispensedTo: Joi.string().max(100).optional()
});

export const medicineIdParamSchema = Joi.object({ id: Joi.number().integer().positive().required() });
