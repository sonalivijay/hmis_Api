import { callProcedure } from '../../utils/storedProcedure.js';
import { nestPrefixed } from '../../utils/sqlRowMapper.js';

/**
 * Retrieves a paginated list of IPD admissions via the `sp_ListIpdAdmissions` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} root0 - Query options.
 * @param {number} root0.skip - Number of records to skip.
 * @param {number} root0.take - Number of records to take.
 * @param {{patientId?: number, doctorId?: number, status?: string}} [root0.where] - Filter criteria.
 * @returns {Promise<{admissions: Array<object>, total: number}>} The matching admissions and total count.
 */
export async function findAll({ skip, take, where }) {
    const { patientId, doctorId, status } = where ?? {};
    const result = await callProcedure('sp_ListIpdAdmissions', {
        patientId: patientId ?? null,
        doctorId: doctorId ?? null,
        status: status ?? null,
        skip,
        take
    });
    const admissions = result.recordsets[0].map((r) => nestPrefixed(r, ['patient', 'doctor']));
    return { admissions, total: result.recordsets[1][0].total };
}

/**
 * Retrieves a single IPD admission by id via the `sp_GetIpdAdmissionById` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The admission id.
 * @returns {Promise<object|null>} The admission, or `null` if not found.
 */
export async function findById(id) {
    const { recordset } = await callProcedure('sp_GetIpdAdmissionById', { id });
    return recordset[0] ? nestPrefixed(recordset[0], ['patient', 'doctor']) : null;
}

/**
 * Creates a new IPD admission via the `sp_CreateIpdAdmission` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} data - Admission details.
 * @param {number} data.patientId
 * @param {number} data.doctorId
 * @param {string} [data.bedNumber]
 * @param {string} [data.ward]
 * @param {string} [data.diagnosis]
 * @returns {Promise<object>} The created admission.
 */
export async function create(data) {
    const { recordset } = await callProcedure('sp_CreateIpdAdmission', {
        patientId: data.patientId,
        doctorId: data.doctorId,
        bedNumber: data.bedNumber ?? null,
        ward: data.ward ?? null,
        diagnosis: data.diagnosis ?? null
    });
    return nestPrefixed(recordset[0], ['patient', 'doctor']);
}

/**
 * Updates an existing IPD admission via the `sp_UpdateIpdAdmission` stored procedure.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The admission id.
 * @param {object} data - Fields to update.
 * @param {string} [data.bedNumber]
 * @param {string} [data.ward]
 * @param {Date|string} [data.dischargeDate]
 * @param {string} [data.diagnosis]
 * @param {string} [data.status]
 * @returns {Promise<object|null>} The updated admission, or `null` if not found.
 */
export async function updateById(id, data) {
    const { recordset } = await callProcedure('sp_UpdateIpdAdmission', {
        id,
        bedNumber: data.bedNumber ?? null,
        ward: data.ward ?? null,
        dischargeDate: data.dischargeDate ?? null,
        diagnosis: data.diagnosis ?? null,
        status: data.status ?? null
    });
    return recordset[0] ? nestPrefixed(recordset[0], ['patient', 'doctor']) : null;
}
