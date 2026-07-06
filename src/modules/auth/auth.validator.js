import Joi from 'joi';

const passwordRules = Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .message('Password must be at least 8 characters with uppercase, lowercase and a digit');

export const registerSchema = Joi.object({
    firstName: Joi.string().min(2).max(120).required().label('First name'),
    lastName: Joi.string().min(2).max(120).required().label('Last name'),
    email: Joi.string().email().max(150).lowercase().required(),
    mobileNo: Joi.string().pattern(/^\+?[\d\s\-().]{7,20}$/).optional(),
    password: passwordRules.required(),
    confirmPassword: Joi.any()
        .valid(Joi.ref('password'))
        .required()
        .label('Confirm password')
        .messages({ 'any.only': 'Passwords do not match' }),
    role: Joi.string().required()
});

export const loginSchema = Joi.object({
    email: Joi.string().email().lowercase().required(),
    password: Joi.string().required()
});

export const forgotPasswordSchema = Joi.object({
    email: Joi.string().email().lowercase().required()
});

export const verifyOtpSchema = Joi.object({
    userId: Joi.string().lowercase().required(),
    otp: Joi.string().length(6).pattern(/^\d+$/).required()
});

export const resetPasswordSchema = Joi.object({
    email: Joi.string().email().lowercase().required(),
    otp: Joi.string().length(6).pattern(/^\d+$/).required(),
    newPassword: passwordRules.required().label('New password'),
    confirmPassword: Joi.any()
        .valid(Joi.ref('newPassword'))
        .required()
        .label('Confirm password')
        .messages({ 'any.only': 'Passwords do not match' })
});

export const refreshTokenSchema = Joi.object({
    refreshToken: Joi.string().required()
});

export const changePasswordSchema = Joi.object({
    oldPassword: Joi.string().required().label('Old password'),
    newPassword: passwordRules.required().label('New password'),
    confirmPassword: Joi.any()
        .valid(Joi.ref('newPassword'))
        .required()
        .label('Confirm password')
        .messages({ 'any.only': 'Passwords do not match' })
});
