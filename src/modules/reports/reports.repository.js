import { callProcedure } from '../../utils/storedProcedure.js';

/**
 * Retrieves aggregated dashboard statistics via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @returns {Promise<object>} The dashboard statistics record.
 */
export async function getDashboardStats() {
    const { recordset } = await callProcedure('sp_GetDashboardStats');
    return recordset[0];
}

/**
 * Retrieves bills within a date range for the revenue report, via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {Date} startDate - Start of the date range.
 * @param {Date} endDate - End of the date range.
 * @returns {Promise<Array<object>>} The matching bill records.
 */
export async function getRevenueBills(startDate, endDate) {
    const { recordset } = await callProcedure('sp_GetRevenueReport', { startDate, endDate });
    return recordset;
}

/**
 * Retrieves appointment status counts within a date range via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {Date} startDate - Start of the date range.
 * @param {Date} endDate - End of the date range.
 * @returns {Promise<Array<object>>} The appointment status counts.
 */
export async function getAppointmentStatusCounts(startDate, endDate) {
    const { recordset } = await callProcedure('sp_GetAppointmentReport', { startDate, endDate });
    return recordset;
}
