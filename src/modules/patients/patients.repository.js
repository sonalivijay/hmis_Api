import { callProcedure } from '../../utils/storedProcedure.js';

/**
 * Retrieves a paginated, filterable list of patients via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} root0 - Query options.
 * @param {number} root0.skip - Number of records to skip.
 * @param {number} root0.take - Number of records to return.
 * @param {string} [root0.search] - Optional search term matched against patient fields.
 * @param {number} [root0.status] - Optional status filter.
 * @returns {Promise<{patients: Array<object>, total: number}>} The matching patients and total count.
 */
export async function findAll({ skip, take, search, status }) {
    const result = await callProcedure('sp_ListPatients', {
        search: search ?? null,
        status: status ?? null,
        skip,
        take
    });
    return { patients: result.recordsets[0], total: result.recordsets[1][0].total };
}

/**
 * Retrieves a single patient by ID via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Patient ID.
 * @returns {Promise<object|null>} The patient record, or `null` if not found.
 */
export async function findById(id) {
    const { recordset } = await callProcedure('sp_GetPatientById', { id });
    return recordset[0] ?? null;
}

/**
 * Creates a new patient record via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} data - Patient details.
 * @returns {Promise<object>} The created patient record.
 */
export async function create(data) {
    const { recordset } = await callProcedure('sp_CreatePatient', {
        patientCode: data.patientCode ?? null,
        fullName: data.fullName,
        dateOfBirth: data.dateOfBirth ?? null,
        gender: data.gender ?? null,
        phone: data.phone ?? null,
        email: data.email ?? null,
        address: data.address ?? null,
        bloodGroup: data.bloodGroup ?? null,
        guardianName: data.guardianName ?? null,
        guardianRelationship: data.guardianRelationship ?? null
    });
    return recordset[0];
}

/**
 * Updates an existing patient record via stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Patient ID.
 * @param {object} data - Fields to update.
 * @returns {Promise<object|null>} The updated patient record, or `null` if not found.
 */
export async function updateById(id, data) {
    const { recordset } = await callProcedure('sp_UpdatePatient', {
        id,
        fullName: data.fullName ?? null,
        dateOfBirth: data.dateOfBirth ?? null,
        gender: data.gender ?? null,
        phone: data.phone ?? null,
        email: data.email ?? null,
        address: data.address ?? null,
        bloodGroup: data.bloodGroup ?? null,
        status: data.status ?? null,
        guardianName: data.guardianName ?? null,
        guardianRelationship: data.guardianRelationship ?? null
    });
    return recordset[0] ?? null;
}

/**
 * Deactivates a patient by setting their status to inactive.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Patient ID.
 * @returns {Promise<object|null>} The updated patient record, or `null` if not found.
 */
export async function deactivateById(id) {
    return updateById(id, { status: 0 });
}
