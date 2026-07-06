import nodemailer from 'nodemailer';
import logger from '../config/logger.js';

const APP_NAME = process.env.APP_NAME || 'HMIS';

function createTransporter() {
    return nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '587'),
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD
        }
    });
}

async function send(to, subject, html) {
    try {
        const transporter = createTransporter();
        await transporter.sendMail({
            from: `"${APP_NAME}" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
            to,
            subject,
            html
        });
        return true;
    } catch (err) {
        logger.error('Email send failed', { to, subject, message: err.message });
        return false;
    }
}

/**
 * Sends a password-reset OTP email to the given address.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} email - Recipient email address.
 * @param {string} otp - One-time password to include in the email body.
 * @param {string} [userName] - Recipient's display name.
 * @returns {Promise<boolean>} `true` if the email was sent, `false` if sending failed.
 */
export async function sendOTPEmail(email, otp, userName = 'User') {
    return send(
        email,
        'Password Reset OTP',
        `<h2>Password Reset Request</h2>
         <p>Hi ${userName},</p>
         <p>Your One-Time Password (OTP) for password reset is:</p>
         <h1 style="color:#007bff;letter-spacing:4px;">${otp}</h1>
         <p>Valid for <strong>10 minutes</strong>. Do not share this OTP with anyone.</p>
         <p>If you did not request this, ignore this email.</p>`
    );
}

/**
 * Sends a welcome email to a newly registered user.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} email - Recipient email address.
 * @param {string} [userName] - Recipient's display name.
 * @returns {Promise<boolean>} `true` if the email was sent, `false` if sending failed.
 */
export async function sendWelcomeEmail(email, userName = 'User') {
    return send(
        email,
        `Welcome to ${APP_NAME}`,
        `<h2>Welcome, ${userName}!</h2>
         <p>Your account has been created successfully.</p>
         <p>You can now sign in using your email and password.</p>`
    );
}

/**
 * Sends a confirmation email after a user's password has been changed.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} email - Recipient email address.
 * @param {string} [userName] - Recipient's display name.
 * @returns {Promise<boolean>} `true` if the email was sent, `false` if sending failed.
 */
export async function sendPasswordChangedEmail(email, userName = 'User') {
    return send(
        email,
        'Password Changed Successfully',
        `<h2>Password Changed</h2>
         <p>Hi ${userName},</p>
         <p>Your password has been changed successfully.</p>
         <p>If you did not make this change, contact us immediately.</p>`
    );
}
