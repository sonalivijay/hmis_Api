import * as repo from './ipd.repository.js';
import { sanitizePagination } from '../../utils/helper.js';
import { NotFoundError } from '../../utils/ApiError.js';

/**
 * Retrieves a paginated list of IPD admissions, optionally filtered by patient, doctor, or status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} query - Raw query-string parameters.
 * @param {string} [query.patientId]
 * @param {string} [query.doctorId]
 * @param {string} [query.status]
 * @returns {Promise<{admissions: Array<object>, total: number, page: number, limit: number}>} Paginated admissions.
 */
export async function getAdmissions(query) {
    const { page, limit, skip } = sanitizePagination(query);
    const where = {};
    if (query.patientId) {
        where.patientId = Number(query.patientId);
    }
    if (query.doctorId) {
        where.doctorId = Number(query.doctorId);
    }
    if (query.status) {
        where.status = query.status;
    }
    const { admissions, total } = await repo.findAll({ skip, take: limit, where });
    return { admissions, total, page, limit };
}

/**
 * Retrieves a single IPD admission by id.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The admission id.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no admission exists with the given id.
 * @returns {Promise<object>} The admission.
 */
export async function getAdmissionById(id) {
    const admission = await repo.findById(id);
    if (!admission) {
        throw new NotFoundError('IPD admission not found');
    }
    return admission;
}

/**
 * Admits a patient by creating a new IPD admission record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} dto - Validated admission details.
 * @returns {Promise<object>} The created admission.
 */
export async function createAdmission(dto) {
    return repo.create(dto);
}

/**
 * Updates an existing IPD admission.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The admission id.
 * @param {object} dto - Fields to update.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no admission exists with the given id.
 * @returns {Promise<object|null>} The updated admission.
 */
export async function updateAdmission(id, dto) {
    const admission = await repo.findById(id);
    if (!admission) {
        throw new NotFoundError('IPD admission not found');
    }
    return repo.updateById(id, dto);
}

/**
 * Discharges a patient by marking their IPD admission as discharged.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The admission id.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no admission exists with the given id.
 * @returns {Promise<object|null>} The discharged admission.
 */
export async function dischargePatient(id) {
    const admission = await repo.findById(id);
    if (!admission) {
        throw new NotFoundError('IPD admission not found');
    }
    return repo.updateById(id, { status: 'DISCHARGED', dischargeDate: new Date() });
}
