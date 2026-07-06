import Joi from 'joi';

export const createAppointmentSchema = Joi.object({
    patientId: Joi.number().integer().positive().required(),
    doctorId: Joi.number().integer().positive().required(),
    appointmentDate: Joi.date().iso().min('now').required(),
    appointmentTime: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).required().messages({
        'string.pattern.base': 'Time must be in HH:MM format'
    }),
    type: Joi.string().valid('OPD', 'IPD', 'EMERGENCY').default('OPD'),
    notes: Joi.string().max(1000).optional()
});

export const updateAppointmentSchema = Joi.object({
    appointmentDate: Joi.date().iso().optional(),
    appointmentTime: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
    status: Joi.string().valid('SCHEDULED', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW').optional(),
    notes: Joi.string().max(1000).optional()
});

export const appointmentIdParamSchema = Joi.object({
    id: Joi.number().integer().positive().required()
});

export const listAppointmentsSchema = Joi.object({
    page: Joi.number().integer().positive().default(1),
    limit: Joi.number().integer().positive().max(100).default(20),
    patientId: Joi.number().integer().positive().optional(),
    doctorId: Joi.number().integer().positive().optional(),
    date: Joi.date().iso().optional(),
    status: Joi.string().valid('SCHEDULED', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW').optional()
});
