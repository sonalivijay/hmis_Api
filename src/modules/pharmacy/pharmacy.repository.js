import { callProcedure } from '../../utils/storedProcedure.js';

/**
 * Retrieves a paginated, filterable list of medicines via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} root0 - Query options.
 * @param {number} root0.skip - Number of records to skip.
 * @param {number} root0.take - Number of records to return.
 * @param {{status?: number, name?: string}} [root0.where] - Optional filters (status, name search term).
 * @returns {Promise<{medicines: Array<object>, total: number}>} The matching medicines and total count.
 */
export async function findAllMedicines({ skip, take, where }) {
    const { status, name } = where ?? {};
    const result = await callProcedure('sp_ListMedicines', {
        search: name ?? null,
        status: status ?? null,
        skip,
        take
    });
    return { medicines: result.recordsets[0], total: result.recordsets[1][0].total };
}

/**
 * Retrieves a single medicine by ID via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Medicine ID.
 * @returns {Promise<object|null>} The medicine record, or `null` if not found.
 */
export async function findMedicineById(id) {
    const { recordset } = await callProcedure('sp_GetMedicineById', { id });
    return recordset[0] ?? null;
}

/**
 * Creates a new medicine record via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} data - Medicine details.
 * @returns {Promise<object>} The created medicine record.
 */
export async function createMedicine(data) {
    const { recordset } = await callProcedure('sp_CreateMedicine', {
        name: data.name,
        genericName: data.genericName ?? null,
        category: data.category ?? null,
        unit: data.unit ?? null,
        stock: data.stock ?? 0,
        reorderLevel: data.reorderLevel ?? 10,
        unitPrice: data.unitPrice
    });
    return recordset[0];
}

/**
 * Updates an existing medicine record via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Medicine ID.
 * @param {object} data - Fields to update.
 * @returns {Promise<object|null>} The updated medicine record, or `null` if not found.
 */
export async function updateMedicine(id, data) {
    const { recordset } = await callProcedure('sp_UpdateMedicine', {
        id,
        name: data.name ?? null,
        genericName: data.genericName ?? null,
        category: data.category ?? null,
        unit: data.unit ?? null,
        reorderLevel: data.reorderLevel ?? null,
        unitPrice: data.unitPrice ?? null,
        status: data.status ?? null
    });
    return recordset[0] ?? null;
}

/**
 * Dispenses a quantity of a medicine to a recipient via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} medicineId - Medicine ID.
 * @param {number} quantity - Quantity to dispense.
 * @param {string} [dispensedTo] - Optional recipient name.
 * @returns {Promise<[object, object]>} The updated medicine record and the dispensation log entry.
 */
export async function dispense(medicineId, quantity, dispensedTo) {
    const { recordsets } = await callProcedure('sp_DispenseMedicine', {
        medicineId,
        quantity,
        dispensedTo: dispensedTo ?? null
    });
    return [recordsets[0][0], recordsets[1][0]];
}
