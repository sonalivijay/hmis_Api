import { callProcedure } from '../../utils/storedProcedure.js';
import { nestPrefixed } from '../../utils/sqlRowMapper.js';

/**
 * Retrieves a paginated list of OPD visits via the `sp_ListOpdVisits` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} root0 - Query options.
 * @param {number} root0.skip - Number of records to skip.
 * @param {number} root0.take - Number of records to take.
 * @param {{patientId?: number, doctorId?: number, status?: string}} [root0.where] - Filter criteria.
 * @returns {Promise<{visits: Array<object>, total: number}>} The matching visits and total count.
 */
export async function findAll({ skip, take, where }) {
    const { patientId, doctorId, status } = where ?? {};
    const result = await callProcedure('sp_ListOpdVisits', {
        patientId: patientId ?? null,
        doctorId: doctorId ?? null,
        status: status ?? null,
        skip,
        take
    });
    const visits = result.recordsets[0].map((r) => nestPrefixed(r, ['patient', 'doctor']));
    return { visits, total: result.recordsets[1][0].total };
}

/**
 * Retrieves a single OPD visit by id via the `sp_GetOpdVisitById` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The visit id.
 * @returns {Promise<object|null>} The visit, or `null` if not found.
 */
export async function findById(id) {
    const { recordset } = await callProcedure('sp_GetOpdVisitById', { id });
    return recordset[0] ? nestPrefixed(recordset[0], ['patient', 'doctor']) : null;
}

/**
 * Creates a new OPD visit via the `sp_CreateOpdVisit` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} data - Visit details.
 * @param {number} data.patientId
 * @param {number} data.doctorId
 * @param {string} [data.chiefComplaint]
 * @param {string} [data.diagnosis]
 * @param {string} [data.prescription]
 * @param {string} [data.followUpDate]
 * @returns {Promise<object>} The created visit.
 */
export async function create(data) {
    const { recordset } = await callProcedure('sp_CreateOpdVisit', {
        patientId: data.patientId,
        doctorId: data.doctorId,
        chiefComplaint: data.chiefComplaint ?? null,
        diagnosis: data.diagnosis ?? null,
        prescription: data.prescription ?? null,
        followUpDate: data.followUpDate ?? null
    });
    return nestPrefixed(recordset[0], ['patient', 'doctor']);
}

/**
 * Updates an existing OPD visit via the `sp_UpdateOpdVisit` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The visit id.
 * @param {object} data - Fields to update.
 * @param {string} [data.chiefComplaint]
 * @param {string} [data.diagnosis]
 * @param {string} [data.prescription]
 * @param {string} [data.followUpDate]
 * @param {string} [data.status]
 * @returns {Promise<object|null>} The updated visit, or `null` if not found.
 */
export async function updateById(id, data) {
    const { recordset } = await callProcedure('sp_UpdateOpdVisit', {
        id,
        chiefComplaint: data.chiefComplaint ?? null,
        diagnosis: data.diagnosis ?? null,
        prescription: data.prescription ?? null,
        followUpDate: data.followUpDate ?? null,
        status: data.status ?? null
    });
    return recordset[0] ? nestPrefixed(recordset[0], ['patient', 'doctor']) : null;
}
