import { callProcedure } from '../../utils/storedProcedure.js';
import { nestPrefixed } from '../../utils/sqlRowMapper.js';

/**
 * Retrieves a paginated list of lab tests via the `sp_ListLabTests` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} root0 - Query options.
 * @param {number} root0.skip - Number of records to skip.
 * @param {number} root0.take - Number of records to take.
 * @param {{testName?: string, category?: string}} [root0.where] - Filter criteria.
 * @returns {Promise<{tests: Array<object>, total: number}>} The matching lab tests and total count.
 */
export async function findAllTests({ skip, take, where }) {
    const { testName, category } = where ?? {};
    const result = await callProcedure('sp_ListLabTests', {
        search: testName ?? null,
        category: category ?? null,
        skip,
        take
    });
    return { tests: result.recordsets[0], total: result.recordsets[1][0].total };
}

/**
 * Retrieves a single lab test by id via the `sp_GetLabTestById` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The lab test id.
 * @returns {Promise<object|null>} The lab test, or `null` if not found.
 */
export async function findTestById(id) {
    const { recordset } = await callProcedure('sp_GetLabTestById', { id });
    return recordset[0] ?? null;
}

/**
 * Creates a new lab test catalog entry via the `sp_CreateLabTest` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} data - Lab test details.
 * @param {string} data.testName
 * @param {string} [data.category]
 * @param {number} data.price
 * @param {string} [data.turnaround]
 * @returns {Promise<object>} The created lab test.
 */
export async function createTest(data) {
    const { recordset } = await callProcedure('sp_CreateLabTest', {
        testName: data.testName,
        category: data.category ?? null,
        price: data.price,
        turnaround: data.turnaround ?? null
    });
    return recordset[0];
}

/**
 * Updates an existing lab test catalog entry via the `sp_UpdateLabTest` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The lab test id.
 * @param {object} data - Fields to update.
 * @param {string} [data.testName]
 * @param {string} [data.category]
 * @param {number} [data.price]
 * @param {string} [data.turnaround]
 * @param {string} [data.status]
 * @returns {Promise<object|null>} The updated lab test, or `null` if not found.
 */
export async function updateTest(id, data) {
    const { recordset } = await callProcedure('sp_UpdateLabTest', {
        id,
        testName: data.testName ?? null,
        category: data.category ?? null,
        price: data.price ?? null,
        turnaround: data.turnaround ?? null,
        status: data.status ?? null
    });
    return recordset[0] ?? null;
}

/**
 * Retrieves a paginated list of lab orders via the `sp_ListLabOrders` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} root0 - Query options.
 * @param {number} root0.skip - Number of records to skip.
 * @param {number} root0.take - Number of records to take.
 * @param {{patientId?: number, status?: string}} [root0.where] - Filter criteria.
 * @returns {Promise<{orders: Array<object>, total: number}>} The matching lab orders and total count.
 */
export async function findAllOrders({ skip, take, where }) {
    const { patientId, status } = where ?? {};
    const result = await callProcedure('sp_ListLabOrders', {
        patientId: patientId ?? null,
        status: status ?? null,
        skip,
        take
    });
    const orders = result.recordsets[0].map((r) => nestPrefixed(r, ['patient', 'test']));
    return { orders, total: result.recordsets[1][0].total };
}

/**
 * Retrieves a single lab order by id via the `sp_GetLabOrderById` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The lab order id.
 * @returns {Promise<object|null>} The lab order, or `null` if not found.
 */
export async function findOrderById(id) {
    const { recordset } = await callProcedure('sp_GetLabOrderById', { id });
    return recordset[0] ? nestPrefixed(recordset[0], ['patient', 'test']) : null;
}

/**
 * Creates a new lab order via the `sp_CreateLabOrder` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} data - Lab order details.
 * @param {number} data.patientId
 * @param {number} data.testId
 * @returns {Promise<object>} The created lab order.
 */
export async function createOrder(data) {
    const { recordset } = await callProcedure('sp_CreateLabOrder', { patientId: data.patientId, testId: data.testId });
    return nestPrefixed(recordset[0], ['patient', 'test']);
}

/**
 * Updates an existing lab order via the `sp_UpdateLabOrder` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The lab order id.
 * @param {object} data - Fields to update.
 * @param {string} [data.result]
 * @param {Date|string} [data.resultDate]
 * @param {string} [data.status]
 * @returns {Promise<object|null>} The updated lab order, or `null` if not found.
 */
export async function updateOrder(id, data) {
    const { recordset } = await callProcedure('sp_UpdateLabOrder', {
        id,
        result: data.result ?? null,
        resultDate: data.resultDate ?? null,
        status: data.status ?? null
    });
    return recordset[0] ? nestPrefixed(recordset[0], ['patient', 'test']) : null;
}
