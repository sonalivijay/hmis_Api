import * as service from './reports.service.js';
import { sendSuccess } from '../../utils/response.js';

/**
 * Retrieves aggregated dashboard statistics.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with the dashboard statistics.
 */
export async function getDashboardStats(req, res) {
    const stats = await service.getDashboardStats();
    sendSuccess(res, stats, 'Dashboard stats retrieved');
}

/**
 * Retrieves a revenue report for the given date range.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.query
 * @param {string} req.query.startDate
 * @param {string} req.query.endDate
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with the revenue report.
 */
export async function getRevenueReport(req, res) {
    const { startDate, endDate } = req.query;
    const report = await service.getRevenueReport(startDate, endDate);
    sendSuccess(res, report, 'Revenue report retrieved');
}

/**
 * Retrieves an appointment status report for the given date range.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.query
 * @param {string} req.query.startDate
 * @param {string} req.query.endDate
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with the appointment report.
 */
export async function getAppointmentReport(req, res) {
    const { startDate, endDate } = req.query;
    const report = await service.getAppointmentReport(startDate, endDate);
    sendSuccess(res, report, 'Appointment report retrieved');
}
