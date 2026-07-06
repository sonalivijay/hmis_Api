export const ROLES = Object.freeze({
    SUPER_ADMIN: 'superadmin',
    ADMIN: 'admin',
    DOCTOR: 'doctor',
    NURSE: 'nurse',
    PHARMACIST: 'pharmacist',
    LAB_TECHNICIAN: 'lab_technician',
    RECEPTIONIST: 'receptionist',
    PATIENT: 'patient'
});

export const ROLESID = Object.freeze({
    SUPER_ADMIN: 1,
    ADMIN: 2,
    DOCTOR: 3,
    NURSE: 4,
    PHARMACIST: 5,
    LAB_TECHNICIAN: 6,
    RECEPTIONIST: 7,
    PATIENT: 8
});

export const STATUS = Object.freeze({
    ACTIVE: 1,
    INACTIVE: 0
});

export const APPOINTMENT_STATUS = Object.freeze({
    SCHEDULED: 'SCHEDULED',
    CONFIRMED: 'CONFIRMED',
    CANCELLED: 'CANCELLED',
    COMPLETED: 'COMPLETED',
    NO_SHOW: 'NO_SHOW'
});

export const APPOINTMENT_TYPE = Object.freeze({
    OPD: 'OPD',
    IPD: 'IPD',
    EMERGENCY: 'EMERGENCY'
});

export const BILL_STATUS = Object.freeze({
    PENDING: 'PENDING',
    PARTIAL: 'PARTIAL',
    PAID: 'PAID',
    CANCELLED: 'CANCELLED'
});

export const IPD_STATUS = Object.freeze({
    ADMITTED: 'ADMITTED',
    DISCHARGED: 'DISCHARGED',
    TRANSFERRED: 'TRANSFERRED'
});

export const LAB_STATUS = Object.freeze({
    PENDING: 'PENDING',
    IN_PROGRESS: 'IN_PROGRESS',
    COMPLETED: 'COMPLETED',
    CANCELLED: 'CANCELLED'
});

export const OPD_STATUS = Object.freeze({
    OPEN: 'OPEN',
    CLOSED: 'CLOSED'
});

export const TOKEN_EXPIRY = Object.freeze({
    ACCESS: '15m',
    REFRESH: '7d'
});

export const REDIS_KEYS = Object.freeze({
    OTP: (userId, otp) => `otp:${userId}:${otp}`,
    REFRESH_TOKEN: (userId) => `refresh_token:${userId}`,
    BLACKLIST_TOKEN: (jti) => `blacklist:${jti}`,
    USER_TOKEN: (userId) => `${userId}`
});

export const REDIS_TTL = Object.freeze({
    OTP: 10 * 60, // 10 minutes
    REFRESH: 7 * 24 * 60 * 60 // 7 days
});

export const PAGINATION = Object.freeze({
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100
});
