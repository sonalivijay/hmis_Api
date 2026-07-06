import { getPool } from '../config/database.js';

const IDENTIFIER_PATTERN = /^[a-zA-Z0-9_.[\]]+$/;

/**
 * Executes a SQL Server stored procedure with the given input parameters.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {string} procedureName - Name of the stored procedure to execute.
 * @param {object} [params] - Input parameters, mapped as `request.input(key, value)`.
 * @param {object} [root0] - Optional execution options.
 * @param {import('mssql').Transaction} [root0.transaction] - Transaction to run the call within,
 * instead of a fresh pool request.
 * @throws {Error} If `procedureName` doesn't match the allowed identifier pattern.
 * @returns {Promise<import('mssql').IProcedureResult<object>>} The stored procedure's result set(s).
 */
export async function callProcedure(procedureName, params = {}, { transaction } = {}) {
    if (!IDENTIFIER_PATTERN.test(procedureName)) {
        throw new Error(`Invalid stored procedure name: ${procedureName}`);
    }

    const pool = await getPool();
    const request = transaction ? transaction.request() : pool.request();
    for (const [key, value] of Object.entries(params)) {
        request.input(key, value);
    }
    return request.execute(procedureName);
}
