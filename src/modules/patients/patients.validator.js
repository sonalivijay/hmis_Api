import Joi from "joi";

export const createPatientSchema = Joi.object({
  patientCode: Joi.string()
    .pattern(/^\d{14}$/)
    .required()
    .messages({
      "string.pattern.base":
        "Patient Code (ABHA ID) must be exactly 14 digits.",
    }),
  fullName: Joi.string().min(2).max(120).required(),
  dateOfBirth: Joi.date().iso().max("now").optional(),
  gender: Joi.string().valid("male", "female", "other").optional(),
  // phone: Joi.string().pattern(/^\+?[\d\s\-().]{7,20}$/).optional(),
  phone: Joi.string()
    .pattern(/^(\+91)?[6-9]\d{9}$/)
    .messages({
      "string.pattern.base":
        "Phone number must be a valid Indian mobile number.",
    }),
  email: Joi.string().email().max(150).optional(),
  address: Joi.string().max(500).optional(),
  bloodGroup: Joi.string()
    .valid("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-")
    .optional(),

    guardianName: Joi.string()
    .max(120)
    .optional(),

guardianRelationship: Joi.string()
    .valid(
        'Father',
        'Mother',
        'Brother',
        'Sister',
        'Spouse',
        'Son',
        'Daughter',
        'Guardian',
        'Other'
    )
    .optional(),
});

export const updatePatientSchema = createPatientSchema

  .fork(["fullName"], (s) => s.optional().min(1))
  .fork(["patientCode"], (s) => s.forbidden());

export const patientIdParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

export const listPatientsSchema = Joi.object({
  page: Joi.number().integer().positive().default(1),
  limit: Joi.number().integer().positive().max(100).default(20),
  search: Joi.string().max(100).optional(),
  status: Joi.number().integer().valid(0, 1).optional(),
});
