import * as repo from './reports.repository.js';

/**
 * Retrieves aggregated dashboard statistics.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @returns {Promise<object>} The dashboard statistics.
 */
export async function getDashboardStats() {
    return repo.getDashboardStats();
}

/**
 * Builds a revenue report for the given date range.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} startDate - Start of the date range (ISO date string).
 * @param {string} endDate - End of the date range (ISO date string).
 * @returns {Promise<{totalBilled: number, totalRevenue: number, outstanding: number, billCount: number}>}
 *   The computed revenue totals.
 */
export async function getRevenueReport(startDate, endDate) {
    const bills = await repo.getRevenueBills(new Date(startDate), new Date(endDate));

    const totalRevenue = bills.reduce((sum, b) => sum + Number(b.paidAmount), 0);
    const totalBilled = bills.reduce((sum, b) => sum + Number(b.totalAmount), 0);

    return { totalBilled, totalRevenue, outstanding: totalBilled - totalRevenue, billCount: bills.length };
}

/**
 * Builds an appointment status report for the given date range.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} startDate - Start of the date range (ISO date string).
 * @param {string} endDate - End of the date range (ISO date string).
 * @returns {Promise<Array<object>>} The appointment status counts.
 */
export async function getAppointmentReport(startDate, endDate) {
    return repo.getAppointmentStatusCounts(new Date(startDate), new Date(endDate));
}
