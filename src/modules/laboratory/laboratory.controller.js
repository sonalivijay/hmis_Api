import * as service from './laboratory.service.js';
import { sendSuccess, sendCreated, sendPaginated } from '../../utils/response.js';

/**
 * Retrieves a paginated list of lab tests, optionally filtered by name or category.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.query
 * @param {string} [req.query.search]
 * @param {string} [req.query.category]
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with a paginated list of lab tests.
 */
export async function getTests(req, res) {
    const { tests, total, page, limit } = await service.getTests(req.query);
    sendPaginated(res, tests, total, page, limit, 'Lab tests retrieved');
}

/**
 * Creates a new lab test catalog entry.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {string} req.body.testName
 * @param {string} [req.body.category]
 * @param {number} req.body.price
 * @param {string} [req.body.turnaround]
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 201 with the created lab test.
 */
export async function createTest(req, res) {
    const test = await service.createTest(req.body);
    sendCreated(res, test, 'Lab test created');
}

/**
 * Updates an existing lab test catalog entry.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no test exists with the given id.
 * @returns {Promise<void>} Sends 200 with the updated lab test.
 */
export async function updateTest(req, res) {
    const test = await service.updateTest(Number(req.params.id), req.body);
    sendSuccess(res, test, 'Lab test updated');
}

/**
 * Retrieves a paginated list of lab orders, optionally filtered by patient or status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.query
 * @param {string} [req.query.patientId]
 * @param {string} [req.query.status]
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with a paginated list of lab orders.
 */
export async function getOrders(req, res) {
    const { orders, total, page, limit } = await service.getOrders(req.query);
    sendPaginated(res, orders, total, page, limit, 'Lab orders retrieved');
}

/**
 * Creates a new lab order for a patient.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {number} req.body.patientId
 * @param {number} req.body.testId
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 201 with the created lab order.
 */
export async function createOrder(req, res) {
    const order = await service.createOrder(req.body);
    sendCreated(res, order, 'Lab order created');
}

/**
 * Records the result for an existing lab order and marks it completed.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {object} req.body
 * @param {string} req.body.result
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no order exists with the given id.
 * @returns {Promise<void>} Sends 200 with the updated lab order.
 */
export async function updateOrderResult(req, res) {
    const order = await service.updateOrderResult(Number(req.params.id), req.body.result);
    sendSuccess(res, order, 'Result updated');
}
