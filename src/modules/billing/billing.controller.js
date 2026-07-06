import * as service from './billing.service.js';
import { sendSuccess, sendCreated, sendPaginated } from '../../utils/response.js';
import { NotFoundError, BadRequestError } from '../../utils/ApiError.js';

/**
 * Retrieves a paginated list of bills, optionally filtered by patient or status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.query
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with the paginated list of bills.
 */
export async function getBills(req, res) {
    const { bills, total, page, limit } = await service.getBills(req.query);
    sendPaginated(res, bills, total, page, limit, 'Bills retrieved');
}

/**
 * Retrieves a single bill by its ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {NotFoundError} If no bill exists with the given ID.
 * @returns {Promise<void>} Sends 200 with the bill.
 */
export async function getBillById(req, res) {
    const bill = await service.getBillById(Number(req.params.id));
    sendSuccess(res, bill);
}

/**
 * Creates a new bill for a patient.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 201 with the created bill.
 */
export async function createBill(req, res) {
    const bill = await service.createBill(req.body);
    sendCreated(res, bill, 'Bill created');
}

/**
 * Records a payment against an existing bill.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {object} req.body
 * @param {number} req.body.amount
 * @param {import('express').Response} res - Express response.
 * @throws {NotFoundError} If no bill exists with the given ID.
 * @throws {BadRequestError} If the payment amount exceeds the outstanding balance.
 * @returns {Promise<void>} Sends 200 with the updated bill.
 */
export async function recordPayment(req, res) {
    const bill = await service.recordPayment(Number(req.params.id), Number(req.body.amount));
    sendSuccess(res, bill, 'Payment recorded');
}
