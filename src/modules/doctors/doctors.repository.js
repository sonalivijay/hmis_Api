import { callProcedure } from '../../utils/storedProcedure.js';

/**
 * Retrieves a paginated list of doctors, optionally filtered by specialization.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} root0 - Pagination and filter options.
 * @param {number} root0.skip - Number of records to skip.
 * @param {number} root0.take - Number of records to take.
 * @param {string} [root0.specialization] - Specialization to filter by.
 * @returns {Promise<object>} `{ doctors, total }`.
 */
export async function findAll({ skip, take, specialization }) {
    const result = await callProcedure('sp_ListDoctors', { specialization: specialization ?? null, skip, take });
    return { doctors: result.recordsets[0], total: result.recordsets[1][0].total };
}

/**
 * Retrieves a single doctor by ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Doctor ID.
 * @returns {Promise<object|null>} The doctor, or `null` if not found.
 */
export async function findById(id) {
    const { recordset } = await callProcedure('sp_GetDoctorById', { id });
    return recordset[0] ?? null;
}

/**
 * Creates a new doctor record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} data - Doctor data.
 * @returns {Promise<object>} The created doctor.
 */
export async function create(data) {
    const { recordset } = await callProcedure('sp_CreateDoctor', {
        userId: data.userId,
        specialization: data.specialization ?? null,
        qualification: data.qualification ?? null,
        experienceYears: data.experienceYears ?? null,
        consultationFee: data.consultationFee ?? null
    });
    return recordset[0];
}

/**
 * Updates an existing doctor record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Doctor ID.
 * @param {object} data - Fields to update.
 * @returns {Promise<object|null>} The updated doctor, or `null` if not found.
 */
export async function updateById(id, data) {
    const { recordset } = await callProcedure('sp_UpdateDoctor', {
        id,
        specialization: data.specialization ?? null,
        qualification: data.qualification ?? null,
        experienceYears: data.experienceYears ?? null,
        consultationFee: data.consultationFee ?? null,
        status: data.status ?? null
    });
    return recordset[0] ?? null;
}

/**
 * Deactivates a doctor by setting their status to inactive.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Doctor ID.
 * @returns {Promise<object|null>} The updated doctor, or `null` if not found.
 */
export async function deactivateById(id) {
    return updateById(id, { status: 0 });
}
