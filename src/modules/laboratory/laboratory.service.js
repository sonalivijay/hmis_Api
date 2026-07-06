import * as repo from './laboratory.repository.js';
import { sanitizePagination } from '../../utils/helper.js';
import { NotFoundError } from '../../utils/ApiError.js';

/**
 * Retrieves a paginated list of lab tests, optionally filtered by name or category.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} query - Raw query-string parameters.
 * @param {string} [query.search]
 * @param {string} [query.category]
 * @returns {Promise<{tests: Array<object>, total: number, page: number, limit: number}>} Paginated lab tests.
 */
export async function getTests(query) {
    const { page, limit, skip } = sanitizePagination(query);
    const where = {};
    if (query.search) {
        where.testName = query.search;
    }
    if (query.category) {
        where.category = query.category;
    }
    const { tests, total } = await repo.findAllTests({ skip, take: limit, where });
    return { tests, total, page, limit };
}

/**
 * Creates a new lab test catalog entry.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} dto - Validated lab test details.
 * @returns {Promise<object>} The created lab test.
 */
export async function createTest(dto) {
    return repo.createTest(dto);
}

/**
 * Updates an existing lab test catalog entry.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The lab test id.
 * @param {object} dto - Fields to update.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no test exists with the given id.
 * @returns {Promise<object|null>} The updated lab test.
 */
export async function updateTest(id, dto) {
    const test = await repo.findTestById(id);
    if (!test) {
        throw new NotFoundError('Lab test not found');
    }
    return repo.updateTest(id, dto);
}

/**
 * Retrieves a paginated list of lab orders, optionally filtered by patient or status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} query - Raw query-string parameters.
 * @param {string} [query.patientId]
 * @param {string} [query.status]
 * @returns {Promise<{orders: Array<object>, total: number, page: number, limit: number}>} Paginated lab orders.
 */
export async function getOrders(query) {
    const { page, limit, skip } = sanitizePagination(query);
    const where = {};
    if (query.patientId) {
        where.patientId = Number(query.patientId);
    }
    if (query.status) {
        where.status = query.status;
    }
    const { orders, total } = await repo.findAllOrders({ skip, take: limit, where });
    return { orders, total, page, limit };
}

/**
 * Creates a new lab order for a patient.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} dto - Validated lab order details.
 * @returns {Promise<object>} The created lab order.
 */
export async function createOrder(dto) {
    return repo.createOrder(dto);
}

/**
 * Records the result for an existing lab order and marks it completed.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The lab order id.
 * @param {string} result - The lab result value.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no order exists with the given id.
 * @returns {Promise<object|null>} The updated lab order.
 */
export async function updateOrderResult(id, result) {
    const order = await repo.findOrderById(id);
    if (!order) {
        throw new NotFoundError('Lab order not found');
    }
    return repo.updateOrder(id, { result, resultDate: new Date(), status: 'COMPLETED' });
}
